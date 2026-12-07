"""SA-45 : calcul des vecteurs (embeddings) des morceaux et des questions.

Le modèle est réglé dans app/config.py (EMBEDDING_MODELE, par défaut BAAI/bge-m3 : multilingue
français / arabe / anglais, 1024 dimensions). Il tourne en local (CPU) avec sentence-transformers :
aucune clé d'API, aucune donnée envoyée à l'extérieur. Il est téléchargé au premier usage (~2,3 Go) dans
le volume Docker « modeles_ia » et chargé une seule fois par processus.

Règles :
- le MÊME modèle sert aux morceaux et aux questions ; changer de modèle = tout réindexer
  (python indexer.py --forcer) et, si la taille change, une migration (EMBEDDING_DIM) ;
- les vecteurs sont normalisés (longueur 1) : cohérent avec l'index HNSW en distance cosinus ;
- certains modèles demandent un préfixe (multilingual-e5 : « passage: » / « query: ») : réglages
  EMBEDDING_PREFIXE_PASSAGE et EMBEDDING_PREFIXE_QUESTION. bge-m3 n'en demande pas.
"""
from functools import lru_cache
from typing import Protocol

from app.config import settings
from app.models.models import EMBEDDING_DIM


class Encodeur(Protocol):
    """Ce dont l'indexation a besoin : les tests utilisent un faux encodeur, sans modèle à télécharger."""

    def passages(self, textes: list[str]) -> list[list[float]]: ...

    def question(self, texte: str) -> list[float]: ...

    def nb_tokens(self, texte: str) -> int: ...


class EncodeurSentenceTransformers:
    def __init__(self, nom_modele: str, prefixe_passage: str = "", prefixe_question: str = "", lot: int = 16):
        from sentence_transformers import SentenceTransformer  # import local : lourd (PyTorch)

        self.nom = nom_modele
        self.modele = SentenceTransformer(nom_modele, device="cpu")
        self.prefixe_passage, self.prefixe_question, self.lot = prefixe_passage, prefixe_question, lot
        dimension = self.modele.get_embedding_dimension()
        if dimension != EMBEDDING_DIM:
            raise ValueError(
                f"Le modèle {nom_modele} produit des vecteurs de {dimension} dimensions, la base en attend "
                f"{EMBEDDING_DIM} (chunks.embedding) : choisir un autre modèle ou écrire une migration."
            )

    def _encoder(self, textes: list[str]) -> list[list[float]]:
        vecteurs = self.modele.encode(textes, batch_size=self.lot, normalize_embeddings=True, show_progress_bar=False)
        return [v.tolist() for v in vecteurs]

    def passages(self, textes: list[str]) -> list[list[float]]:
        return self._encoder([self.prefixe_passage + t for t in textes])

    def question(self, texte: str) -> list[float]:
        return self._encoder([self.prefixe_question + texte])[0]

    def nb_tokens(self, texte: str) -> int:
        return len(self.modele.tokenizer(texte, add_special_tokens=False)["input_ids"])


@lru_cache(maxsize=1)
def encodeur_par_defaut() -> EncodeurSentenceTransformers:
    return EncodeurSentenceTransformers(
        settings.EMBEDDING_MODELE,
        settings.EMBEDDING_PREFIXE_PASSAGE,
        settings.EMBEDDING_PREFIXE_QUESTION,
        settings.EMBEDDING_LOT,
    )
