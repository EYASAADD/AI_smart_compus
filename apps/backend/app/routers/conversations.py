from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.assistant import generer_reponse
from app.config import settings
from app.database import get_db
from app.errors import ApiError
from app.models.models import Application, Conversation, Formation, Interview, Message, User, now
from app.schemas.conversation import ConversationOut, EchangeOut, MessageIn, MessageOut
from app.security import get_optional_user, require_roles

router = APIRouter(prefix="/conversations", tags=["Conversations"])


def en_utc(dt):
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt


def message_out(m: Message) -> MessageOut:
    return MessageOut(id=m.id, auteur=m.auteur, contenu=m.contenu, dateCreation=en_utc(m.date_creation))


def liste_messages(conversation: Conversation, db: Session) -> list[Message]:
    return db.scalars(
        select(Message)
        .where(Message.conversation_id == conversation.id)
        .order_by(Message.date_creation, Message.id)
    ).all()


# ---------------------------------------------------------------------------
# SA-25 : sessions visiteurs (expiration après inactivité, nombre de messages limité)
# ---------------------------------------------------------------------------
def date_expiration(conversation: Conversation) -> datetime | None:
    """Une conversation de visiteur expire après VISITEUR_EXPIRATION_HEURES sans activité."""
    if conversation.user_id is not None:
        return None
    return en_utc(conversation.derniere_activite) + timedelta(hours=settings.VISITEUR_EXPIRATION_HEURES)


def verifier_non_expiree(conversation: Conversation):
    expire_le = date_expiration(conversation)
    if expire_le is not None and expire_le <= now():
        raise ApiError(
            410,
            "CONVERSATION_EXPIREE",
            "Cette conversation a expiré après une longue inactivité. Démarrez-en une nouvelle.",
        )


def nb_messages_visiteur(conversation: Conversation, db: Session) -> int:
    return db.scalar(
        select(func.count(Message.id)).where(
            Message.conversation_id == conversation.id, Message.auteur == "CANDIDAT"
        )
    )


def messages_restants(conversation: Conversation, db: Session) -> int | None:
    if conversation.user_id is not None:
        return None
    return max(0, settings.VISITEUR_MAX_MESSAGES - nb_messages_visiteur(conversation, db))


def purger_conversations_expirees(db: Session) -> int:
    """Supprime les conversations de visiteurs expirées et leurs messages. Renvoie leur nombre."""
    # Les dates sont stockées sans fuseau (en UTC) : on compare avec une date sans fuseau.
    limite = (now() - timedelta(hours=settings.VISITEUR_EXPIRATION_HEURES)).replace(tzinfo=None)
    expirees = select(Conversation.id).where(
        Conversation.user_id.is_(None), Conversation.derniere_activite <= limite
    )
    db.execute(delete(Message).where(Message.conversation_id.in_(expirees)))
    nombre = db.execute(
        delete(Conversation).where(Conversation.user_id.is_(None), Conversation.derniere_activite <= limite)
    ).rowcount
    db.commit()
    return nombre


def conversation_out(conversation: Conversation, db: Session) -> ConversationOut:
    return ConversationOut(
        id=conversation.id,
        temporaire=conversation.user_id is None,
        dateCreation=en_utc(conversation.date_creation),
        derniereActivite=en_utc(conversation.derniere_activite),
        expireLe=date_expiration(conversation),
        messagesRestants=messages_restants(conversation, db),
        messages=[message_out(m) for m in liste_messages(conversation, db)],
    )


def get_conversation_or_404(conversation_id: str, db: Session) -> Conversation:
    conversation = db.get(Conversation, conversation_id)
    if conversation is None:
        raise ApiError(404, "INTROUVABLE", "Conversation introuvable.")
    return conversation


def refuser():
    return ApiError(403, "ACCES_REFUSE", "Vous n'avez pas accès à cette conversation.")


def staff_autorise(user: User, conversation: Conversation, db: Session) -> bool:
    """Responsables : uniquement les conversations des candidats de leur périmètre."""
    candidatures = db.scalars(select(Application).where(Application.user_id == conversation.user_id)).all()
    if user.role == "RESPONSABLE_ACADEMIQUE":
        for a in candidatures:
            formation = db.get(Formation, a.formation_id)
            if formation is not None and formation.etablissement == user.etablissement:
                return True
        return False
    if user.role == "RESPONSABLE_ENTRETIEN":
        for a in candidatures:
            affecte = db.scalar(
                select(Interview.id).where(Interview.application_id == a.id, Interview.responsable_id == user.id)
            )
            if affecte is not None:
                return True
    return False


def verifier_lecture(user: User | None, conversation: Conversation, db: Session):
    if conversation.user_id is None:
        verifier_non_expiree(conversation)
        return  # conversation temporaire de visiteur : l'identifiant, long et secret, sert de clé
    if user is None:
        raise ApiError(401, "NON_AUTHENTIFIE", "Connexion requise.")
    if user.id == conversation.user_id:
        return
    if staff_autorise(user, conversation, db):
        return
    raise refuser()


def verifier_ecriture(user: User | None, conversation: Conversation, db: Session):
    if conversation.user_id is None:
        verifier_non_expiree(conversation)
        if nb_messages_visiteur(conversation, db) >= settings.VISITEUR_MAX_MESSAGES:
            raise ApiError(
                429,
                "LIMITE_MESSAGES",
                "Vous avez atteint la limite de messages sans compte. "
                "Créez un compte gratuit pour continuer : cette conversation sera conservée.",
            )
        return
    if user is None:
        raise ApiError(401, "NON_AUTHENTIFIE", "Connexion requise.")
    if user.id != conversation.user_id:
        raise refuser()


@router.get("", response_model=list[ConversationOut])
def lister_conversations(
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    if user is None:
        return []
    if user.role == "CANDIDAT":
        convs = db.scalars(select(Conversation).where(Conversation.user_id == user.id).order_by(Conversation.date_creation.desc())).all()
    else:
        convs = db.scalars(select(Conversation).order_by(Conversation.date_creation.desc())).all()
    return [conversation_out(c, db) for c in convs]


@router.post("", response_model=ConversationOut, status_code=201)
def demarrer_conversation(user: User | None = Depends(get_optional_user), db: Session = Depends(get_db)):
    if user is not None and user.role != "CANDIDAT":
        raise ApiError(403, "ACCES_REFUSE", "Seuls les visiteurs et les candidats peuvent démarrer une conversation.")
    conversation = Conversation(user_id=user.id if user else None)
    db.add(conversation)
    db.commit()
    db.refresh(conversation)
    return conversation_out(conversation, db)


@router.post("/{conversation_id}/messages", response_model=EchangeOut, status_code=201)
def envoyer_message(
    conversation_id: str,
    data: MessageIn,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    conversation = get_conversation_or_404(conversation_id, db)
    verifier_ecriture(user, conversation, db)

    # SA-26 : mémoire temporaire. L'assistant reçoit les derniers messages de la
    # conversation (fenêtre limitée), avec leur auteur.
    recents = liste_messages(conversation, db)[-settings.MEMOIRE_MESSAGES:]
    historique = [{"auteur": m.auteur, "contenu": m.contenu} for m in recents]

    texte = data.get_contenu()
    message = Message(conversation_id=conversation.id, auteur="CANDIDAT", contenu=texte)
    db.add(message)
    db.flush()
    reponse = Message(
        conversation_id=conversation.id,
        auteur="ASSISTANT",
        contenu=generer_reponse(historique, texte),
    )
    db.add(reponse)
    conversation.derniere_activite = now()
    db.commit()
    db.refresh(message)
    db.refresh(reponse)
    return EchangeOut(message=message_out(message), reponse=message_out(reponse))


@router.post("/{conversation_id}/rattacher", response_model=ConversationOut)
def rattacher_conversation(
    conversation_id: str,
    user: User = Depends(require_roles(["CANDIDAT"])),
    db: Session = Depends(get_db),
):
    """SA-29 : un visiteur qui crée un compte ou se connecte récupère sa conversation.

    Idempotent : rattacher deux fois la même conversation au même candidat ne change rien.
    """
    conversation = get_conversation_or_404(conversation_id, db)
    if conversation.user_id == user.id:
        return conversation_out(conversation, db)
    if conversation.user_id is not None:
        raise refuser()
    verifier_non_expiree(conversation)
    conversation.user_id = user.id
    conversation.date_rattachement = now()
    conversation.derniere_activite = now()
    db.commit()
    db.refresh(conversation)
    return conversation_out(conversation, db)


@router.get("/{conversation_id}", response_model=ConversationOut)
def voir_conversation(
    conversation_id: str,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    conversation = get_conversation_or_404(conversation_id, db)
    verifier_lecture(user, conversation, db)
    return conversation_out(conversation, db)
