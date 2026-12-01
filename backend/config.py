from pathlib import Path
import os

PROJECT_ROOT = Path(__file__).resolve().parent.parent

BACKEND_DIR = PROJECT_ROOT / "backend"

MODELS_DIR = PROJECT_ROOT / "ml" / "saved_models"

DATASETS_DIR = PROJECT_ROOT / "datasets"

PROCESSED_DIR = DATASETS_DIR / "processed"

QUESTION_BANK_PATH = (
    PROCESSED_DIR / "cleaned_question_bank.csv"
)

MODEL_CONFIG_PATH = (
    MODELS_DIR / "model_configuration.json"
)

DATABASE_PATH = BACKEND_DIR / "database" / "interviewer.db"

from backend.database.settings import resolve_database_url

DATABASE_URL = resolve_database_url(os.getenv("DATABASE_URL"), DATABASE_PATH, os.getenv("APP_ENV", "development"))

APP_NAME = "AI Smart Interviewer"

APP_VERSION = "1.0.0"

ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173"
]
ALLOWED_ORIGINS += [x.strip().rstrip("/") for x in os.getenv("FRONTEND_ORIGINS", "").split(",") if x.strip()]
