"""SA-44 : extraction du texte des documents officiels (PDF, DOCX, TXT, MD) et des pages web.

Fonctions pures (pas d'accès à la base) : faciles à tester et à réutiliser.

Règles appliquées à tout texte extrait :
- espaces normalisés, lignes vides et doublons consécutifs supprimés ;
- en-têtes et pieds de page répétés sur la plupart des pages supprimés ;
- coordonnées bancaires masquées : l'assistant ne doit jamais les communiquer (décision d'équipe).
"""
import io
import re
from collections import Counter

MASQUE_BANCAIRE = "[coordonnées bancaires retirées : s'adresser au service financier]"

# Un numéro de compte ou un IBAN (« TN » facultatif) : au moins 18 chiffres, éventuellement séparés par
# des espaces. Les montants (« 6800,000 ») et les téléphones (8 à 12 chiffres) ne sont pas concernés.
_COMPTE = re.compile(r"(?:\bTN[  ]?)?(?<![\d,.])\d(?:[  ]?\d){17,}(?![\d,.])")
_SWIFT = re.compile(r"(?:Code[  ]+)?SWIFT(?:/BIC)?[  ]*:?[  ]*[A-Z]{6}[A-Z0-9]{2,5}\b", re.IGNORECASE)


class ExtractionErreur(Exception):
    """Le fichier n'a pas pu être lu (format invalide, fichier protégé, aucun texte...)."""


# --------------------------------------------------------------------------- nettoyage
def masquer_coordonnees_bancaires(texte: str) -> str:
    return _COMPTE.sub(MASQUE_BANCAIRE, _SWIFT.sub(MASQUE_BANCAIRE, texte))


def nettoyer_lignes(texte: str) -> list[str]:
    lignes = []
    for brute in texte.replace(" ", " ").splitlines():
        ligne = re.sub(r"[ \t]+", " ", brute).strip()
        if ligne and (not lignes or lignes[-1] != ligne):
            lignes.append(ligne)
    return lignes


def lignes_repetees(pages: list[list[str]], seuil: float = 0.6) -> set[str]:
    """Lignes présentes sur au moins `seuil` des pages (en-têtes, pieds de page, numéros de page)."""
    if len(pages) < 3:
        return set()
    compte = Counter(ligne for page in pages for ligne in set(page))
    return {ligne for ligne, n in compte.items() if n / len(pages) >= seuil}


def assembler(pages: list[list[str]], numeroter: bool) -> str:
    """Retire les lignes répétées et les numéros de page seuls, puis assemble le texte."""
    repetees = lignes_repetees(pages)
    blocs = []
    for numero, page in enumerate(pages, start=1):
        lignes = [l for l in page if l not in repetees and not re.fullmatch(r"\d{1,3}", l)]
        if not lignes:
            continue
        entete = [f"[Page {numero}]"] if numeroter else []
        blocs.append("\n".join(entete + lignes))
    return masquer_coordonnees_bancaires("\n\n".join(blocs)).strip()


# --------------------------------------------------------------------------- fichiers
def extraire_pdf(contenu: bytes) -> tuple[str, list[int]]:
    """Renvoie (texte, pages sans texte). Les pages sans texte sont probablement des images (OCR à prévoir)."""
    import pdfplumber  # import local : bibliothèque lourde, inutile au démarrage de l'API

    try:
        with pdfplumber.open(io.BytesIO(contenu)) as pdf:
            pages = [nettoyer_lignes(page.extract_text() or "") for page in pdf.pages]
    except Exception as erreur:  # pdfminer lève des exceptions variées sur les fichiers abîmés
        raise ExtractionErreur(f"PDF illisible : {erreur.__class__.__name__}") from erreur
    vides = [i for i, page in enumerate(pages, start=1) if not page]
    return assembler(pages, numeroter=True), vides


def extraire_docx(contenu: bytes) -> str:
    from docx import Document as Docx

    try:
        fichier = Docx(io.BytesIO(contenu))
    except Exception as erreur:
        raise ExtractionErreur(f"Document Word illisible : {erreur.__class__.__name__}") from erreur
    lignes = [p.text for p in fichier.paragraphs]
    for table in fichier.tables:  # les tableaux : une ligne par rangée, cellules séparées par « | »
        for rangee in table.rows:
            cellules = []
            for cellule in rangee.cells:
                texte = cellule.text.strip()
                if texte and (not cellules or cellules[-1] != texte):  # cellules fusionnées répétées
                    cellules.append(texte)
            lignes.append(" | ".join(cellules))
    return assembler([nettoyer_lignes("\n".join(lignes))], numeroter=False)


def extraire_fichier(contenu: bytes, type_mime: str) -> tuple[str, list[int]]:
    """Point d'entrée pour un document : renvoie (texte, pages sans texte)."""
    if type_mime == "application/pdf":
        texte, vides = extraire_pdf(contenu)
    elif type_mime.endswith("wordprocessingml.document"):
        texte, vides = extraire_docx(contenu), []
    elif type_mime in ("text/plain", "text/markdown"):
        texte, vides = assembler([nettoyer_lignes(contenu.decode("utf-8"))], numeroter=False), []
    else:
        raise ExtractionErreur(f"Type de fichier non pris en charge : {type_mime}")
    if not texte:
        raise ExtractionErreur("Aucun texte trouvé (document scanné ? une reconnaissance de texte serait nécessaire).")
    return texte, vides


# --------------------------------------------------------------------------- pages web
BALISES_IGNOREES = ("script", "style", "noscript", "svg", "iframe", "form", "header", "footer", "nav")


def extraire_html(html: str) -> tuple[str | None, list[str]]:
    """Renvoie (titre, lignes du contenu). Le menu, l'en-tête et le pied de page sont retirés."""
    from bs4 import BeautifulSoup

    soupe = BeautifulSoup(html, "html.parser")
    titre = soupe.title.get_text(" ", strip=True) if soupe.title else None
    if titre:
        titre = re.sub(r"\s*[|–-]\s*IIT( Tunisie)?\s*$", "", titre).strip() or titre
    for balise in soupe(BALISES_IGNOREES):
        balise.decompose()
    corps = soupe.body or soupe
    return titre, nettoyer_lignes(corps.get_text("\n"))


def liens_du_site(html: str, url_base: str) -> list[str]:
    """Liens internes d'une page (sans ancre ni paramètres), dans l'ordre d'apparition."""
    from bs4 import BeautifulSoup

    vus: list[str] = []
    for a in BeautifulSoup(html, "html.parser").find_all("a", href=True):
        url = a["href"].split("#")[0].split("?")[0].strip()
        if url.startswith(url_base) and not re.search(r"\.(pdf|docx?|jpe?g|png|webp|zip)$", url, re.I):
            if not url.endswith("/"):
                url += "/"
            if url not in vus:
                vus.append(url)
    return vus
