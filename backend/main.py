from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
import os
import secrets
import asyncio
from fastapi.middleware.cors import CORSMiddleware

from backend.config import (
    APP_NAME,
    APP_VERSION,
    ALLOWED_ORIGINS,
    MODELS_DIR,
    QUESTION_BANK_PATH,
    MODEL_CONFIG_PATH
)

app = FastAPI(
    title=APP_NAME,
    version=APP_VERSION,
    description=(
        "AI-Powered Adaptive Mock Interview "
        "and Personalized Feedback System"
    )
)

DEMO_PASSWORD = os.getenv("DEMO_PASSWORD", "")
PRODUCTION = os.getenv("APP_ENV", "local") == "production"
if PRODUCTION and len(DEMO_PASSWORD) < 24:
    raise RuntimeError("Production requires a strong DEMO_PASSWORD (24+ characters)")
if PRODUCTION and os.getenv("EMBEDDING_RUNTIME") != "onnx":
    raise RuntimeError("Production requires ONNX runtime")

evaluation_lock = asyncio.Lock()

@app.middleware("http")
async def protect_demo(request: Request, call_next):
    path = request.url.path
    if DEMO_PASSWORD and path not in ("/", "/api/health") and request.method != "OPTIONS":
        supplied = request.headers.get("X-Demo-Password", "")
        if not secrets.compare_digest(supplied.encode(), DEMO_PASSWORD.encode()):
            return JSONResponse({"detail": "Demo access denied"}, status_code=401)
    if PRODUCTION and request.method == "POST" and path.startswith("/api/interview/"):
        if evaluation_lock.locked():
            return JSONResponse({"detail": "Server busy. Please retry shortly."}, status_code=429)
        async with evaluation_lock:
            return await call_next(request)
    return await call_next(request)

@app.get("/api/demo/access")
def demo_access():
    return {"authorized": True}

@app.on_event("startup")
def preload_production_models():
    if PRODUCTION:
        from backend.services.ml_service import get_ml_service
        get_ml_service()

from backend.services.quality_guard import quality_guard
app.middleware("http")(quality_guard)
from backend.services.body_limit import BodyLimitMiddleware
app.add_middleware(BodyLimitMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


@app.get("/")
def home():

    return {
        "application": APP_NAME,
        "version": APP_VERSION,
        "status": "Backend is running"
    }


@app.get("/api/health")
def health_check():

    required_models = [
        "best_classifier.joblib",
        "linear_regression.joblib",
        "voting_ensemble.joblib",
        "tfidf_vectorizer.joblib",
        "preprocessor.joblib",
        "pca.joblib",
        "kmeans.joblib"
    ]

    model_status = {
        name: (MODELS_DIR / name).exists()
        for name in required_models
    }

    return {
        "backend": "Running",
        "question_bank_available":
            QUESTION_BANK_PATH.exists(),

        "model_configuration_available":
            MODEL_CONFIG_PATH.exists(),

        "all_models_available":
            all(model_status.values()),

        "models": model_status
    }
from backend.routes import questions, interview

app.include_router(questions.router)
app.include_router(interview.router)
from backend.database.connection import init_db

init_db()
from backend.routes import accounts
app.include_router(accounts.router)
from backend.routes import dashboard

app.include_router(dashboard.router)
from backend.routes import diagnostics
app.include_router(diagnostics.router)
from backend.routes import admin
app.include_router(admin.router)
from backend.routes import gamification
app.include_router(gamification.router)
