from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

TypeDocument = Literal[
    "ADMISSION", "FRAIS", "PLAN_ETUDES", "REGLEMENT", "GUIDE", "CALENDRIER", "INTERNATIONAL", "QUALITE", "AUTRE"
]
Etablissement = Literal["IIT", "ISB"]


class DocumentOut(BaseModel):
    """Informations d'un document. Le chemin sur disque et le texte extrait ne sont pas exposés."""
    model_config = ConfigDict(from_attributes=True)
    id: int
    etablissement: str
    titre: str
    typeDocument: str = Field(validation_alias="type_document")
    description: str | None = None
    formationId: int | None = Field(default=None, validation_alias="formation_id")
    urlSource: str | None = Field(default=None, validation_alias="url_source")
    pageOrigine: str | None = Field(default=None, validation_alias="page_origine")
    nomFichier: str = Field(validation_alias="nom_fichier")
    typeMime: str = Field(validation_alias="type_mime")
    tailleOctets: int = Field(validation_alias="taille_octets")
    hashFichier: str = Field(validation_alias="hash_fichier")
    version: int
    statut: str
    statutIndexation: str = Field(validation_alias="statut_indexation")
    messageErreur: str | None = Field(default=None, validation_alias="message_erreur")
    deposePar: str | None = Field(default=None, validation_alias="depose_par")
    dateCreation: datetime = Field(validation_alias="date_creation")
    dateMiseAJour: datetime = Field(validation_alias="date_mise_a_jour")
    datePublication: datetime | None = Field(default=None, validation_alias="date_publication")


class DocumentUpdate(BaseModel):
    """Modification des informations (le fichier se remplace par PUT /documents/{id}/fichier)."""
    titre: str | None = Field(default=None, min_length=1)
    typeDocument: TypeDocument | None = None
    description: str | None = None
    formationId: int | None = None
    urlSource: str | None = None
    pageOrigine: str | None = None
