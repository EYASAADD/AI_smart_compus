"""Tests SA-41 (API de gestion des documents) et SA-42 (fichiers et informations enregistrés)."""
import uuid

from fastapi.testclient import TestClient

from app import documents as service
from app.database import SessionLocal
from app.main import app
from app.models.models import Chunk, Document

client = TestClient(app)


def entete(email: str) -> dict:
    token = client.post("/auth/login", json={"email": email, "password": "Test12345!"}).json()["accessToken"]
    return {"Authorization": f"Bearer {token}"}


def pdf_unique() -> bytes:
    """Un petit PDF dont le contenu est unique à chaque appel (empreinte différente)."""
    return b"%PDF-1.4\n% test " + uuid.uuid4().hex.encode() + b"\n%%EOF\n"


def deposer(headers: dict, contenu: bytes | None = None, nom: str = "test.pdf", **champs):
    donnees = {"titre": "Document de test", "etablissement": "IIT", "type_document": "ADMISSION"} | champs
    fichier = {"fichier": (nom, contenu if contenu is not None else pdf_unique(), "application/pdf")}
    return client.post("/documents", data=donnees, files=fichier, headers=headers)


def nettoyer(headers: dict, document_id: int):
    client.post(f"/documents/{document_id}/archiver", headers=headers)
    client.delete(f"/documents/{document_id}", headers=headers)


def test_depot_enregistre_fichier_et_informations():
    admin = entete("admin@test.tn")
    contenu = pdf_unique()
    res = deposer(admin, contenu, nom="Criteres.pdf", description="essai")
    assert res.status_code == 201, res.text
    doc = res.json()
    assert doc["statut"] == "BROUILLON" and doc["statutIndexation"] == "EN_ATTENTE"
    assert doc["version"] == 1 and doc["nomFichier"] == "Criteres.pdf" and doc["typeMime"] == "application/pdf"
    assert doc["tailleOctets"] == len(contenu) and doc["hashFichier"] == service.empreinte(contenu)
    assert doc["deposePar"] is not None
    assert "chemin_fichier" not in doc and "cheminFichier" not in doc  # le chemin disque n'est pas exposé

    # Le fichier est bien sur disque, à un chemin qui ne dépend pas du nom envoyé
    with SessionLocal() as db:
        chemin = service.chemin_absolu(db.get(Document, doc["id"]).chemin_fichier)
    assert chemin.read_bytes() == contenu and "Criteres" not in str(chemin)

    # Téléchargement : même contenu, nom d'origine
    fichier = client.get(f"/documents/{doc['id']}/fichier", headers=admin)
    assert fichier.status_code == 200 and fichier.content == contenu
    assert "Criteres.pdf" in fichier.headers["content-disposition"]

    nettoyer(admin, doc["id"])
    assert not chemin.exists()


def test_doublon_format_et_taille_refuses():
    admin = entete("admin@test.tn")
    contenu = pdf_unique()
    doc = deposer(admin, contenu).json()
    doublon = deposer(admin, contenu, titre="Autre titre")
    assert doublon.status_code == 409 and doublon.json()["erreur"]["code"] == "DOCUMENT_EXISTANT"

    assert deposer(admin, b"MZ executable", nom="virus.exe").json()["erreur"]["code"] == "FORMAT_NON_SUPPORTE"
    faux_pdf = deposer(admin, b"pas un pdf", nom="faux.pdf")
    assert faux_pdf.status_code == 422 and faux_pdf.json()["erreur"]["code"] == "FICHIER_INVALIDE"
    assert deposer(admin, b"", nom="vide.pdf").json()["erreur"]["code"] == "FICHIER_VIDE"
    assert deposer(admin, type_document="INCONNU").status_code == 422
    assert deposer(admin, etablissement="ESPRIT").status_code == 422
    nettoyer(admin, doc["id"])


def test_formation_doit_appartenir_a_l_etablissement():
    admin = entete("admin@test.tn")
    formations_isb = client.get("/formations", params={"etablissement": "ISB"}).json()
    if formations_isb:
        res = deposer(admin, formation_id=str(formations_isb[0]["id"]), etablissement="IIT")
        assert res.json()["erreur"]["code"] == "FORMATION_AUTRE_ETABLISSEMENT"
    assert deposer(admin, formation_id="999999").json()["erreur"]["code"] == "FORMATION_INTROUVABLE"


def test_cycle_de_vie_et_remplacement_du_fichier():
    resp = entete("responsable.iit@test.tn")
    doc = deposer(resp).json()

    # Modification des informations
    res = client.patch(f"/documents/{doc['id']}", json={"titre": "Frais 2027", "typeDocument": "FRAIS"}, headers=resp)
    assert res.status_code == 200 and res.json()["titre"] == "Frais 2027" and res.json()["typeDocument"] == "FRAIS"

    # Publication, puis suppression refusée tant qu'il est publié
    publie = client.post(f"/documents/{doc['id']}/publier", headers=resp).json()
    assert publie["statut"] == "PUBLIE" and publie["datePublication"] is not None
    assert client.delete(f"/documents/{doc['id']}", headers=resp).status_code == 409
    publies = client.get("/documents", params={"statut": "publie"}, headers=resp).json()
    assert any(d["id"] == doc["id"] for d in publies)

    # Simule une indexation déjà faite, puis remplace le fichier : nouvelle version, indexation à refaire
    with SessionLocal() as db:
        db.add(Chunk(document_id=doc["id"], etablissement="IIT", ordre=0, contenu="ancien texte"))
        db.get(Document, doc["id"]).statut_indexation = "INDEXE"
        db.commit()
    nouveau = pdf_unique()
    res = client.put(
        f"/documents/{doc['id']}/fichier", files={"fichier": ("frais-v2.pdf", nouveau, "application/pdf")}, headers=resp
    )
    v2 = res.json()
    assert res.status_code == 200 and v2["version"] == 2 and v2["nomFichier"] == "frais-v2.pdf"
    assert v2["hashFichier"] == service.empreinte(nouveau) and v2["statutIndexation"] == "EN_ATTENTE"
    assert v2["titre"] == "Frais 2027"  # les informations sont conservées
    with SessionLocal() as db:
        assert db.query(Chunk).filter(Chunk.document_id == doc["id"]).count() == 0
    assert client.get(f"/documents/{doc['id']}/fichier", headers=resp).content == nouveau

    # Archivage puis suppression
    assert client.post(f"/documents/{doc['id']}/archiver", headers=resp).json()["statut"] == "ARCHIVE"
    assert client.delete(f"/documents/{doc['id']}", headers=resp).status_code == 204
    assert client.get(f"/documents/{doc['id']}", headers=resp).status_code == 404


def test_acces_reserve_au_personnel():
    admin = entete("admin@test.tn")
    doc = deposer(admin).json()
    candidat = entete("candidat@test.tn")
    direction = entete("direction@test.tn")

    assert client.get("/documents").status_code == 401
    assert client.get("/documents", headers=candidat).status_code == 403
    assert deposer(candidat).status_code == 403
    assert client.get(f"/documents/{doc['id']}/fichier", headers=candidat).status_code == 403
    # La direction consulte mais ne modifie pas
    assert client.get(f"/documents/{doc['id']}", headers=direction).status_code == 200
    assert client.post(f"/documents/{doc['id']}/publier", headers=direction).status_code == 403
    nettoyer(admin, doc["id"])
