"""Charge la grille officielle des frais (data/tarifs_officiels.json) dans la table tarifs (SA-12).

Usage : docker compose exec backend python import_tarifs.py

- Idempotent : une ligne = (formation, année universitaire, année d'études, public, langue, profil) ;
  elle est créée ou mise à jour, jamais dupliquée.
- Contrôle chaque ligne : montant total = frais d'inscription + frais de scolarité. Une erreur arrête tout
  (aucune donnée partielle n'est enregistrée).
- Chaque tarif est relié au document officiel d'où il vient (table documents).
"""
import json
import sys
from decimal import Decimal
from pathlib import Path

from sqlalchemy import select

from app.database import SessionLocal
from app.models.models import Document, Formation, Tarif

FICHIER = Path(__file__).parent / "data" / "tarifs_officiels.json"


def main() -> int:
    grille = json.loads(FICHIER.read_text(encoding="utf-8"))
    etablissement = grille["etablissement"]
    annee_universitaire = grille["annee_universitaire"]
    erreurs: list[str] = []
    bilan = {"créés": 0, "mis à jour": 0, "inchangés": 0}

    with SessionLocal() as db:
        document_id = db.scalar(
            select(Document.id).where(Document.etablissement == etablissement, Document.titre == grille["document"])
        )
        if document_id is None:
            print(f"  ! document source « {grille['document']} » absent : lancer d'abord import_documents.py")

        for bloc in grille["grilles"]:
            for nom in bloc["formations"]:
                formation = db.scalar(
                    select(Formation).where(Formation.etablissement == etablissement, Formation.nom == nom)
                )
                if formation is None:
                    erreurs.append(f"formation inconnue : {nom}")
                    continue
                for rang, (total, inscription, scolarite) in enumerate(bloc["annees"], start=1):
                    total, inscription, scolarite = (Decimal(str(v)) for v in (total, inscription, scolarite))
                    if total != inscription + scolarite:
                        erreurs.append(
                            f"{bloc['reference']}, année {rang} : {total} ≠ {inscription} + {scolarite}"
                        )
                        continue
                    valeurs = {
                        "montant": total,
                        "devise": bloc["devise"],
                        "periode": "annuel",
                        "frais_inscription": inscription,
                        "frais_scolarite": scolarite,
                        "document_id": document_id,
                        "reference": bloc["reference"],
                    }
                    existant = db.scalar(
                        select(Tarif).where(
                            Tarif.formation_id == formation.id,
                            Tarif.annee_universitaire == annee_universitaire,
                            Tarif.annee_etude == rang,
                            Tarif.public == bloc["public"],
                            Tarif.langue.is_(None) if bloc["langue"] is None else Tarif.langue == bloc["langue"],
                            Tarif.profil == bloc["profil"],
                        )
                    )
                    if existant is None:
                        db.add(
                            Tarif(
                                formation_id=formation.id,
                                annee_universitaire=annee_universitaire,
                                annee_etude=rang,
                                public=bloc["public"],
                                langue=bloc["langue"],
                                profil=bloc["profil"],
                                **valeurs,
                            )
                        )
                        bilan["créés"] += 1
                    elif any(getattr(existant, k) != v for k, v in valeurs.items()):
                        for k, v in valeurs.items():
                            setattr(existant, k, v)
                        bilan["mis à jour"] += 1
                    else:
                        bilan["inchangés"] += 1

        if erreurs:
            db.rollback()
            print("Import annulé, rien n'a été enregistré :")
            for erreur in erreurs:
                print(f"  x {erreur}")
            return 1
        db.commit()
    print(", ".join(f"{cle} : {valeur}" for cle, valeur in bilan.items()))
    return 0


if __name__ == "__main__":
    sys.exit(main())
