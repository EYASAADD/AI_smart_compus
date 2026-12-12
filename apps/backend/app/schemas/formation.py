from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class FormationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    nom: str
    etablissement: str
    description: str | None = None
    niveau: str | None = None
    duree: str | None = None
    modalite: str | None = None
    urlSource: str | None = Field(default=None, validation_alias="url_source")
    actif: bool = True
    dateMiseAJour: datetime | None = Field(default=None, validation_alias="date_mise_a_jour")


class ConditionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    texte: str


class TarifOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    montant: float
    devise: str
    periode: str
    anneeUniversitaire: str | None = Field(default=None, validation_alias="annee_universitaire")
    anneeEtude: int | None = Field(default=None, validation_alias="annee_etude")
    public: str | None = None  # NATIONAL ou ETRANGER
    langue: str | None = None  # FR ou ANG
    profil: str | None = None  # STANDARD ou DIPLOME_NAU
    fraisInscription: float | None = Field(default=None, validation_alias="frais_inscription")
    fraisScolarite: float | None = Field(default=None, validation_alias="frais_scolarite")
    documentId: int | None = Field(default=None, validation_alias="document_id")
    reference: str | None = None
