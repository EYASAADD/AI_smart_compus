"""SA-44 : extrait le texte des documents publiés et des pages des sites officiels actifs.

Usage :
    docker compose exec backend python extraire_textes.py              # documents + sites
    docker compose exec backend python extraire_textes.py documents    # documents seulement
    docker compose exec backend python extraire_textes.py sites        # sites seulement

Idempotent : un texte inchangé n'est pas réécrit et ses morceaux indexés sont conservés.
Sites et pages exclues : data/rag_sources.json (seules les sources « actif »: true sont collectées).
"""
import sys

from app.database import SessionLocal
from app.rag.textes import collecter_site, extraire_documents_publies, lire_config


def main(cible: str) -> int:
    code = 0
    with SessionLocal() as db:
        if cible in ("tout", "documents"):
            bilan = extraire_documents_publies(db)
            print("Documents publiés : " + ", ".join(f"{k} : {v}" for k, v in bilan.items()))
            code |= 1 if bilan["erreur"] else 0
        if cible in ("tout", "sites"):
            config = lire_config()
            exclues = {p["url"] for p in config.get("pages_exclues", [])}
            for source in config["sources"]:
                if not source.get("actif"):
                    print(f"Site {source['url_base']} : ignoré ({source.get('raison_inactif', 'inactif')})")
                    continue
                journal = collecter_site(db, source["etablissement"], source["nom"], source["url_base"], exclues)
                print(
                    f"Site {source['url_base']} : {journal.statut.lower()} - ajoutées {journal.pages_ajoutees}, "
                    f"modifiées {journal.pages_modifiees}, inchangées {journal.pages_inchangees}"
                )
                if journal.message_erreur:
                    print(f"  ! {journal.message_erreur}")
                code |= 1 if journal.statut == "ECHOUEE" else 0
    return code


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "tout"))
