# SmartCampus AI — Plateforme unifiée d'admission IIT & ISB

Plateforme d'orientation et d'admission pour l'**Institut International de Technologie (IIT)** et
l'**International School of Business (ISB)**, Université Privée Nord-Américaine (NAU).
Un visiteur discute avec un assistant, crée un compte, dépose sa candidature, passe un entretien
et reçoit une décision.

> **Où en est-on ?** Sprint 1 terminé (socle technique, base de données, API, sessions visiteurs).
> **Prochaine étape : intégrer le RAG et le LLM, en commençant par l'IIT** → voir
> [Continuer : intégration du RAG et du LLM](#8-continuer--intégration-du-rag-et-du-llm).

---

## Sommaire
1. [Démarrer le projet (Docker)](#1-démarrer-le-projet-docker)
2. [État d'avancement](#2-état-davancement)
3. [Décisions d'équipe à connaître](#3-décisions-déquipe-à-connaître)
4. [Architecture](#4-architecture)
5. [Base de données et migrations](#5-base-de-données-et-migrations)
6. [API](#6-api)
7. [Tests](#7-tests)
8. [Continuer : intégration du RAG et du LLM](#8-continuer--intégration-du-rag-et-du-llm)
9. [Points connus à traiter](#9-points-connus-à-traiter)
10. [Organisation Git](#10-organisation-git)

---

## 1. Démarrer le projet (Docker)

Prérequis : Docker Engine + Docker Compose (testé dans WSL 2 / Ubuntu, Docker 29, Compose 5).

```bash
cp .env.example .env              # puis mettre un vrai secret : openssl rand -hex 32 → JWT_SECRET
docker compose up --build -d      # PostgreSQL 16 + pgvector, API FastAPI, frontend React
docker compose exec backend python import_catalogue.py   # charge le catalogue officiel IIT (une fois)
```

| Service | URL |
| :--- | :--- |
| Frontend | http://localhost:5173 |
| API / Swagger | http://localhost:8000/docs |
| PostgreSQL 16 + pgvector | `localhost:5432` (identifiants dans `.env`) |

Au démarrage, l'API applique **automatiquement** les migrations Alembic manquantes, crée les comptes
de démonstration et supprime les conversations de visiteurs expirées.
Le code est monté en volume : les modifications backend et frontend sont rechargées à chaud.

| Action | Commande |
| :--- | :--- |
| Logs de l'API | `docker compose logs -f backend` |
| Arrêter | `docker compose down` |
| Repartir d'une base vide | `docker compose down -v` puis `up -d` et l'import du catalogue |
| Après modification de `requirements.txt` ou `package.json` | `docker compose up --build -d` |
| Console SQL | `docker compose exec db psql -U smartcampus -d smartcampus` |

**WSL :** le projet est sur `/mnt/c` (OneDrive), d'où le rechargement par *polling* configuré dans
`docker-compose.yml`. WSL s'arrête quand il est inactif et coupe les conteneurs : garder un terminal
Ubuntu ouvert pendant le travail.

### Comptes de démonstration (mot de passe : `Test12345!`, développement uniquement)

| Rôle | E-mail | Périmètre |
| :--- | :--- | :--- |
| Candidat | `amira.benali@exemple.com`, `candidat@test.tn` | Espace candidat, dossier, entretiens |
| Responsable académique | `responsable.iit@test.tn` / `responsable.isb@test.tn` | Candidatures de son établissement |
| Responsable entretien | `entretien@test.tn` | Entretiens qui lui sont affectés |
| Direction | `direction@test.tn` | Vue globale |
| Administrateur | `admin@test.tn` | Utilisateurs, paramètres |

---

## 2. État d'avancement

Backlog « Project Supervision » du professeur.

| Tâche | État | Où |
| :--- | :--- | :--- |
| SA-7 / SA-8 / SA-9 Backend, frontend, environnement de dev | ✅ | Docker Compose |
| SA-5 / SA-28 API, règles d'accès, JWT, 5 rôles | ✅ | `app/routers`, `app/security.py` |
| SA-12 Tables du catalogue | ✅ | `formations`, `conditions`, `tarifs` |
| SA-13 Tables utilisateurs et candidatures | ✅ | `users`, `profils_candidats`, `applications`… |
| SA-14 Tables documents et synchronisation (RAG) | ✅ structure | `sources_web`, `pages_web`, `chunks`, `synchronisations` |
| SA-16 / SA-17 PostgreSQL, tables, relations, migrations | ✅ | PostgreSQL 16 + pgvector, Alembic 0001 → 0005 |
| SA-18 Données de démonstration | ✅ | `seed.py` (comptes) + `import_catalogue.py` (catalogue IIT officiel) |
| SA-20 / SA-21 API formations, conditions, tarifs | ✅ | `app/routers/formations.py` |
| SA-25 Sessions visiteurs (expiration, limite de messages) | ✅ | `app/routers/conversations.py` |
| SA-26 Mémoire temporaire (historique transmis à l'assistant) | ✅ | `app/assistant.py` |
| SA-29 Rattacher la conversation d'un visiteur à son compte | ✅ | `POST /conversations/{id}/rattacher` |
| SA-22 Vérifier les API | ◐ 14 tests, base de test pas encore séparée | `apps/backend/tests` |
| SA-3 / SA-4 Acteurs, processus, architecture | ◐ documentation | diagramme de classes UML à partager |
| **SA-30, SA-32 → SA-38 Sélection et intégration du LLM** | ❌ **à faire** | `app/assistant.py` |
| **SA-39 → SA-58 Gestion documentaire, RAG, évaluation** (sprint 2) | ❌ **à faire** | voir section 8 |

---

## 3. Décisions d'équipe à connaître

1. **Le site affiche seulement le nom, l'établissement et le niveau des formations.** Durée, modalité,
   conditions d'admission, pièces à fournir, frais, programme et débouchés sont **donnés par l'assistant**
   (RAG + LLM), pour que le visiteur passe par la plateforme. Aucune donnée n'est inventée côté frontend.
2. **Les tables `conditions` et `tarifs` sont conservées** (SA-12, SA-21) mais ne sont pas affichées.
3. **Le RAG commence par l'IIT.** L'ISB sera ajouté quand tout fonctionnera
   (son site https://isb.tn renvoie HTTP 503 depuis le 2026-12-03 : panne chez l'hébergeur).
4. **Catalogue IIT officiel** relevé sur https://iit.tn le 2026-12-03 : 14 formations
   (`apps/backend/data/catalogue_officiel.json`). *Génie des Télécommunications* est cité sur le site
   mais n'existe pas dans le plan d'études : il est volontairement absent.
5. **La page https://iit.tn/mastere/ est exclue du RAG** (texte de remplissage en anglais sur la page officielle).
6. **Base vectorielle = PostgreSQL + pgvector.** Les données métier et les vecteurs sont dans la même
   base : la « synchronisation PostgreSQL ↔ base vectorielle » (SA-47) se fait en une seule transaction.

---

## 4. Architecture

```
navigateur ──► frontend (React 18, Vite, Tailwind)   :5173
                    │  HTTP + JWT
                    ▼
               backend (FastAPI, SQLAlchemy 2, Alembic)   :8000
                    │
                    ▼
               db (PostgreSQL 16 + pgvector 0.8)   :5432
```

| Dossier | Contenu |
| :--- | :--- |
| `apps/backend/app/models/models.py` | Les 15 tables (source de vérité de la structure) |
| `apps/backend/app/routers/` | Routes : auth, formations, applications, interviews, conversations, users |
| `apps/backend/app/assistant.py` | **Point d'insertion du RAG + LLM** |
| `apps/backend/migrations/versions/` | Migrations Alembic 0001 → 0005 |
| `apps/backend/data/catalogue_officiel.json` | Catalogue IIT officiel (chargé par `import_catalogue.py`) |
| `apps/backend/data/rag_sources.json` | Sources du RAG, pages exclues, informations réservées au LLM |
| `apps/backend/tests/` | Tests d'intégration (pytest) |
| `apps/frontend/src/services/` | Appels à l'API (`formations.ts`, `conversations.ts`, `auth.ts`…) |
| `apps/frontend/src/components/AssistantOrb.tsx` | Le chatbot (bulle en bas à droite) |

Versions : Python 3.12, FastAPI 0.163, SQLAlchemy 2.1, Alembic 1.20, Pydantic 2, Node 24, React 18, Vite 5.

---

## 5. Base de données et migrations

**15 tables**, toutes créées par Alembic :

| Domaine | Tables |
| :--- | :--- |
| Utilisateurs (SA-13) | `users` (avec `actif`), `profils_candidats` |
| Catalogue (SA-12) | `formations`, `conditions`, `tarifs` |
| Candidatures (SA-13) | `applications` (une seule par candidat et par formation), `consents`, `interviews`, `interview_slots` |
| Assistant | `conversations` (`user_id` vide = visiteur, `derniere_activite`, `date_rattachement`), `messages` |
| RAG (SA-14) | `sources_web`, `pages_web` (hash SHA-256, statut), `chunks` (`VECTOR(1024)`, index HNSW cosinus), `synchronisations` |

Les rôles, établissements, statuts et décisions sont protégés par des contraintes `CHECK` :
PostgreSQL refuse toute autre valeur.

| Migration | Contenu |
| :--- | :--- |
| 0001 | Les 10 tables d'origine (identiques au rapport backend SA-5 / SA-6) |
| 0002 | SA-12 / SA-13 : `actif`, `profils_candidats`, unicité candidat + formation, montants exacts, contraintes `CHECK` |
| 0003 | SA-14 : tables du RAG + extension `vector` |
| 0004 | SA-25 / SA-29 : expiration et rattachement des conversations |
| 0005 | `formations.modalite` |

**Modifier la structure :**
```bash
# 1. modifier app/models/models.py
docker compose exec backend alembic revision --autogenerate -m "description courte"
# 2. RELIRE le fichier généré dans migrations/versions/ :
#    les contraintes CHECK et les renommages de colonnes ne sont pas détectés automatiquement
docker compose restart backend          # applique la migration (ou : alembic upgrade head)
docker compose exec backend alembic check   # doit répondre « No new upgrade operations detected »
```
Ne jamais créer ou modifier une table à la main dans PostgreSQL. Autres commandes :
`alembic current`, `alembic history`, `alembic downgrade -1`.

---

## 6. API

Documentation interactive : http://localhost:8000/docs. Erreurs au format
`{"erreur": {"code", "message", "details"?}}`, JSON en camelCase.

| Module | Routes | Accès |
| :--- | :--- | :--- |
| Auth | `POST /auth/register`, `/auth/login`, `/auth/logout` | public / connecté |
| Formations | `GET /formations` (actives seulement, `?etablissement=IIT`), `GET /formations/{id}`, `/conditions`, `/tarifs` ; `PATCH /formations/{id}` | public ; responsable académique, admin |
| Candidatures | `GET/POST /applications`, `GET/PATCH /applications/{id}`, `POST /applications/{id}/consent` | selon le rôle |
| Entretiens | `GET /interviews/{id}/slots`, `POST …/slot-selection`, `…/confirm`, `…/decision` | candidat / responsables |
| Conversations | `POST /conversations`, `POST /conversations/{id}/messages`, `GET /conversations/{id}`, `GET /conversations`, **`POST /conversations/{id}/rattacher`** | visiteur ou candidat |
| Utilisateurs | `GET/POST /users`, `PATCH/DELETE /users/{id}` | administrateur (lecture : direction) |

**Règles des conversations de visiteurs** (réglables dans `app/config.py`) :

| Paramètre | Valeur | Effet |
| :--- | :--- | :--- |
| `VISITEUR_EXPIRATION_HEURES` | 24 | Après 24 h sans activité : HTTP 410 `CONVERSATION_EXPIREE`, puis suppression au démarrage suivant |
| `VISITEUR_MAX_MESSAGES` | 20 | Au-delà : HTTP 429 `LIMITE_MESSAGES` (« créez un compte pour continuer ») |
| `MEMOIRE_MESSAGES` | 10 | Nombre de messages récents transmis à l'assistant |

Après connexion ou inscription, le frontend rattache automatiquement la conversation du visiteur
à son compte (`rattacherConversationVisiteur()` dans `services/conversations.ts`).

### Pages du frontend

| Espace | Pages |
| :--- | :--- |
| Public | `/` accueil · `/formations` catalogue (filtres établissement et niveau) · `/formations/:id` fiche (nom, établissement, niveau + accès à l'assistant) · `/admissions` · `/a-propos` · `/contact` · `/connexion` · `/inscription` |
| Candidat `/espace-candidat` | tableau de bord · `candidature` (formulaire en 4 étapes + consentement) · `documents` · `entretien` (choix du créneau) · `orientation` (assistant) · `messagerie` |
| Admissions `/service-admissions` | `candidatures` et `candidatures/:id` · `entretiens` (confirmation, décision) · `formations` (niveau des formations, via l'API) · `messagerie` · `rapports` |
| Administration `/administration` | `utilisateurs` · `etablissements` · `campagnes` · `rapports` · `parametres` |

Le chatbot est disponible sur toutes les pages (`components/AssistantOrb.tsx`). Un sélecteur de rôle
dans la barre de navigation permet de passer d'un profil de démonstration à l'autre.
Le catalogue des formations vient **uniquement** de l'API ; d'autres écrans utilisent encore des données
de démonstration du navigateur (voir [Points connus](#9-points-connus-à-traiter)).

---

## 7. Tests

```bash
docker compose exec backend pytest -q tests          # 14 tests
docker compose exec frontend npx tsc -b --noEmit     # vérification TypeScript
```
⚠️ Les tests écrivent dans la base de développement (comptes `candidat.xxxx@test.tn`, `visiteur.xxxx@test.tn`).
Une base de test séparée reste à faire (SA-22).

---

## 8. Continuer : intégration du RAG et du LLM

### Le point d'insertion
Tout se branche dans **`apps/backend/app/assistant.py`**, fonction `generer_reponse(historique, message)`.
Les routes, le frontend et la mémoire sont déjà prêts : il suffit de remplacer le contenu de cette fonction.

```python
def generer_reponse(historique: list[dict], message: str) -> str:
    # historique : les MEMOIRE_MESSAGES derniers messages de la conversation, du plus ancien au plus récent
    #   [{"auteur": "CANDIDAT" | "ASSISTANT", "contenu": "..."}]
    # message    : la nouvelle question
    # retour     : le texte de la réponse (enregistré comme message ASSISTANT)
```
Aujourd'hui, cette fonction répond par mots-clés (texte figé, à ne pas présenter comme réel) et
utilise l'historique pour garder le sujet de la conversation.

### Ce qui est déjà prêt
- Tables du RAG (migration 0003) : `sources_web` → `pages_web` → `chunks.embedding VECTOR(1024)`
  avec index HNSW cosinus, et le journal `synchronisations`.
- Modèles SQLAlchemy `SourceWeb`, `PageWeb`, `Chunk`, `Synchronisation` dans `models.py`.
- `data/rag_sources.json` : sources (IIT d'abord), page exclue (`/mastere/`), informations réservées au LLM.
- `robots.txt` de https://iit.tn : tout est autorisé.

### Ordre conseillé (backlog sprint 2)
1. **SA-30 — choisir le LLM et le modèle d'embedding.** La colonne attend des vecteurs de **1024**
   dimensions (ex. bge-m3, multilingual-e5-large, adaptés au français). Autre taille = nouvelle migration.
   Ne jamais committer de clé d'API : la mettre dans `.env` et l'ajouter à `app/config.py` et à `.env.example`.
2. **SA-44 — collecter et extraire le texte** des pages de https://iit.tn (sauf `/mastere/`) → `pages_web`
   (`contenu_texte`, `hash_contenu` SHA-256, `url_source` des formations déjà en base).
3. **SA-45 / SA-46 — découper et vectoriser** → `chunks` (`ordre`, `contenu`, `embedding`).
4. **SA-53 — recherche** : les k morceaux les plus proches (`embedding <=> :vecteur_question`, distance cosinus).
5. **SA-54 / SA-55 — réponse avec sources** : envoyer au LLM la question, l'historique et les passages,
   et citer les URL des pages utilisées.
6. **SA-48 → SA-50 — synchronisation** : comparer les hash, ne retraiter que les pages modifiées,
   journaliser dans `synchronisations`.
7. **SA-57 / SA-58 — évaluation** : un jeu de questions de test sur l'IIT.
8. Ensuite seulement : élargir à l'ISB.

### Règles à respecter
- **Ne jamais inventer.** Sans passage pertinent, l'assistant répond qu'il n'a pas l'information et
  oriente vers le service des admissions. C'est particulièrement important pour les **frais**, qui ne sont
  donnés que par l'assistant : toujours citer la source.
- **Une panne n'est pas une suppression (SA-50).** Une page en erreur (ex. HTTP 503) passe au statut
  `ERREUR` mais **garde ses chunks** ; ne la marquer `SUPPRIMEE` qu'après plusieurs 404 confirmés.
- L'assistant ne doit **pas proposer** *Génie des Télécommunications* (absent du plan d'études).
- SA-40 à SA-42 (dépôt de documents officiels) : prévoir que `pages_web` puisse aussi accueillir des
  **fichiers** (brochures PDF), pour ne pas dépendre d'un seul site (cf. la panne de l'ISB).

---

## 9. Points connus à traiter

| Point | Détail |
| :--- | :--- |
| Base de test | Les tests écrivent dans la base de développement (SA-22). |
| Parcours de candidature côté frontend | Le dossier candidat, les pièces jointes et une partie des listes utilisent encore le stockage du navigateur (`services/store.ts`, `mockData.ts`) au lieu de l'API. |
| Entretiens | Pas de route pour créer un entretien : script `apps/backend/create_interview.py`. |
| ISB | Catalogue ISB à charger quand https://isb.tn sera de nouveau en ligne ; une formation **de test** ISB reste affichée en attendant. |

**À ne jamais publier :** `.env`, clés d'API, bases `*.db`, dossiers `.venv*` (tous exclus par le `.gitignore`).

> Toute l'équipe travaille avec Docker : le mode local avec SQLite et les environnements `.venv312` /
> `.venv-local` ne sont plus utilisés et ont été retirés du dépôt. Les dépendances Python sont dans
> `apps/backend/requirements.txt` et s'installent automatiquement dans le conteneur.

---

## 10. Organisation Git

- `main` : versions stables
- `develop` : intégration des fonctionnalités
- `feature/SA-*` : une branche par story Jira, fusionnée dans `develop` par pull request
