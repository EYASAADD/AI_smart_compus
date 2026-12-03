"""Données de TEST pour le développement. À remplacer par les données officielles (SA-20 / SA-21)."""
from sqlalchemy import select

from app.database import SessionLocal, init_db
from app.models.models import Condition, Formation, Tarif, User
from app.security import hash_password

init_db()

FORMATIONS = [
    ("Licence en Informatique", "IIT", "Formation de 3 ans en informatique (donnée de test).",
     ["Baccalauréat obtenu", "Dossier de candidature complet"], [(4500.0, "TND", "annuel")]),
    ("Cycle Préparatoire Intégré", "IIT", "Deux ans de préparation avant le cycle ingénieur (donnée de test).",
     ["Baccalauréat scientifique ou technique", "Entretien de motivation"], [(5000.0, "TND", "annuel")]),
    ("Cycle Ingénieur en Informatique", "IIT", "Trois ans pour devenir ingénieur (donnée de test).",
     ["Réussite du cycle préparatoire ou équivalent", "Entretien"], [(6000.0, "TND", "annuel")]),
    ("Licence en Gestion", "ISB", "Formation de 3 ans en gestion (donnée de test).",
     ["Baccalauréat obtenu", "Dossier de candidature complet"], [(4200.0, "TND", "annuel")]),
]

# Comptes de TEST (mot de passe de développement uniquement)
COMPTES = [
    ("amira.benali@exemple.com", "CANDIDAT", None),
    ("candidat@test.tn", "CANDIDAT", None),
    ("responsable.iit@test.tn", "RESPONSABLE_ACADEMIQUE", "IIT"),
    ("responsable.isb@test.tn", "RESPONSABLE_ACADEMIQUE", "ISB"),
    ("entretien@test.tn", "RESPONSABLE_ENTRETIEN", None),
    ("direction@test.tn", "DIRECTION", None),
    ("admin@test.tn", "ADMINISTRATEUR", None),
]
MOT_DE_PASSE_TEST = "Test12345!"

with SessionLocal() as db:
    if db.scalar(select(Formation).limit(1)) is None:
        for nom, etab, desc, conditions, tarifs in FORMATIONS:
            f = Formation(nom=nom, etablissement=etab, description=desc)
            f.conditions = [Condition(texte=t) for t in conditions]
            f.tarifs = [Tarif(montant=m, devise=d, periode=p) for m, d, p in tarifs]
            db.add(f)
        print("Formations de test créées.")
    else:
        print("Formations déjà présentes : rien à faire.")

    for email, role, etab in COMPTES:
        if db.scalar(select(User).where(User.email == email)) is None:
            db.add(User(email=email, mot_de_passe_hash=hash_password(MOT_DE_PASSE_TEST), role=role, etablissement=etab))
            print(f"Compte créé : {email} ({role})")
    db.commit()