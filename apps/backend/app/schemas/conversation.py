from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, StringConstraints

Contenu = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]


class MessageIn(BaseModel):
    contenu: str | None = None
    text: str | None = None
    sender: str | None = None
    senderName: str | None = None

    def get_contenu(self) -> str:
        val = (self.contenu if self.contenu is not None else self.text or "").strip()
        return val if val else "Message vide"


class MessageOut(BaseModel):
    id: str
    auteur: str
    contenu: str
    dateCreation: datetime


class ConversationOut(BaseModel):
    id: str
    temporaire: bool
    dateCreation: datetime
    derniereActivite: datetime
    # Renseignés seulement pour une conversation de visiteur (SA-25)
    expireLe: datetime | None = None
    messagesRestants: int | None = None
    messages: list[MessageOut]


class EchangeOut(BaseModel):
    message: MessageOut
    reponse: MessageOut