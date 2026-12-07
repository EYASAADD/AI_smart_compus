"""SA-45 : découpe les textes extraits et calcule leurs vecteurs (table chunks).

Usage :
    docker compose exec backend python indexer.py              # documents + pages, ce qui a changé
    docker compose exec backend python indexer.py documents    # documents seulement
    docker compose exec backend python indexer.py pages        # pages web seulement
    docker compose exec backend python indexer.py --forcer     # tout réindexer (nouveau modèle, nouvelles règles)

À lancer après extraire_textes.py (SA-44). Idempotent : un texte déjà indexé et inchangé n'est pas retraité.
Le premier lancement télécharge le modèle d'embedding (~2,3 Go, volume Docker « modeles_ia »).
"""
import sys
import time

from app.database import SessionLocal
from app.rag.embeddings import encodeur_par_defaut
from app.rag.indexation import indexer_documents, indexer_pages, retirer_morceaux_perimes


def main(arguments: list[str]) -> int:
    forcer = "--forcer" in arguments
    cibles = [a for a in arguments if not a.startswith("--")]
    cible = cibles[0] if cibles else "tout"
    if cible not in ("tout", "documents", "pages"):
        print(__doc__)
        return 2

    debut = time.monotonic()
    encodeur = encodeur_par_defaut()
    print(f"Modèle d'embedding : {encodeur.nom} ({time.monotonic() - debut:.0f} s de chargement)")
    with SessionLocal() as db:
        retires = retirer_morceaux_perimes(db)
        if retires:
            print(f"Morceaux retirés (document non publié ou page supprimée) : {retires}")
        if cible in ("tout", "documents"):
            bilan = indexer_documents(db, encodeur, forcer)
            print("Documents : " + ", ".join(f"{k} : {v}" for k, v in bilan.items()))
        if cible in ("tout", "pages"):
            bilan, non_classees = indexer_pages(db, encodeur, forcer)
            print("Pages web : " + ", ".join(f"{k} : {v}" for k, v in bilan.items()))
            for url in non_classees:
                print(f"  ! page non classée (catégorie AUTRE) : {url} -> l'ajouter dans rag_sources.json")
    print(f"Terminé en {time.monotonic() - debut:.0f} s.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
