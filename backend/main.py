from fastapi import FastAPI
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
from backend.routes import dashboard

app.include_router(dashboard.router)
from backend.routes import diagnostics
app.include_router(diagnostics.router)
