from datetime import datetime

from pydantic import BaseModel, Field


class ApplicationCreate(BaseModel):
    formationId: int
    nom: str | None = Field(default=None, max_length=100)
    prenom: str | None = Field(default=None, max_length=100)
    telephone: str | None = Field(default=None, max_length=30)
    niveauScolaire: str | None = Field(default=None, max_length=100)
    projetProfessionnel: str | None = Field(default=None, max_length=2000)


class ApplicationUpdate(BaseModel):
    formationId: int | None = None
    nom: str | None = Field(default=None, max_length=100)
    prenom: str | None = Field(default=None, max_length=100)
    telephone: str | None = Field(default=None, max_length=30)
    niveauScolaire: str | None = Field(default=None, max_length=100)
    projetProfessionnel: str | None = Field(default=None, max_length=2000)


class ApplicationOut(BaseModel):
    id: str
    formationId: int
    statut: str
    dateCreation: datetime
    nom: str | None = None
    prenom: str | None = None
    telephone: str | None = None
    niveauScolaire: str | None = None
    projetProfessionnel: str | None = None
    interviewId: str | None = None


class ConsentIn(BaseModel):
    accepte: bool = True


class ConsentOut(BaseModel):
    applicationId: str
    accepte: bool
    date: datetime