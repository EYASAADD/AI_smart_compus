"""Télécharge les documents officiels listés dans data/documents_officiels.json et les enregistre (SA-42).

Usage : docker compose exec backend python import_documents.py

Deux origines :
- « documents »          : téléchargés depuis le site officiel (url_source) ;
- « documents_fournis »  : fichiers remis par l'établissement, à placer dans data/documents_fournis/
                           (dossier hors Git : documents internes). Un fichier absent est signalé et ignoré.

Idempotent :
- document déjà enregistré avec le même fichier          -> ignoré ;
- même adresse officielle mais fichier modifié sur le site -> nouvelle version (indexation à refaire) ;
- nouveau document                                       -> enregistré et publié.
- entrée marquée « archive »                             -> archivé (retiré de l'assistant).
"""
import json
import sys
import urllib.request
from pathlib import Path

from sqlalchemy import select

from app import documents as service
from app.database import SessionLocal
from app.errors import ApiError
from app.models.models import Document, Formation, now

FICHIER = Path(__file__).parent / "data" / "documents_officiels.json"
DOSSIER_FOURNIS = Path(__file__).parent / "data" / "documents_fournis"
NAVIGATEUR = "Mozilla/5.0 (compatible; SmartCampusBot/0.1; documents officiels)"


def telecharger(url: str) -> bytes:
    requete = urllib.request.Request(url, headers={"User-Agent": NAVIGATEUR})
    with urllib.request.urlopen(requete, timeout=60) as reponse:
        return reponse.read(service.taille_max_octets() + 1)


def main() -> int:
    config = json.loads(FICHIER.read_text(encoding="utf-8"))
    entrees = config["documents"] + config.get("documents_fournis", [])
    bilan = {"ajoutés": 0, "mis à jour": 0, "inchangés": 0, "archivés": 0, "absents": 0, "erreurs": 0}
    with SessionLocal() as db:
        for entree in entrees:
            url = entree.get("url_source")
            try:
                if url:
                    nom_fichier = url.rsplit("/", 1)[-1]
                    contenu = telecharger(url)
                else:
                    nom_fichier = entree["fichier"]
                    chemin = DOSSIER_FOURNIS / nom_fichier
                    if not chemin.is_file():
                        bilan["absents"] += 1
                        print(f"  ? {entree['titre']} : fichier absent ({chemin.name}), ignoré")
                        continue
                    contenu = chemin.read_bytes()
                formation_id = None
                if entree.get("formation"):
                    formation_id = db.scalar(
                        select(Formation.id).where(
                            Formation.etablissement == entree["etablissement"], Formation.nom == entree["formation"]
                        )
                    )
                    if formation_id is None:
                        print(f"  ! formation inconnue « {entree['formation']} » : document non lié")

                # Un document est reconnu par son adresse officielle, ou à défaut par son titre.
                cle = Document.url_source == url if url else (
                    (Document.etablissement == entree["etablissement"]) & (Document.titre == entree["titre"])
                )
                existant = db.scalar(select(Document).where(cle))
                if existant is None:
                    service.enregistrer_document(
                        db,
                        contenu=contenu,
                        nom_fichier=nom_fichier,
                        etablissement=entree["etablissement"],
                        titre=entree["titre"],
                        type_document=entree["type_document"],
                        description=entree.get("description"),
                        formation_id=formation_id,
                        url_source=url,
                        page_origine=entree.get("page_origine"),
                        publier=True,
                    )
                    bilan["ajoutés"] += 1
                    print(f"  + {entree['titre']}")
                elif existant.hash_fichier == service.empreinte(contenu):
                    bilan["inchangés"] += 1
                    print(f"  = {entree['titre']}")
                else:
                    service.remplacer_fichier(db, existant, contenu, nom_fichier)
                    bilan["mis à jour"] += 1
                    print(f"  ~ {entree['titre']} (version {existant.version})")
                if entree.get("archive"):
                    document = db.scalar(select(Document).where(cle))
                    if document.statut != "ARCHIVE":
                        document.statut = "ARCHIVE"
                        document.date_mise_a_jour = now()
                        service.retirer_du_rag(db, document)
                        db.commit()
                        bilan["archivés"] += 1
                        print(f"  - {entree['titre']} archivé : {entree['archive']}")
            except (ApiError, OSError) as erreur:
                db.rollback()
                bilan["erreurs"] += 1
                detail = erreur.message if isinstance(erreur, ApiError) else str(erreur)
                print(f"  x {entree['titre']} : {detail}")
    print(", ".join(f"{cle} : {valeur}" for cle, valeur in bilan.items()))
    return 1 if bilan["erreurs"] else 0


if __name__ == "__main__":
    sys.exit(main())
