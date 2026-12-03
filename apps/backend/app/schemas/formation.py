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