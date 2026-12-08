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
docker compose exec backend python import_documents.py   # documents officiels IIT (site + data/documents_fournis/)
docker compose exec backend python import_tarifs.py      # grille officielle des frais 2026-2027 (table tarifs)
docker compose exec backend python extraire_textes.py    # texte des documents publiés + pages de iit.tn (relançable)
docker compose exec backend python indexer.py            # SA-45 : morceaux + vecteurs (1er lancement : télécharge bge-m3, ~4 Go)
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
| SA-16 / SA-17 PostgreSQL, tables, relations, migrations | ✅ | PostgreSQL 16 + pgvector, Alembic 0001 → 0009 |
| SA-18 Données de démonstration | ✅ | `seed.py` (comptes) + `import_catalogue.py` (catalogue IIT officiel) |
| SA-20 / SA-21 API formations, conditions, tarifs | ✅ | `app/routers/formations.py` |
| SA-25 Sessions visiteurs (expiration, limite de messages) | ✅ | `app/routers/conversations.py` |
| SA-26 Mémoire temporaire (historique transmis à l'assistant) | ✅ | `app/assistant.py` |
| SA-29 Rattacher la conversation d'un visiteur à son compte | ✅ | `POST /conversations/{id}/rattacher` |
| SA-22 Vérifier les API | ◐ 26 tests, base de test pas encore séparée | `apps/backend/tests` |
| SA-3 / SA-4 Acteurs, processus, architecture | ◐ documentation | diagramme de classes UML à partager |
| **SA-30, SA-32 → SA-38 Sélection et intégration du LLM** | ❌ **à faire** | `app/assistant.py` |
| SA-41 API de gestion des documents officiels (sprint 2) | ✅ | `app/routers/documents.py` |
| SA-42 Enregistrer les fichiers et leurs informations (sprint 2) | ✅ | table `documents`, `app/documents.py`, `import_documents.py` (15 documents IIT : 10 du site, 5 fournis) |
| SA-44 Extraire le texte des documents et du site (sprint 2) | ✅ | `app/rag/extraction.py`, `app/rag/textes.py`, `extraire_textes.py` (14 documents, 37 pages de iit.tn) |
| SA-45 Découpage et embeddings (sprint 2) | ✅ | `app/rag/decoupage.py`, `app/rag/embeddings.py`, `app/rag/indexation.py`, `indexer.py` (214 morceaux, bge-m3) |
| SA-46 Base vectorielle : enregistrer et rechercher les passages autorisés (sprint 2) | ✅ | `app/rag/recherche.py` (`rechercher_passages`), migration 0009, `tests/test_recherche.py` |
| **SA-47 → SA-58 Synchronisation, RAG, évaluation** (sprint 2) | ❌ **à faire** | voir section 8 |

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
| `apps/backend/migrations/versions/` | Migrations Alembic 0001 → 0009 |
| `apps/backend/data/catalogue_officiel.json` | Catalogue IIT officiel (chargé par `import_catalogue.py`) |
| `apps/backend/data/documents_officiels.json` | Documents officiels IIT retenus, archivés et écartés (chargés par `import_documents.py`) |
| `apps/backend/data/tarifs_officiels.json` | Grille des frais IIT 2026-2027 transcrite (chargée par `import_tarifs.py`) |
| `apps/backend/data/rag_sources.json` | Sources du RAG, pages exclues, catégories des pages (SA-45), informations réservées au LLM |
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
| Catalogue (SA-12) | `formations`, `conditions`, `tarifs` : 121 lignes officielles 2026-2027, une par formation × année d'études × public (`NATIONAL` en TND / `ETRANGER` en EUR) × langue (`FR` / `ANG`) × profil (`STANDARD` / `DIPLOME_NAU`), avec inscription + scolarité et lien vers le document source |
| Candidatures (SA-13) | `applications` (une seule par candidat et par formation), `consents`, `interviews`, `interview_slots` |
| Assistant | `conversations` (`user_id` vide = visiteur, `derniere_activite`, `date_rattachement`), `messages` |
| RAG (SA-14) | `sources_web`, `pages_web` (hash SHA-256, statut), `chunks` (`VECTOR(1024)`, index HNSW cosinus), `synchronisations` |
| Documents officiels (SA-42) | `documents` : informations + fichier (chemin, type, taille, SHA-256 unique, version), statut `BROUILLON` / `PUBLIE` / `ARCHIVE`, `statut_indexation` ; un `chunk` vient d'une page **ou** d'un document |

Les rôles, établissements, statuts et décisions sont protégés par des contraintes `CHECK` :
PostgreSQL refuse toute autre valeur.

| Migration | Contenu |
| :--- | :--- |
| 0001 | Les 10 tables d'origine (identiques au rapport backend SA-5 / SA-6) |
| 0002 | SA-12 / SA-13 : `actif`, `profils_candidats`, unicité candidat + formation, montants exacts, contraintes `CHECK` |
| 0003 | SA-14 : tables du RAG + extension `vector` |
| 0004 | SA-25 / SA-29 : expiration et rattachement des conversations |
| 0005 | `formations.modalite` |
| 0006 | SA-41 / SA-42 : table `documents`, `chunks.document_id` |
| 0007 | SA-12 : grille des frais (`tarifs` : montants à 3 décimales, année, public, langue, profil, source) |
| 0008 | SA-45 : `chunks.categorie` (thème du morceau, pour filtrer la recherche) |
| 0009 | SA-46 : `chunks.etablissement`, `chunks.page_debut` / `page_fin` (filtrer IIT/ISB, citer la page) |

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
| Documents officiels | `POST /documents` (multipart : `fichier`, `titre`, `etablissement`, `type_document`, `formation_id`?, `publier`?), `GET /documents` (`?etablissement`, `type_document`, `statut`, `formation_id`), `GET /documents/types`, `GET /documents/{id}`, `GET /documents/{id}/fichier`, `PATCH /documents/{id}`, `PUT /documents/{id}/fichier` (nouvelle version), `POST …/publier`, `POST …/archiver`, `DELETE /documents/{id}` | responsable académique, admin (lecture : direction) |

**Règles des documents** : PDF, DOCX, TXT ou MD, 20 Mo maximum, contenu vérifié (un `.exe` renommé en `.pdf` est refusé).
Un même fichier ne peut être déposé deux fois (HTTP 409 `DOCUMENT_EXISTANT`). Les fichiers sont dans le volume Docker
`documents` (`/data/documents`), nommés par leur empreinte SHA-256. Remplacer le fichier crée une nouvelle version et remet
l'indexation à `EN_ATTENTE`. Archiver retire le document de l'assistant ; un document publié ne peut pas être supprimé.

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
docker compose exec backend pytest -q tests          # 26 tests
docker compose exec frontend npx tsc -b --noEmit     # vérification TypeScript
```
⚠️ Les tests écrivent dans la base de développement (comptes `candidat.xxxx@test.tn`, `visiteur.xxxx@test.tn`).
Une base de test séparée reste à faire (SA-22).

---

## 8. Continuer : intégration du RAG et du LLM

### Le point d'insertion
Tout se branche dans **`apps/backend/app/assistant.py`**, fonction `generer_reponse(historique, message)`.
Les routes, le frontend et la mémoire sont déjà prêts : il suffit de remplacer le contenu de cette fonction.
Pour trouver les passages à donner au LLM, appeler **`rechercher_passages(question, etablissement, k)`**
(`app/rag/recherche.py`, SA-46) : voir « Base vectorielle » ci-dessous.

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
- **Documents officiels (SA-41 / SA-42)** : table `documents` et API. 15 documents de l'IIT sont enregistrés
  et publiés : 10 récupérés sur le site, plus 5 fournis par l'établissement (grille des **frais 2026-2027** et
  plans d'études des 4 licences en informatique). Les fichiers fournis sont internes : ils sont dans
  `apps/backend/data/documents_fournis/`, **exclus de Git** ; les demander au responsable du projet.
  Venant du site : critères d'admission, règlement intérieur, 6 plans d'études, politique qualité, mobilité
  internationale.
- **Texte extrait (SA-44)** : `extraire_textes.py` remplit `documents.contenu_texte` (14 documents publiés,
  ~173 000 caractères, aucun PDF scanné : pas d'OCR nécessaire) et `pages_web` (37 pages liées depuis l'accueil
  de https://iit.tn, sauf `/mastere/`). ISB ignoré tant que `"actif": false` dans `rag_sources.json`.
  Nettoyage : en-têtes / pieds de page répétés retirés, `[Page N]` dans les PDF, menu et pied de page des
  pages web retirés, **coordonnées bancaires (RIB, IBAN, SWIFT) masquées**. Relançable : un texte inchangé n'est
  pas réécrit ; un texte modifié perd ses `chunks` et repasse `EN_ATTENTE` (à réindexer avec `indexer.py`).
  6 pages ont peu ou pas de texte (liens, images) : ignorées au découpage.
- **Morceaux et vecteurs (SA-45)** : `indexer.py` découpe les textes publiés et remplit `chunks` : 214 morceaux
  (146 issus de 14 documents, 68 issus de 31 pages ; 6 pages trop courtes ignorées), ~300 tokens en moyenne.
  Découpage : par page de PDF (les tableaux ne sont pas coupés entre deux pages), puis paragraphes et phrases,
  ~1500 caractères par morceau avec 200 caractères de recouvrement. Chaque morceau commence par un en-tête
  `[IIT · Frais · titre · page 4]`, vectorisé avec le texte. **`chunks.categorie`** : le `type_document` pour un
  document, la catégorie de l'URL (`categories_pages` dans `rag_sources.json`) pour une page ; une page non
  classée est signalée par `indexer.py`. Modèle : **BAAI/bge-m3** (1024 dimensions, multilingue, local sur CPU,
  sans clé d'API), réglable dans `app/config.py` (`EMBEDDING_MODELE`) ; téléchargé une seule fois dans le volume
  Docker `modeles_ia`. Changer de modèle = `python indexer.py --forcer`. Relançable : seuls les textes modifiés
  (SA-44 supprime leurs morceaux) sont retraités ; les morceaux d'un document archivé ou d'une page supprimée
  sont retirés ; un document en erreur d'extraction garde ses anciens morceaux.
  **Premier lancement** : le modèle est téléchargé (~4,3 Go : la version récente de `transformers` refuse l'ancien
  format `pytorch_model.bin` et récupère aussi la version *safetensors*) ; compter environ 1 h avec une connexion
  lente, puis ~2 min pour vectoriser le corpus. Ensuite le modèle se charge en quelques secondes.
  Contrôle fait le 2026-12-07 (recherche cosinus) : frais de la licence informatique → grille des frais page 4 ;
  conditions d'admission (en français **et en arabe**) → critères d'admission ; bourses → page Bourses ;
  absences → règlement intérieur. **L'Arabizi ne marche pas encore** (« chhal el frais mta3 génie civil » ne
  remonte pas les frais) : normalisation à prévoir (epic E2).
- **Base vectorielle et recherche (SA-46)** : PostgreSQL + pgvector (même base que les documents : un document
  archivé perd ses vecteurs dans la même transaction, pas de second système à synchroniser). Chaque morceau
  porte son établissement et ses pages (migration 0009). Point d'entrée pour l'assistant :
  ```python
  from app.rag.recherche import rechercher_passages
  passages = rechercher_passages("Combien coûte la licence ?", "IIT", k=5)            # categorie="FRAIS" en option
  # -> [Passage(texte, titre, source, page_debut, page_fin, categorie, etablissement, similarite, ...)]
  ```
  Ne renvoie **que** des passages autorisés, vérifiés sur l'origine même si un morceau interdit restait en
  base : document `PUBLIE` (ni brouillon ni archive), page non supprimée et non exclue, **même établissement**
  (une question IIT ne remonte jamais l'ISB). Testé avec des documents de test (`tests/test_recherche.py`) :
  brouillon, archive, ISB, page supprimée, page exclue, morceau incohérent ; tous écartés. La question est
  vectorisée par le même encodeur que les morceaux. Index HNSW : avec 214 morceaux, PostgreSQL préfère un tri
  simple (~4 ms) ; il passe sur l'index HNSW quand le corpus grossit (vérifié avec `EXPLAIN`), et
  `hnsw.iterative_scan` garantit k résultats malgré les filtres. **Pas de seuil de similarité** : à ajouter
  dans SA-53 (le « Passeport des études » remonte parfois hors sujet).

### Ordre conseillé (backlog sprint 2)
1. **SA-30 — choisir le LLM** (et confirmer le modèle d'embedding : bge-m3 est en place, voir SA-45).
   La colonne attend des vecteurs de **1024** dimensions. Autre taille = nouvelle migration.
   Ne jamais committer de clé d'API : la mettre dans `.env` et l'ajouter à `app/config.py` et à `.env.example`.
2. ~~SA-44 — extraire le texte~~ : fait (voir ci-dessus).
3. ~~SA-45 — découper et vectoriser~~ et ~~SA-46 — base vectorielle~~ : faits (voir ci-dessus).
4. **SA-53 — recherche** : améliorer `rechercher_passages` (SA-46) : seuil de similarité (ne rien renvoyer
   plutôt qu'un passage hors sujet), éventuellement recherche par mots-clés en complément.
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
- **Seuls les documents `PUBLIE` vont dans le RAG.** Un document archivé perd ses `chunks` ; un fichier remplacé
  doit être réindexé (`statut_indexation = EN_ATTENTE`).

---

## 9. Points connus à traiter

| Point | Détail |
| :--- | :--- |
| Base de test | Les tests écrivent dans la base de développement (SA-22). |
| Parcours de candidature côté frontend | Le dossier candidat, les pièces jointes et une partie des listes utilisent encore le stockage du navigateur (`services/store.ts`, `mockData.ts`) au lieu de l'API. |
| Entretiens | Pas de route pour créer un entretien : script `apps/backend/create_interview.py`. |
| ISB | Catalogue ISB à charger quand https://isb.tn sera de nouveau en ligne ; une formation **de test** ISB reste affichée en attendant. |
| Frais IIT | Grille officielle 2026-2027 chargée dans `tarifs` (121 lignes) et enregistrée comme document `FRAIS`. Exemple : Licence informatique, 1ère année, national francophone = 6800 DT (800 d'inscription + 6000 de scolarité). La grille prévoit 9 tranches mensuelles (15/09 → avant les examens du S2) ; l'équipe indique 10 mois (septembre → juin) : **à confirmer avec le service financier** avant de faire calculer une mensualité par l'assistant. Non repris : « Licence industriel » (étrangers, formations concernées inconnues), Mastère (absent). À signaler à l'IIT : RIB différent entre le site (25 007…) et la grille (25 022… / 25 050…), tranche mal saisie (« 11227,500 », ingénieur informatique ANG, étrangers), dates Génie Civil restées en 2025-2026. **L'assistant ne doit pas donner de coordonnées bancaires** : renvoyer vers le service financier. |
| Documents IIT | Le « Guide des étudiants » lié sur le site est un lien cassé (HTTP 404). Pas de calendrier universitaire publié. |
| Interface documents | Les API de SA-41 existent, mais pas encore d'écran dans l'espace « Service admissions » : utiliser Swagger (`/docs`). |
| Page Contact (RAG) | L'adresse et le téléphone de l'IIT sont retirés à l'extraction (SA-44) car répétés dans le pied de toutes les pages : la page `/contact-3/` est presque vide et l'assistant ne peut pas donner les coordonnées. À corriger dans SA-44 (garder le pied de page une fois). |
| Recherche (SA-53) | Le « Passeport des études » (mobilité internationale) fait 56 morceaux sur 214 et remonte parfois hors sujet : prévoir un seuil de similarité et le filtre `chunks.categorie`. |
| Arabizi | Les questions en Arabizi ne retrouvent pas encore les bons passages : normalisation à faire avant la recherche (epic E2). |

**À ne jamais publier :** `.env`, clés d'API, bases `*.db`, dossiers `.venv*` (tous exclus par le `.gitignore`).

> Toute l'équipe travaille avec Docker : le mode local avec SQLite et les environnements `.venv312` /
> `.venv-local` ne sont plus utilisés et ont été retirés du dépôt. Les dépendances Python sont dans
> `apps/backend/requirements.txt` et s'installent automatiquement dans le conteneur.


---

## 10. Organisation Git

- `main` : versions stables
- `develop` : intégration des fonctionnalités
- `feature/SA-*` : une branche par story Jira, fusionnée dans `develop` par pull request
