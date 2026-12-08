"""Tests SA-44 : extraction du texte des documents et des pages web."""
import io
import uuid

import pytest
from docx import Document as Docx
from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.main import app
from app.models.models import Chunk, Document, PageWeb, SourceWeb, Synchronisation
from app.rag.extraction import (
    MASQUE_BANCAIRE,
    ExtractionErreur,
    extraire_fichier,
    extraire_html,
    liens_du_site,
    masquer_coordonnees_bancaires,
)
from app.rag.textes import collecter_site, extraire_document

client = TestClient(app)


def pdf(pages: list[list[str]]) -> bytes:
    """Construit un PDF valide minimal : une liste de pages, chacune une liste de lignes."""
    objets = ["<< /Type /Catalog /Pages 2 0 R >>", None, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"]
    kids = []
    for lignes in pages:
        flux = "BT /F1 12 Tf 14 TL 50 780 Td " + " ".join(f"({l}) Tj T*" for l in lignes) + " ET"
        objets.append(f"<< /Length {len(flux)} >>\nstream\n{flux}\nendstream")
        objets.append(
            f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents {len(objets)} 0 R "
            "/Resources << /Font << /F1 3 0 R >> >> >>"
        )
        kids.append(f"{len(objets)} 0 R")
    objets[1] = f"<< /Type /Pages /Kids [{' '.join(kids)}] /Count {len(kids)} >>"
    sortie, positions = io.BytesIO(), []
    sortie.write(b"%PDF-1.4\n")
    for numero, objet in enumerate(objets, start=1):
        positions.append(sortie.tell())
        sortie.write(f"{numero} 0 obj\n{objet}\nendobj\n".encode("latin-1"))
    debut_xref = sortie.tell()
    sortie.write(f"xref\n0 {len(objets) + 1}\n0000000000 65535 f \n".encode())
    for position in positions:
        sortie.write(f"{position:010d} 00000 n \n".encode())
    sortie.write(f"trailer\n<< /Size {len(objets) + 1} /Root 1 0 R >>\nstartxref\n{debut_xref}\n%%EOF\n".encode())
    return sortie.getvalue()


# --------------------------------------------------------------------------- fonctions d'extraction
def test_pdf_texte_numerote_sans_entetes_repetes():
    entete = "Institut International de Technologie"
    contenu = pdf([[entete, "Montant 6800,000 7140,000"], [entete, "Frais d'inscription 800,000"], [entete, "PFE 24"]])
    texte, vides = extraire_fichier(contenu, "application/pdf")
    assert vides == []
    assert "[Page 1]\nMontant 6800,000 7140,000" in texte and "[Page 3]\nPFE 24" in texte
    assert entete not in texte  # présent sur toutes les pages : en-tête retiré


def test_pdf_illisible_ou_sans_texte():
    with pytest.raises(ExtractionErreur):
        extraire_fichier(b"%PDF-1.4 abime", "application/pdf")
    with pytest.raises(ExtractionErreur, match="Aucun texte"):
        extraire_fichier(pdf([[]]), "application/pdf")


def test_docx_paragraphes_et_tableaux():
    fichier = Docx()
    fichier.add_paragraph("Plan d'études")
    table = fichier.add_table(rows=1, cols=2)
    table.rows[0].cells[0].text, table.rows[0].cells[1].text = "Algèbre 1", "3 crédits"
    flux = io.BytesIO()
    fichier.save(flux)
    texte, _ = extraire_fichier(flux.getvalue(), "application/vnd.openxmlformats-officedocument.wordprocessingml.document")
    assert texte == "Plan d'études\nAlgèbre 1 | 3 crédits"


def test_coordonnees_bancaires_masquees_mais_pas_les_montants_ni_telephones():
    texte = (
        "IBAN : TN 59 25 022 000 0000066789 50 - Code SWIFT/BIC : BZITTNTTT\n"
        "N° 47 042 0000000217373 50 \" BANQUE WIFEK\"\n"
        "Montant 10 253,250 ; Téléphone (+216) 74 46 50 20"
    )
    masque = masquer_coordonnees_bancaires(texte)
    assert "0000066789" not in masque and "217373" not in masque and "BZITTNTTT" not in masque
    assert masque.count(MASQUE_BANCAIRE) == 3
    assert "10 253,250" in masque and "74 46 50 20" in masque


def test_html_sans_menu_ni_pied_de_page_et_liens_internes():
    html = """<html><head><title>Licence Big Data à Sfax | IIT</title></head><body>
      <header><nav><a href="https://iit.tn/licences/">Licences</a></nav></header>
      <h1>Licence Big Data</h1><p>Frais national 667DT/9 mois*</p><script>var x=1;</script>
      <a href="https://iit.tn/contact-3/#form">Contact</a> <a href="https://iit.tn/doc.pdf">PDF</a>
      <a href="https://autre-site.tn/">Ailleurs</a><footer>Copyright IIT</footer></body></html>"""
    titre, lignes = extraire_html(html)
    assert titre == "Licence Big Data à Sfax"
    assert lignes == ["Licence Big Data", "Frais national 667DT/9 mois*", "Contact", "PDF", "Ailleurs"]
    assert liens_du_site(html, "https://iit.tn/") == ["https://iit.tn/licences/", "https://iit.tn/contact-3/"]


# --------------------------------------------------------------------------- en base
def test_extraction_document_puis_reindexation_si_le_texte_change():
    with SessionLocal() as db:
        document = Document(
            etablissement="IIT", titre="Test extraction", type_document="AUTRE", nom_fichier="t.txt",
            chemin_fichier="", type_mime="text/plain", taille_octets=1, hash_fichier=uuid.uuid4().hex,
            statut="PUBLIE",
        )
        db.add(document)
        db.commit()
        from app import documents as stockage

        def ecrire(texte: str):
            document.chemin_fichier = stockage.stocker("IIT", texte.encode(), uuid.uuid4().hex, ".txt")

        try:
            ecrire("Calendrier : rentrée le 15/09/2026")
            assert extraire_document(db, document) == "ajouté"
            assert document.contenu_texte == "Calendrier : rentrée le 15/09/2026"
            assert extraire_document(db, document) == "inchangé"

            db.add(Chunk(document_id=document.id, etablissement="IIT", ordre=0, contenu="ancien"))
            document.statut_indexation = "INDEXE"
            db.commit()
            ecrire("Calendrier : rentrée le 16/09/2026")
            assert extraire_document(db, document) == "modifié"
            assert document.statut_indexation == "EN_ATTENTE"
            assert db.query(Chunk).filter(Chunk.document_id == document.id).count() == 0

            document.chemin_fichier = "IIT/xx/introuvable.txt"
            assert extraire_document(db, document) == "erreur"
            assert document.statut_indexation == "ERREUR" and document.message_erreur
            assert document.contenu_texte == "Calendrier : rentrée le 16/09/2026"  # texte précédent conservé
        finally:
            db.delete(document)
            db.commit()


def test_collecte_site_menu_exclusions_changements_et_pannes():
    base = f"https://test-{uuid.uuid4().hex[:6]}.tn/"
    pied = "Route de Tunis km 10, Sfax"
    site = {
        base: f'<title>Accueil | IIT</title><a href="{base}a/">A</a><a href="{base}b/">B</a>'
              f'<a href="{base}c/">C</a><a href="{base}exclue/">X</a><p>Bienvenue</p><p>{pied}</p>',
        f"{base}a/": f"<title>Page A | IIT</title><p>Frais 6800 DT</p><p>{pied}</p>",
        f"{base}b/": f"<title>Page B | IIT</title><p>RIB 25 050 000 0000066789 22</p><p>{pied}</p>",
        f"{base}c/": f"<title>Page C | IIT</title><p>Calendrier</p><p>{pied}</p>",
    }
    pannes: set[str] = set()

    def telecharger(url: str) -> str:
        if url in pannes or url not in site:
            raise OSError("HTTP 503")
        return site[url]

    with SessionLocal() as db:
        try:
            journal = collecter_site(db, "IIT", "Test", base, {f"{base}exclue/"}, telecharger, pause=0)
            assert (journal.statut, journal.pages_ajoutees) == ("REUSSIE", 4)
            page_b = db.query(PageWeb).filter(PageWeb.url == f"{base}b/").one()
            assert pied not in page_b.contenu_texte  # ligne commune à toutes les pages
            assert "0000066789" not in page_b.contenu_texte and MASQUE_BANCAIRE in page_b.contenu_texte
            assert db.query(PageWeb).filter(PageWeb.url == f"{base}exclue/").count() == 0

            # Page A modifiée, page B en panne : B garde son texte
            site[f"{base}a/"] = f"<title>Page A | IIT</title><p>Frais 7000 DT</p><p>{pied}</p>"
            pannes.add(f"{base}b/")
            journal = collecter_site(db, "IIT", "Test", base, set(), telecharger, pause=0)
            assert (journal.pages_modifiees, journal.pages_inchangees) == (1, 2)
            assert "Pages inaccessibles" in journal.message_erreur
            db.refresh(page_b)
            assert page_b.statut == "ERREUR" and MASQUE_BANCAIRE in page_b.contenu_texte

            # Accueil inaccessible : synchronisation échouée, rien n'est touché
            pannes.add(base)
            journal = collecter_site(db, "IIT", "Test", base, set(), telecharger, pause=0)
            assert journal.statut == "ECHOUEE"
        finally:
            source = db.query(SourceWeb).filter(SourceWeb.url_base == base).one()
            db.query(Synchronisation).filter(Synchronisation.source_id == source.id).delete()
            db.delete(source)
            db.commit()
