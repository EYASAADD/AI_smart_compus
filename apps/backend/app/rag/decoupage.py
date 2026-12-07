"""SA-45 : découpage des textes extraits (SA-44) en morceaux (chunks) pour la recherche du RAG.

Fonctions pures (pas d'accès à la base) : faciles à tester et à réutiliser.

Règles :
- on coupe aux frontières naturelles : pages des PDF (« [Page N] »), puis paragraphes / lignes, puis phrases ;
  jamais au milieu d'un mot ;
- un morceau ne mélange pas deux pages d'un PDF (les tableaux de frais et les plans d'études tiennent sur
  une page), sauf les pages presque vides, rattachées à la suivante ;
- environ TAILLE_MAX caractères par morceau (~ 300 à 400 tokens), avec RECOUVREMENT caractères repris du
  morceau précédent pour ne pas perdre une information coupée en deux ;
- chaque morceau commence par un en-tête de contexte (établissement, catégorie, titre, page) : il est
  vectorisé avec le texte, ce qui aide à retrouver « frais licence informatique IIT ».
"""
import re
from dataclasses import dataclass

TAILLE_MAX = 1500  # caractères, hors en-tête
RECOUVREMENT = 200  # caractères repris à la fin du morceau précédent
TAILLE_MIN = 300  # en dessous, une page ou un dernier morceau est fusionné avec son voisin
TEXTE_MIN = 100  # un texte plus court n'est pas indexé (pages faites de liens ou d'images)

LIBELLES_CATEGORIE = {
    "ADMISSION": "Admission",
    "FRAIS": "Frais",
    "PLAN_ETUDES": "Plan d'études",
    "REGLEMENT": "Règlement",
    "GUIDE": "Guide",
    "CALENDRIER": "Calendrier",
    "INTERNATIONAL": "International",
    "QUALITE": "Qualité",
    "AUTRE": "Autre",
    "FORMATION": "Formation",
    "PRESENTATION": "Présentation",
    "VIE_ETUDIANTE": "Vie étudiante",
}

_MARQUEUR_PAGE = re.compile(r"^\[Page (\d+)\]$")
# Une ligne qui commence ainsi continue la précédente (texte HTML découpé par les balises <b>, <a>...,
# retours à la ligne des PDF au milieu d'une phrase).
_SUITE = re.compile(r"^[a-zà-ÿœ,.;:)\]%»’']")
_FIN_DE_PHRASE = (".", "!", "?", ":", ";")
_PHRASES = re.compile(r"(?<=[.!?;])\s+")


@dataclass
class Morceau:
    contenu: str  # en-tête + texte
    pages: list[int]  # pages du PDF couvertes (vide pour une page web ou un fichier sans pages)


# --------------------------------------------------------------------------- préparation
def recoller_lignes(lignes: list[str]) -> list[str]:
    """Recolle les lignes qui continuent la précédente (« la conception », « , de »...)."""
    sortie: list[str] = []
    for ligne in lignes:
        if sortie and _SUITE.match(ligne) and not sortie[-1].endswith(_FIN_DE_PHRASE):
            sortie[-1] += ("" if ligne[0] in ",.;:)]%" else " ") + ligne
        else:
            sortie.append(ligne)
    return sortie


def couper_unite(unite: str, taille_max: int) -> list[str]:
    """Coupe une ligne trop longue aux fins de phrase, puis entre les mots en dernier recours."""
    if len(unite) <= taille_max:
        return [unite]
    morceaux: list[str] = []
    for phrase in _PHRASES.split(unite):
        while len(phrase) > taille_max:
            coupure = phrase.rfind(" ", 0, taille_max)
            coupure = coupure if coupure > 0 else taille_max
            morceaux.append(phrase[:coupure].strip())
            phrase = phrase[coupure:].strip()
        if morceaux and len(morceaux[-1]) + 1 + len(phrase) <= taille_max:
            morceaux[-1] += " " + phrase
        elif phrase:
            morceaux.append(phrase)
    return morceaux


def sections(texte: str) -> list[tuple[list[int], list[str]]]:
    """Découpe le texte en sections (une par page de PDF) : [(numéros de page, lignes), ...]."""
    resultat: list[tuple[list[int], list[str]]] = []
    pages: list[int] = []
    lignes: list[str] = []
    for ligne in texte.splitlines():
        ligne = ligne.strip()
        if not ligne:
            continue
        marqueur = _MARQUEUR_PAGE.match(ligne)
        if marqueur:
            if lignes:
                resultat.append((pages, lignes))
            pages, lignes = [int(marqueur.group(1))], []
        else:
            lignes.append(ligne)
    if lignes:
        resultat.append((pages, lignes))

    # Une page presque vide est rattachée à la suivante (ou à la précédente si c'est la dernière)
    fusion: list[tuple[list[int], list[str]]] = []
    for pages, lignes in resultat:
        if fusion and sum(map(len, fusion[-1][1])) < TAILLE_MIN:
            fusion[-1] = (fusion[-1][0] + pages, fusion[-1][1] + lignes)
        else:
            fusion.append((pages, lignes))
    if len(fusion) > 1 and sum(map(len, fusion[-1][1])) < TAILLE_MIN:
        dernier = fusion.pop()
        fusion[-1] = (fusion[-1][0] + dernier[0], fusion[-1][1] + dernier[1])
    return fusion


# --------------------------------------------------------------------------- regroupement
def grouper(unites: list[str], taille_max: int = TAILLE_MAX, recouvrement: int = RECOUVREMENT) -> list[str]:
    """Regroupe des unités (lignes, phrases) en morceaux d'au plus ~taille_max caractères, avec recouvrement."""
    unites = [u for unite in unites for u in couper_unite(unite, taille_max)]
    morceaux: list[list[str]] = []
    nouveaux: list[int] = []  # nombre d'unités propres à chaque morceau (hors recouvrement)
    courant: list[str] = []
    repris = 0
    for unite in unites:
        if len(courant) > repris and len("\n".join(courant + [unite])) > taille_max:
            morceaux.append(courant)
            nouveaux.append(len(courant) - repris)
            courant = []
            for precedente in reversed(morceaux[-1]):  # recouvrement : dernières lignes du morceau précédent
                if len("\n".join([precedente] + courant)) > recouvrement:
                    break
                courant.insert(0, precedente)
            repris = len(courant)
        courant.append(unite)
    if len(courant) > repris:
        morceaux.append(courant)
        nouveaux.append(len(courant) - repris)

    # Un dernier morceau trop court est fusionné avec le précédent s'il reste de taille raisonnable
    if len(morceaux) > 1:
        propre = morceaux[-1][-nouveaux[-1]:]
        if len("\n".join(propre)) < TAILLE_MIN and len("\n".join(morceaux[-2] + propre)) <= taille_max * 1.3:
            morceaux[-2] += propre
            morceaux.pop()
    return ["\n".join(m) for m in morceaux]


# --------------------------------------------------------------------------- point d'entrée
def entete(etablissement: str, categorie: str, titre: str | None, pages: list[int]) -> str:
    elements = [etablissement, LIBELLES_CATEGORIE.get(categorie, categorie)]
    if titre:
        elements.append(titre)
    if pages:
        elements.append(f"page {pages[0]}" if len(pages) == 1 else f"pages {pages[0]}-{pages[-1]}")
    return "[" + " · ".join(elements) + "]"


def decouper(
    texte: str | None,
    etablissement: str,
    categorie: str,
    titre: str | None,
    taille_max: int = TAILLE_MAX,
    recouvrement: int = RECOUVREMENT,
) -> list[Morceau]:
    """Découpe un texte extrait (SA-44) en morceaux prêts à vectoriser. Texte trop court : aucun morceau."""
    if not texte or len(texte.strip()) < TEXTE_MIN:
        return []
    resultat = []
    for pages, lignes in sections(texte):
        for bloc in grouper(recoller_lignes(lignes), taille_max, recouvrement):
            resultat.append(Morceau(f"{entete(etablissement, categorie, titre, pages)}\n{bloc}", pages))
    return resultat
