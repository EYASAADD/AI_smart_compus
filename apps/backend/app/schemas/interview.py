from datetime import datetime
from typing import Literal

from pydantic import BaseModel


class SlotOut(BaseModel):
    id: int
    debut: datetime
    fin: datetime


class SlotsOut(BaseModel):
    interviewId: str
    statut: str
    creneauChoisi: datetime | None = None
    slots: list[SlotOut]


class SlotSelectionIn(BaseModel):
    slotId: int | str


class DecisionIn(BaseModel):
    decision: Literal[
        "ACCEPTEE", "REFUSEE", "COMPLEMENT_DEMANDE",
        "FAVORABLE", "DEFAVORABLE", "EN_DELIBERATION"
    ]


class InterviewOut(BaseModel):
    id: str
    applicationId: str
    statut: str
    creneauChoisi: datetime | None = None
    decision: str | None = None