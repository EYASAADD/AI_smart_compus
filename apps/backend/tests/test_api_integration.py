import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}

def test_public_formations():
    # Consultation sans être connecté (public)
    res = client.get("/formations")
    assert res.status_code == 200
    data = res.json()
    assert isinstance(data, list)
    assert len(data) >= 4
    
    # Détail d'une formation
    res_detail = client.get(f"/formations/{data[0]['id']}")
    assert res_detail.status_code == 200
    assert "nom" in res_detail.json()
    
    # Conditions et Tarifs
    res_cond = client.get(f"/formations/{data[0]['id']}/conditions")
    assert res_cond.status_code == 200
    res_tarif = client.get(f"/formations/{data[0]['id']}/tarifs")
    assert res_tarif.status_code == 200

def test_auth_login():
    # Login candidat seed
    res = client.post("/auth/login", json={"email": "amira.benali@exemple.com", "password": "Test12345!"})
    assert res.status_code == 200
    body = res.json()
    assert "accessToken" in body
    assert body["user"]["role"] == "CANDIDAT"

    # Login admin
    res_admin = client.post("/auth/login", json={"email": "admin@test.tn", "password": "Test12345!"})
    assert res_admin.status_code == 200
    assert res_admin.json()["user"]["role"] == "ADMINISTRATEUR"

def test_auth_register_and_flow():
    import uuid
    random_email = f"candidat.{uuid.uuid4().hex[:6]}@test.tn"
    # Inscription
    res = client.post("/auth/register", json={"email": random_email, "password": "Password123!"})
    assert res.status_code == 201
    assert res.json()["email"] == random_email
    
    # Connexion avec ce compte
    login_res = client.post("/auth/login", json={"email": random_email, "password": "Password123!"})
    assert login_res.status_code == 200
    token = login_res.json()["accessToken"]
    headers = {"Authorization": f"Bearer {token}"}
    
    # Création d'une candidature
    app_res = client.post("/applications", json={
        "formationId": 1,
        "nom": "Ben Ali",
        "prenom": "Sami",
        "telephone": "+216 22 111 222",
        "niveauScolaire": "Baccalauréat Scientifique"
    }, headers=headers)
    assert app_res.status_code == 201
    app_id = app_res.json()["id"]
    
    # Liste des candidatures du candidat
    list_res = client.get("/applications", headers=headers)
    assert list_res.status_code == 200
    assert any(a["id"] == app_id for a in list_res.json())
    
    # Modification de la candidature
    patch_res = client.patch(f"/applications/{app_id}", json={
        "telephone": "+216 22 333 444",
        "projetProfessionnel": "Devenir ingénieur en intelligence artificielle"
    }, headers=headers)
    assert patch_res.status_code == 200
    assert patch_res.json()["telephone"] == "+216 22 333 444"
    
    # Enregistrement du consentement officiel
    consent_res = client.post(f"/applications/{app_id}/consent", json={"accepte": True}, headers=headers)
    assert consent_res.status_code == 201
    assert consent_res.json()["accepte"] is True

    # Création d'un entretien pour cette candidature avec slots (simulation agent de coordination)
    from app.database import SessionLocal
    from app.models.models import Interview, InterviewSlot, User
    from datetime import datetime, timedelta, timezone
    
    with SessionLocal() as db:
        resp = db.query(User).filter(User.role == "RESPONSABLE_ENTRETIEN").first()
        interv = Interview(application_id=app_id, responsable_id=resp.id)
        t_base = datetime.now(timezone.utc) + timedelta(days=2)
        interv.slots.append(InterviewSlot(debut=t_base, fin=t_base + timedelta(minutes=30)))
        db.add(interv)
        db.commit()
        db.refresh(interv)
        interv_id = interv.id
        slot_id = interv.slots[0].id

    # Candidat consulte les créneaux disponibles
    slots_res = client.get(f"/interviews/{interv_id}/slots", headers=headers)
    assert slots_res.status_code == 200
    assert len(slots_res.json()["slots"]) >= 1

    # Candidat choisit le créneau
    select_res = client.post(f"/interviews/{interv_id}/slot-selection", json={"slotId": slot_id}, headers=headers)
    assert select_res.status_code == 200
    assert select_res.json()["statut"] == "CRENEAU_CHOISI"

    # Responsable entretien confirme le rendez-vous
    ent_login = client.post("/auth/login", json={"email": "entretien@test.tn", "password": "Test12345!"})
    ent_headers = {"Authorization": f"Bearer {ent_login.json()['accessToken']}"}

    confirm_res = client.post(f"/interviews/{interv_id}/confirm", headers=ent_headers)
    assert confirm_res.status_code == 200
    assert confirm_res.json()["statut"] == "CONFIRME"

    # Responsable entretien prononce la décision d'admission (FAVORABLE)
    dec_res = client.post(f"/interviews/{interv_id}/decision", json={"decision": "FAVORABLE"}, headers=ent_headers)
    assert dec_res.status_code == 200
    assert dec_res.json()["statut"] == "DECIDE"

    # Vérification que la candidature est passée à ACCEPTEE
    app_final = client.get(f"/applications/{app_id}", headers=headers)
    assert app_final.status_code == 200
    assert app_final.json()["statut"] == "ACCEPTEE"

def test_conversations_assistant():
    # Démarre une conversation
    conv_res = client.post("/conversations")
    assert conv_res.status_code == 201
    conv_id = conv_res.json()["id"]
    
    # Envoi d'un message demandant des infos sur l'informatique à l'IIT
    msg_res = client.post(f"/conversations/{conv_id}/messages", json={
        "contenu": "Quels sont les débouchés du cycle ingénieur informatique à l'IIT ?"
    })
    assert msg_res.status_code == 201
    data = msg_res.json()
    assert "reponse" in data
    assert "IIT" in data["reponse"]["contenu"] or "Ingénieur" in data["reponse"]["contenu"]
    
    # Liste des messages de la conversation
    view_res = client.get(f"/conversations/{conv_id}")
    assert view_res.status_code == 200
    assert len(view_res.json()["messages"]) >= 2

def test_admin_users_crud():
    # Login admin
    login_res = client.post("/auth/login", json={"email": "admin@test.tn", "password": "Test12345!"})
    token = login_res.json()["accessToken"]
    headers = {"Authorization": f"Bearer {token}"}
    
    # Lister les utilisateurs
    users_res = client.get("/users", headers=headers)
    assert users_res.status_code == 200
    assert len(users_res.json()) >= 5
    
    # Créer un utilisateur
    import uuid
    new_email = f"staff.{uuid.uuid4().hex[:6]}@test.tn"
    create_res = client.post("/users", json={
        "email": new_email,
        "password": "Password123!",
        "role": "RESPONSABLE_ENTRETIEN",
        "etablissement": "IIT"
    }, headers=headers)
    assert create_res.status_code == 201
    user_id = create_res.json()["id"]
    
    # Modifier l'utilisateur
    patch_res = client.patch(f"/users/{user_id}", json={
        "role": "RESPONSABLE_ACADEMIQUE"
    }, headers=headers)
    assert patch_res.status_code == 200
    assert patch_res.json()["role"] == "RESPONSABLE_ACADEMIQUE"
    
    # Supprimer l'utilisateur
    del_res = client.delete(f"/users/{user_id}", headers=headers)
    assert del_res.status_code == 204
