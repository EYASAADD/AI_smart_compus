from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError
from starlette.exceptions import HTTPException as StarletteHTTPException


class ApiError(Exception):
    def __init__(self, status_code: int, code: str, message: str):
        self.status_code = status_code
        self.code = code
        self.message = message


def register_error_handlers(app: FastAPI):
    @app.exception_handler(ApiError)
    async def api_error_handler(request: Request, exc: ApiError):
        return JSONResponse(
            status_code=exc.status_code,
            content={"erreur": {"code": exc.code, "message": exc.message}},
        )

    @app.exception_handler(RequestValidationError)
    async def validation_error_handler(request: Request, exc: RequestValidationError):
        details = [
            {"champ": ".".join(str(x) for x in e["loc"][1:]), "message": e["msg"]}
            for e in exc.errors()
        ]
        return JSONResponse(
            status_code=422,
            content={"erreur": {"code": "DONNEES_INVALIDES", "message": "Données invalides.", "details": details}},
        )

    @app.exception_handler(IntegrityError)
    async def integrity_error_handler(request: Request, exc: IntegrityError):
        # Une règle de la base a été violée (doublon, valeur non autorisée...).
        return JSONResponse(
            status_code=409,
            content={"erreur": {"code": "CONFLIT", "message": "Opération refusée : elle violerait une règle de la base de données."}},
        )

    @app.exception_handler(StarletteHTTPException)
    async def http_error_handler(request: Request, exc: StarletteHTTPException):
        codes = {404: "INTROUVABLE", 405: "METHODE_NON_AUTORISEE"}
        return JSONResponse(
            status_code=exc.status_code,
            content={"erreur": {"code": codes.get(exc.status_code, "ERREUR"), "message": str(exc.detail)}},
        )