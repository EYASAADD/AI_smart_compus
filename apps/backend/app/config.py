from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    DATABASE_URL: str
    JWT_SECRET: str
    CORS_ORIGINS: str = "http://localhost:5173"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_MINUTES: int = 60

    # SA-25 : sessions visiteurs (conversation sans compte)
    VISITEUR_EXPIRATION_HEURES: int = 24  # expiration après cette durée d'inactivité
    VISITEUR_MAX_MESSAGES: int = 20  # au-delà, il faut créer un compte pour continuer
    # SA-26 : mémoire temporaire, nombre de messages récents transmis à l'assistant
    MEMOIRE_MESSAGES: int = 10

    # SA-41 / SA-42 : stockage des documents officiels (volume Docker « documents »)
    DOCUMENTS_DIR: str = "/data/documents"
    DOCUMENTS_TAILLE_MAX_MO: int = 20

    model_config = SettingsConfigDict(env_file=".env")


settings = Settings()