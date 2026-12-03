"""Charge le catalogue officiel (data/catalogue_officiel.json) dans la table formations.

Usage : docker compose exec backend python import_catalogue.py

- Une formation est reconnue par (établissement, nom) : relancer le script met à jour sans dupliquer.
- Seuls nom, établissement, niveau, durée, modalité et url_source sont chargés (décision d'équipe).
- Les formations de TEST (description contenant « donnée de test ») des établissements présents
  dans le fichier sont désactivées (actif = false), pas supprimées : des candidatures y sont liées.
"""
import json
from pathlib import Path

from sqlalchemy import select

from app.database import SessionLocal, init_db
from app.models.models import Formation, now

FICHIER = Path(__file__).resolve().parent / "data" / "catalogue_officiel.json"
CHAMPS = ("niveau", "duree", "modalite", "url_source")


def importer() -> None:
    donnees = json.loads(FICHIER.read_text(encoding="utf-8"))["formations"]
    etablissements = {f["etablissement"] for f in donnees}
    crees = maj = 0

    with SessionLocal() as db:
        for f in donnees:
            formation = db.scalar(
                select(Formation).where(Formation.etablissement == f["etablissement"], Formation.nom == f["nom"])
            )
            if formation is None:
                formation = Formation(etablissement=f["etablissement"], nom=f["nom"])
                db.add(formation)
                crees += 1
            else:
                maj += 1
            for champ in CHAMPS:
                setattr(formation, champ, f.get(champ))
            formation.actif = True
            formation.date_mise_a_jour = now()

        tests = db.scalars(
            select(Formation).where(
                Formation.etablissement.in_(etablissements),
                Formation.description.contains("donnée de test"),
                Formation.actif.is_(True),
            )
        ).all()
        for t in tests:
            t.actif = False
        db.commit()

    print(f"Catalogue officiel : {crees} formation(s) créée(s), {maj} mise(s) à jour.")
    print(f"Formations de test désactivées : {len(tests)} ({', '.join(sorted(etablissements))}).")


if __name__ == "__main__":
    init_db()
    importer()
