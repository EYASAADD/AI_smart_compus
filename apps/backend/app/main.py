from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import SessionLocal, init_db
from app.errors import register_error_handlers
from app.models import models  # noqa: F401
from app.routers import applications, auth, conversations, documents, formations, interviews, users
from app.routers.conversations import purger_conversations_expirees

init_db()

# SA-25 : au démarrage, suppression des conversations de visiteurs expirées.
with SessionLocal() as _db:
    purger_conversations_expirees(_db)

app = FastAPI(title="SmartCampus AI - API", version="0.1.0")
register_error_handlers(app)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()],
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:[0-9]+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(formations.router)
app.include_router(applications.router)
app.include_router(interviews.router)
app.include_router(conversations.router)
app.include_router(users.router)
app.include_router(documents.router)


@app.get("/health")
def health():
    return {"status": "ok"}