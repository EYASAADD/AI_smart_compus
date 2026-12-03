"""Outil de TEST : crée un entretien avec 3 créneaux pour une candidature.
Il joue le rôle de l'agent de coordination, qui n'existe pas encore.
Utilisation :  python create_interview.py <id_candidature> [email_du_responsable]
"""
import sys
from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from app.database import SessionLocal
from app.models.models import Application, Interview, InterviewSlot, User

if len(sys.argv) < 2:
    sys.exit("Utilisation : python create_interview.py <id_candidature> [email_du_responsable]")

application_id = sys.argv[1]
email = sys.argv[2] if len(sys.argv) > 2 else "entretien@test.tn"

with SessionLocal() as db:
    application = db.get(Application, application_id)
    if application is None:
        sys.exit(f"Candidature introuvable : {application_id}")
    responsable = db.scalar(select(User).where(User.email == email))
    if responsable is None or responsable.role != "RESPONSABLE_ENTRETIEN":
        sys.exit(f"{email} n'est pas un responsable entretien.")

    interview = Interview(application_id=application.id, responsable_id=responsable.id)
    demain = (datetime.now(timezone.utc) + timedelta(days=1)).replace(minute=0, second=0, microsecond=0, tzinfo=None)
    for heure in (10, 11, 14):
        debut = demain.replace(hour=heure)
        interview.slots.append(InterviewSlot(debut=debut, fin=debut + timedelta(minutes=30)))
    application.statut = "ENTRETIEN_PLANIFIE"
    db.add(interview)
    db.commit()
    print("Entretien créé.")
    print("id de l'entretien :", interview.id)