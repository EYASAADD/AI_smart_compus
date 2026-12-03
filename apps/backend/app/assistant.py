"""Assistant d'orientation SmartCampus AI (IIT & ISB).

Pour l'instant : réponses par mots-clés. Plus tard (SA-30, SA-51), c'est ICI qu'on branchera
le RAG et le LLM, sans changer les routes : il suffit de remplacer generer_reponse().

SA-26 (mémoire temporaire) : generer_reponse() reçoit les derniers messages de la conversation
(fenêtre limitée à MEMOIRE_MESSAGES), sous la forme [{"auteur": "CANDIDAT" | "ASSISTANT", "contenu": "..."}].
Ici, cette mémoire sert à garder le sujet de la conversation : « Et combien de temps ça dure ? »
après une question sur l'IIT reste une question sur l'IIT. Le futur LLM recevra ce même historique.
"""

MOTS_CLES = {
    "IIT": ["informatique", "code", "dev", "ingenieur", "ingénieur", "iit", "technopole"],
    "ISB": ["gestion", "management", "isb", "finance", "business", "mharza", "marketing"],
    "ADMISSION": ["admission", "dossier", "etape", "étape", "inscription", "entretien", "frais", "tarif"],
}

REPONSES = {
    "IIT": (
        "À l'Institut International de Technologie (IIT), nous proposons plusieurs cursus d'excellence en technologies :\n\n"
        "• **Cycle Ingénieur en Informatique** (Bac+5 en 3 ans) : spécialisations en Génie Logiciel, Cloud, IA et Cybersécurité.\n"
        "• **Cycle Préparatoire Intégré** (2 ans) : formation scientifique préparatoire aux filières d'ingénierie.\n"
        "• **Licence en Informatique** (Bac+3) : bases solides en programmation et systèmes d'information.\n\n"
        "Les cours se déroulent sur le campus IIT Technopole de Sfax avec des équipements de pointe. Souhaitez-vous postuler à l'une de ces filières ?"
    ),
    "ISB": (
        "À l'International School of Business (ISB), nous formons les futurs leaders du management et de la finance :\n\n"
        "• **Licence en Gestion** (Bac+3) : fondamentaux du management, finance, marketing et comptabilité.\n"
        "• **Master Spécialisé** : audit, finance d'entreprise et business analytics.\n\n"
        "Le campus ISB est situé avenue Mharza à Sfax, avec une forte ouverture internationale et des partenariats nord-américains."
    ),
    "ADMISSION": (
        "Le processus d'admission SmartCampus se déroule en 4 étapes simples :\n\n"
        "1. **Création du dossier** : saisie de votre profil et choix de la formation souhaitée.\n"
        "2. **Dépôt des pièces** : carte d'identité, relevés de notes et diplômes obtenus.\n"
        "3. **Entretien pédagogique** : choix de créneau en ligne (présentiel ou visio) avec la commission.\n"
        "4. **Décision & Inscription** : réponse rapide sous 5 jours ouvrés.\n\n"
        "Vous pouvez dès à présent démarrer votre candidature dans l'espace candidat !"
    ),
}

ACCUEIL = (
    "Bonjour ! Je suis votre conseiller virtuel d'orientation SmartCampus AI pour l'IIT et l'ISB.\n\n"
    "Vous vous interrogez sur nos formations d'ingénieurs à l'IIT, les filières de gestion à l'ISB, ou les modalités d'admission ? "
    "Dites-moi votre filière actuelle ou votre projet professionnel, et je vous guiderai vers le meilleur parcours !"
)

RAPPEL_SUJET = {
    "IIT": "Je reste sur l'IIT, dont nous parlions.",
    "ISB": "Je reste sur l'ISB, dont nous parlions.",
    "ADMISSION": "Je reste sur l'admission, dont nous parlions.",
}


def detecter_sujet(texte: str) -> str | None:
    texte = texte.lower()
    for sujet, mots in MOTS_CLES.items():
        if any(mot in texte for mot in mots):
            return sujet
    return None


def sujet_en_memoire(historique: list[dict]) -> str | None:
    """Dernier sujet abordé par le candidat dans les messages récents."""
    for message in reversed(historique):
        if message["auteur"] == "CANDIDAT":
            sujet = detecter_sujet(message["contenu"])
            if sujet is not None:
                return sujet
    return None


def generer_reponse(historique: list[dict], message: str) -> str:
    sujet = detecter_sujet(message)
    if sujet is not None:
        return REPONSES[sujet]

    # Le message ne contient pas de sujet : on reprend celui de la conversation (mémoire).
    sujet = sujet_en_memoire(historique)
    if sujet is not None:
        return f"{RAPPEL_SUJET[sujet]}\n\n{REPONSES[sujet]}"
    return ACCUEIL
