"""Tests SA-45 : découpage des textes, catégories, écriture des morceaux et de leurs vecteurs."""
import hashlib
import uuid

from app.database import SessionLocal
from app.models.models import EMBEDDING_DIM, Chunk, Document, PageWeb, SourceWeb
from app.rag.decoupage import TAILLE_MAX, couper_unite, decouper, grouper, recoller_lignes, sections
from app.rag.indexation import categorie_page, indexer_documents, indexer_pages, retirer_morceaux_perimes


class FauxEncodeur:
    """Vecteurs déterministes tirés du texte : pas de modèle à télécharger pendant les tests."""

    def __init__(self):
        self.appels = 0

    def passages(self, textes):
        self.appels += 1
        return [self.question(t) for t in textes]

    def question(self, texte):
        graine = hashlib.sha256(texte.encode()).digest()
        return [graine[i % 32] / 255 for i in range(EMBEDDING_DIM)]

    def nb_tokens(self, texte):
        return len(texte.split())


def paragraphe(n: int, mot: str = "mot") -> str:
    return " ".join(f"{mot}{i}" for i in range(n)) + "."


# --------------------------------------------------------------------------- découpage (fonctions pures)
def test_lignes_html_hachees_recollees():
    lignes = ["dans les domaines de", "la conception", ", de", "l’analyse", "et de", "la gestion.", "Plans d'études",
              "- Aux étudiants inscrits"]
    assert recoller_lignes(lignes) == [
        "dans les domaines de la conception, de l’analyse et de la gestion.", "Plans d'études",
        "- Aux étudiants inscrits",
    ]


def test_ligne_trop_longue_coupee_aux_phrases_puis_aux_mots():
    texte = "Première phrase courte. " + paragraphe(400)
    parties = couper_unite(texte, 500)
    assert all(len(p) <= 500 for p in parties)
    assert parties[0].startswith("Première phrase courte.")
    assert " ".join(parties).split() == texte.split()  # aucun mot perdu ni coupé


def test_pages_du_pdf_separees_et_page_presque_vide_rattachee():
    texte = f"[Page 1]\n{paragraphe(120, 'a')}\n\n[Page 2]\nCourt\n\n[Page 3]\n{paragraphe(120, 'c')}"
    resultat = sections(texte)
    assert [pages for pages, _ in resultat] == [[1], [2, 3]]


def test_morceaux_de_taille_bornee_avec_recouvrement():
    lignes = [paragraphe(25, f"l{i}x") for i in range(40)]  # ~40 lignes de ~150 caractères
    morceaux = grouper(lignes)
    assert len(morceaux) > 3
    assert all(len(m) <= TAILLE_MAX for m in morceaux)
    for precedent, suivant in zip(morceaux, morceaux[1:]):
        assert suivant.splitlines()[0] in precedent.splitlines()  # la dernière ligne est reprise
    assert {l for m in morceaux for l in m.splitlines()} == set(lignes)  # rien n'est perdu


def test_dernier_morceau_trop_court_fusionne():
    for n in range(8, 25):  # quel que soit le nombre de lignes, aucun morceau final ridicule
        morceaux = grouper([paragraphe(25, f"l{i}x") for i in range(n)] + ["Fin."])
        assert morceaux[-1].endswith("Fin.") and all(len(m) > 300 for m in morceaux)


def test_entete_de_contexte_et_texte_trop_court():
    texte = f"[Page 2]\nLicence informatique : 800 DT d'inscription + 6000 DT de scolarité.\n{paragraphe(30)}"
    (morceau,) = decouper(texte, "IIT", "FRAIS", "Frais 2026-2027")
    assert morceau.contenu.startswith("[IIT · Frais · Frais 2026-2027 · page 2]\nLicence informatique")
    assert morceau.pages == [2]
    assert decouper("Contact", "IIT", "PRESENTATION", "Contact") == []
    assert decouper(None, "IIT", "AUTRE", None) == []


def test_categorie_des_pages():
    categories = {"https://iit.tn/": "PRESENTATION", "https://iit.tn/test/*": "ADMISSION",
                  "https://iit.tn/test/bourse/": "FRAIS"}
    assert categorie_page("https://iit.tn/", categories) == "PRESENTATION"
    assert categorie_page("https://iit.tn/test/inscription/", categories) == "ADMISSION"
    assert categorie_page("https://iit.tn/test/bourse/", categories) == "FRAIS"  # l'URL exacte l'emporte
    assert categorie_page("https://iit.tn/nouvelle-page/", categories) is None  # le site n'avale pas tout


# --------------------------------------------------------------------------- indexation (base)
def test_indexation_documents_et_pages():
    encodeur = FauxEncodeur()
    with SessionLocal() as db:
        publie, archive, en_erreur = (
            Document(
                etablissement="IIT", titre=f"Test SA-45 {statut}", type_document="FRAIS", nom_fichier="t.txt",
                chemin_fichier="", type_mime="text/plain", taille_octets=1, hash_fichier=uuid.uuid4().hex,
                statut=statut, statut_indexation=indexation, contenu_texte="\n".join(paragraphe(25) for _ in range(20)),
            )
            for statut, indexation in (("PUBLIE", "EN_ATTENTE"), ("ARCHIVE", "EN_ATTENTE"), ("PUBLIE", "ERREUR"))
        )
        source = SourceWeb(etablissement="IIT", nom="Test SA-45", url_base=f"https://test-{uuid.uuid4().hex}.tn/")
        page = PageWeb(source=source, url=source.url_base + "frais/", titre="Frais", contenu_texte=paragraphe(60))
        vide = PageWeb(source=source, url=source.url_base + "contact/", titre="Contact", contenu_texte="Contact")
        db.add_all([publie, archive, en_erreur, source, page, vide])
        db.commit()
        ids = [publie.id, archive.id, en_erreur.id]
        db.add(Chunk(document_id=archive.id, etablissement="IIT", ordre=0, contenu="périmé"))
        db.add(Chunk(document_id=en_erreur.id, etablissement="IIT", ordre=0, contenu="ancien texte"))
        db.commit()
        try:
            assert retirer_morceaux_perimes(db) >= 1  # le document archivé n'est plus utilisé
            assert db.query(Chunk).filter(Chunk.document_id == archive.id).count() == 0

            bilan = indexer_documents(db, encodeur, ids=ids)
            assert bilan["en erreur"] >= 1
            morceaux = db.query(Chunk).filter(Chunk.document_id == publie.id).order_by(Chunk.ordre).all()
            assert len(morceaux) >= 2 and [m.ordre for m in morceaux] == list(range(len(morceaux)))
            assert all(m.categorie == "FRAIS" and len(m.embedding) == EMBEDDING_DIM and m.nb_tokens for m in morceaux)
            assert all(m.etablissement == "IIT" and m.page_debut is None for m in morceaux)  # SA-46
            assert morceaux[0].contenu.startswith("[IIT · Frais · Test SA-45 PUBLIE]")
            db.refresh(publie)
            db.refresh(en_erreur)
            assert publie.statut_indexation == "INDEXE"
            assert en_erreur.statut_indexation == "ERREUR"  # l'erreur d'extraction n'est pas masquée
            assert db.query(Chunk).filter(Chunk.document_id == en_erreur.id).one().contenu == "ancien texte"

            # Relancer ne retraite rien ; --forcer refait les morceaux
            appels = encodeur.appels
            indexer_documents(db, encodeur, ids=ids)
            assert encodeur.appels == appels
            indexer_documents(db, encodeur, forcer=True, ids=ids)
            assert encodeur.appels > appels

            categories = {source.url_base + "frais/": "FRAIS"}
            bilan, non_classees = indexer_pages(db, encodeur, categories=categories, source_id=source.id)
            assert non_classees == [vide.url]  # signalée, rangée en AUTRE
            (morceau,) = db.query(Chunk).filter(Chunk.page_id == page.id).all()
            assert morceau.categorie == "FRAIS" and morceau.contenu.startswith("[IIT · Frais · Frais]")
            assert db.query(Chunk).filter(Chunk.page_id == vide.id).count() == 0  # texte trop court

            # Une page supprimée perd ses morceaux
            page.statut = "SUPPRIMEE"
            db.commit()
            retirer_morceaux_perimes(db)
            assert db.query(Chunk).filter(Chunk.page_id == page.id).count() == 0
        finally:
            for objet in (publie, archive, en_erreur, source):
                db.delete(objet)
            db.commit()
