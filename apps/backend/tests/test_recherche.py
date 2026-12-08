"""Tests SA-46 : la base vectorielle ne renvoie que des passages publiés et autorisés.

Des documents et pages de test sont créés sur le MÊME sujet (même vecteur que la question) : seuls les
autorisés doivent sortir. Les morceaux interdits sont insérés directement en base, pour simuler le pire
cas (un morceau qui aurait échappé au nettoyage de l'indexation).
"""
import uuid

import pytest

from app.database import SessionLocal
from app.models.models import EMBEDDING_DIM, Chunk, Document, PageWeb, SourceWeb
from app.rag.indexation import indexer_documents
from app.rag.recherche import rechercher_passages

MARQUEUR = "SUJET-TEST-SA46"


def vecteur(axe: int) -> list[float]:
    v = [0.0] * EMBEDDING_DIM
    v[axe] = 1.0
    return v


class EncodeurDirige:
    """Tout texte qui contient MARQUEUR (et toute question) pointe dans la même direction : similarité 1."""

    def passages(self, textes):
        return [vecteur(0) if MARQUEUR in t else vecteur(1) for t in textes]

    def question(self, texte):
        return vecteur(0)

    def nb_tokens(self, texte):
        return len(texte.split())


def document(etablissement: str, statut: str, type_document: str = "FRAIS", texte: str | None = None) -> Document:
    return Document(
        etablissement=etablissement, titre=f"Test SA-46 {etablissement} {statut}", type_document=type_document,
        nom_fichier="t.txt", chemin_fichier="", type_mime="text/plain", taille_octets=1,
        hash_fichier=uuid.uuid4().hex, statut=statut, contenu_texte=texte,
        url_source=f"https://test.tn/{uuid.uuid4().hex}.pdf",
    )


def morceau(etablissement: str, categorie: str = "FRAIS", **origine) -> Chunk:
    return Chunk(**origine, etablissement=etablissement, categorie=categorie, ordre=0,
                 contenu=f"[{etablissement}] {MARQUEUR} frais de scolarité", embedding=vecteur(0))


@pytest.fixture()
def jeu_de_test():
    """Un mélange de passages autorisés et interdits, tous sur le même sujet que la question."""
    db = SessionLocal()
    phrase = f"Frais de scolarité de la licence {MARQUEUR} : 6000 DT par an, payables en tranches."
    objets = {
        "iit_publie": document("IIT", "PUBLIE", texte="[Page 3]\n" + "\n".join([phrase] * 3)),
        "iit_brouillon": document("IIT", "BROUILLON"),
        "iit_archive": document("IIT", "ARCHIVE"),
        "isb_publie": document("ISB", "PUBLIE"),
        "iit_admission": document("IIT", "PUBLIE", type_document="ADMISSION"),
        "site_iit": SourceWeb(etablissement="IIT", nom="Test SA-46", url_base=f"https://iit-{uuid.uuid4().hex}.tn/"),
        "site_isb": SourceWeb(etablissement="ISB", nom="Test SA-46", url_base=f"https://isb-{uuid.uuid4().hex}.tn/"),
    }
    objets["page_active"] = PageWeb(source=objets["site_iit"], url=objets["site_iit"].url_base + "frais/", titre="Frais")
    objets["page_supprimee"] = PageWeb(
        source=objets["site_iit"], url=objets["site_iit"].url_base + "ancienne/", titre="Ancienne", statut="SUPPRIMEE"
    )
    objets["page_exclue"] = PageWeb(source=objets["site_iit"], url=objets["site_iit"].url_base + "mastere/", titre="Exclue")
    objets["page_isb"] = PageWeb(source=objets["site_isb"], url=objets["site_isb"].url_base + "frais/", titre="Frais ISB")
    db.add_all(objets.values())
    db.commit()

    # Le document autorisé passe par la vraie indexation (SA-45) ; les autres morceaux sont forcés en base
    indexer_documents(db, EncodeurDirige(), ids=[objets["iit_publie"].id])
    chunks = {
        "iit_brouillon": morceau("IIT", document_id=objets["iit_brouillon"].id),
        "iit_archive": morceau("IIT", document_id=objets["iit_archive"].id),
        "isb_publie": morceau("ISB", document_id=objets["isb_publie"].id),
        "isb_marque_iit": morceau("IIT", document_id=objets["isb_publie"].id),  # incohérent : document ISB
        "iit_admission": morceau("IIT", "ADMISSION", document_id=objets["iit_admission"].id),
        "page_active": morceau("IIT", page_id=objets["page_active"].id),
        "page_supprimee": morceau("IIT", page_id=objets["page_supprimee"].id),
        "page_exclue": morceau("IIT", page_id=objets["page_exclue"].id),
        "page_isb": morceau("ISB", page_id=objets["page_isb"].id),
    }
    chunks["isb_marque_iit"].ordre = 1
    db.add_all(chunks.values())
    db.commit()
    try:
        yield db, objets
    finally:
        for cle in ("iit_publie", "iit_brouillon", "iit_archive", "isb_publie", "iit_admission", "site_iit", "site_isb"):
            db.delete(objets[cle])
        db.commit()
        db.close()


def chercher(db, objets, etablissement="IIT", **options):
    exclues = {objets["page_exclue"].url}
    passages = rechercher_passages("frais ?", etablissement, k=15, db=db, encodeur=EncodeurDirige(),
                                   exclues=exclues, **options)
    ids_test = {o.id for o in objets.values() if isinstance(o, Document)}
    pages_test = {o.id for o in objets.values() if isinstance(o, PageWeb)}
    # On ne garde que nos passages (la base de développement contient aussi le vrai corpus)
    return passages, {
        cle for cle, o in objets.items()
        for p in passages
        if (isinstance(o, Document) and p.document_id == o.id and o.id in ids_test)
        or (isinstance(o, PageWeb) and p.page_id == o.id and o.id in pages_test)
    }


def test_seuls_les_passages_publies_et_autorises_sont_renvoyes(jeu_de_test):
    db, objets = jeu_de_test
    passages, trouves = chercher(db, objets)
    assert trouves == {"iit_publie", "iit_admission", "page_active"}
    # Nos passages (similarité 1) passent devant le vrai corpus, et l'ordre est décroissant
    assert passages[0].similarite == pytest.approx(1.0)
    assert [p.similarite for p in passages] == sorted((p.similarite for p in passages), reverse=True)


def test_cloisonnement_iit_isb(jeu_de_test):
    db, objets = jeu_de_test
    _, trouves = chercher(db, objets, etablissement="ISB")
    assert trouves == {"isb_publie", "page_isb"}  # rien de l'IIT
    passages, _ = chercher(db, objets, etablissement="ISB")
    assert all(p.etablissement == "ISB" for p in passages)


def test_filtre_par_categorie(jeu_de_test):
    db, objets = jeu_de_test
    _, trouves = chercher(db, objets, categorie="ADMISSION")
    assert trouves == {"iit_admission"}


def test_informations_pour_citer_la_source(jeu_de_test):
    db, objets = jeu_de_test
    passages, _ = chercher(db, objets)
    (passage,) = [p for p in passages if p.document_id == objets["iit_publie"].id]
    assert passage.titre == "Test SA-46 IIT PUBLIE" and passage.source == objets["iit_publie"].url_source
    assert passage.page_debut == passage.page_fin == 3 and passage.categorie == "FRAIS"
    assert passage.texte.startswith("[IIT · Frais · Test SA-46 IIT PUBLIE · page 3]")
    (page,) = [p for p in passages if p.page_id == objets["page_active"].id]
    assert page.source == objets["page_active"].url and page.page_debut is None


def test_question_vide_et_etablissement_inconnu():
    assert rechercher_passages("   ", "IIT", encodeur=EncodeurDirige()) == []
    with pytest.raises(ValueError):
        rechercher_passages("frais ?", "ESB", encodeur=EncodeurDirige())
