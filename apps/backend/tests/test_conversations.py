"""Tests SA-25 (sessions visiteurs), SA-26 (mémoire temporaire), SA-29 (rattachement à un compte)."""
import uuid
from datetime import timedelta

from fastapi.testclient import TestClient

from app.config import settings
from app.database import SessionLocal
from app.main import app
from app.models.models import Conversation, now

client = TestClient(app)


def nouveau_candidat() -> dict:
    """Crée un compte candidat et renvoie l'en-tête d'authentification."""
    email = f"visiteur.{uuid.uuid4().hex[:8]}@test.tn"
    assert client.post("/auth/register", json={"email": email, "password": "Password123!"}).status_code == 201
    token = client.post("/auth/login", json={"email": email, "password": "Password123!"}).json()["accessToken"]
    return {"Authorization": f"Bearer {token}"}


def conversation_visiteur() -> str:
    res = client.post("/conversations")
    assert res.status_code == 201
    corps = res.json()
    assert corps["temporaire"] is True
    assert corps["expireLe"] is not None
    assert corps["messagesRestants"] == settings.VISITEUR_MAX_MESSAGES
    return corps["id"]


def envoyer(conversation_id: str, texte: str, headers: dict | None = None):
    return client.post(f"/conversations/{conversation_id}/messages", json={"contenu": texte}, headers=headers or {})


def vieillir(conversation_id: str, heures: int):
    """Simule une inactivité : recule la dernière activité de la conversation."""
    with SessionLocal() as db:
        conversation = db.get(Conversation, conversation_id)
        conversation.derniere_activite = (now() - timedelta(hours=heures)).replace(tzinfo=None)
        db.commit()


# --------------------------------------------------------------------------- SA-29
def test_visiteur_rattache_sa_conversation_a_son_compte():
    conv_id = conversation_visiteur()
    assert envoyer(conv_id, "Je m'intéresse à l'informatique").status_code == 201

    # Le visiteur crée un compte puis rattache sa conversation
    headers = nouveau_candidat()
    res = client.post(f"/conversations/{conv_id}/rattacher", headers=headers)
    assert res.status_code == 200
    corps = res.json()
    assert corps["temporaire"] is False
    assert corps["expireLe"] is None and corps["messagesRestants"] is None
    assert len(corps["messages"]) == 2  # l'historique est conservé

    # Elle apparaît dans « mes conversations » et il peut continuer à écrire
    assert any(c["id"] == conv_id for c in client.get("/conversations", headers=headers).json())
    assert envoyer(conv_id, "Et les frais ?", headers).status_code == 201

    # Rattacher une deuxième fois ne change rien (idempotent)
    assert client.post(f"/conversations/{conv_id}/rattacher", headers=headers).status_code == 200

    # Elle n'est plus lisible sans compte, ni rattachable par un autre candidat
    assert client.get(f"/conversations/{conv_id}").status_code == 401
    assert client.post(f"/conversations/{conv_id}/rattacher", headers=nouveau_candidat()).status_code == 403


def test_rattacher_demande_un_compte_candidat():
    conv_id = conversation_visiteur()
    assert client.post(f"/conversations/{conv_id}/rattacher").status_code == 401
    admin = client.post("/auth/login", json={"email": "admin@test.tn", "password": "Test12345!"}).json()["accessToken"]
    res = client.post(f"/conversations/{conv_id}/rattacher", headers={"Authorization": f"Bearer {admin}"})
    assert res.status_code == 403
    assert client.post("/conversations/conversation-inexistante/rattacher", headers=nouveau_candidat()).status_code == 404


# --------------------------------------------------------------------------- SA-25
def test_limite_de_messages_pour_un_visiteur(monkeypatch):
    monkeypatch.setattr(settings, "VISITEUR_MAX_MESSAGES", 2)
    conv_id = conversation_visiteur()
    assert envoyer(conv_id, "Bonjour").status_code == 201
    assert envoyer(conv_id, "Quelles formations ?").status_code == 201

    res = envoyer(conv_id, "Encore une question")
    assert res.status_code == 429
    assert res.json()["erreur"]["code"] == "LIMITE_MESSAGES"
    assert client.get(f"/conversations/{conv_id}").json()["messagesRestants"] == 0

    # Une fois rattachée à un compte, la limite ne s'applique plus
    headers = nouveau_candidat()
    assert client.post(f"/conversations/{conv_id}/rattacher", headers=headers).status_code == 200
    assert envoyer(conv_id, "Encore une question", headers).status_code == 201


def test_conversation_visiteur_expiree():
    conv_id = conversation_visiteur()
    envoyer(conv_id, "Bonjour")
    vieillir(conv_id, settings.VISITEUR_EXPIRATION_HEURES + 1)

    for res in (
        client.get(f"/conversations/{conv_id}"),
        envoyer(conv_id, "Toujours là ?"),
        client.post(f"/conversations/{conv_id}/rattacher", headers=nouveau_candidat()),
    ):
        assert res.status_code == 410
        assert res.json()["erreur"]["code"] == "CONVERSATION_EXPIREE"


def test_activite_repousse_l_expiration():
    conv_id = conversation_visiteur()
    vieillir(conv_id, settings.VISITEUR_EXPIRATION_HEURES - 1)
    assert envoyer(conv_id, "Bonjour").status_code == 201  # encore valide : l'activité est remise à zéro
    vieillir(conv_id, 2)
    assert client.get(f"/conversations/{conv_id}").status_code == 200


def test_purge_des_conversations_expirees():
    from app.routers.conversations import purger_conversations_expirees

    expiree, active = conversation_visiteur(), conversation_visiteur()
    envoyer(expiree, "Bonjour")
    vieillir(expiree, settings.VISITEUR_EXPIRATION_HEURES + 1)
    with SessionLocal() as db:
        assert purger_conversations_expirees(db) >= 1
    assert client.get(f"/conversations/{expiree}").status_code == 404
    assert client.get(f"/conversations/{active}").status_code == 200


# --------------------------------------------------------------------------- SA-26
def test_memoire_garde_le_sujet_de_la_conversation():
    conv_id = conversation_visiteur()
    envoyer(conv_id, "Je m'intéresse à l'informatique")
    suite = envoyer(conv_id, "Et combien de temps ça dure ?").json()["reponse"]["contenu"]
    assert "Je reste sur l'IIT" in suite

    # Sans historique, la même question ne peut pas être rattachée à un sujet
    nouvelle = conversation_visiteur()
    sans_memoire = envoyer(nouvelle, "Et combien de temps ça dure ?").json()["reponse"]["contenu"]
    assert sans_memoire.startswith("Bonjour")


def test_memoire_limitee_aux_messages_recents(monkeypatch):
    monkeypatch.setattr(settings, "MEMOIRE_MESSAGES", 2)
    conv_id = conversation_visiteur()
    envoyer(conv_id, "Je m'intéresse à l'informatique")
    # Les 2 derniers messages contiennent encore la question sur l'informatique
    assert "Je reste sur l'IIT" in envoyer(conv_id, "Et ensuite ?").json()["reponse"]["contenu"]
    # Elle est maintenant sortie de la fenêtre de mémoire : le sujet est oublié
    assert envoyer(conv_id, "Et après ?").json()["reponse"]["contenu"].startswith("Bonjour")
