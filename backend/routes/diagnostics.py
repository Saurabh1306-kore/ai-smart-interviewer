import csv
import hashlib
from backend.services.review_policy import POLICY_VERSION
import json
from collections import Counter
from fastapi import APIRouter, HTTPException, Depends
from backend.routes.accounts import authenticated_db
from fastapi.responses import FileResponse
from backend.config import PROJECT_ROOT, MODEL_CONFIG_PATH

router = APIRouter(prefix="/api/diagnostics", tags=["ML Diagnostics"])
metrics = PROJECT_ROOT / "reports" / "metrics"
graphs = PROJECT_ROOT / "reports" / "graphs"
allowed = ("confusion_matrix.png", "model_comparison.png", "regression_predictions.png", "kmeans_clustering.png", "pca_explained_variance.png", "answer_score_distribution.png", "job_role_distribution.png", "difficulty_distribution.png")

def rows(name):
    with (metrics / name).open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))

@router.get("")
def diagnostics():
    try:
        config = json.loads(MODEL_CONFIG_PATH.read_text(encoding="utf-8-sig"))
        return {"config": config, "quality": {"review_policy": POLICY_VERSION, "configuration_sha256": hashlib.sha256(MODEL_CONFIG_PATH.read_bytes()).hexdigest()}, "classification": rows("classification_results.csv"),
                "test": rows("best_classifier_test_results.csv"), "report": rows("classification_report.csv"),
                "regression": rows("regression_results.csv"), "clustering": rows("clustering_pca_results.csv"),
                "profiles": rows("cluster_profiles.csv"), "splits": dict(Counter(r["Split"] for r in rows("dataset_split.csv"))),
                "hybrid": rows("hybrid_evaluation_results.csv"), "validation": rows("master_dataset_validation.csv"),
                "graphs": [n for n in allowed if (graphs / n).is_file()]}
    except (OSError, ValueError, KeyError) as exc:
        raise HTTPException(503, "Saved ML reports unavailable or invalid") from exc

@router.get("/graphs/{name}")
def graph(name: str):
    if name not in allowed or not (graphs / name).is_file():
        raise HTTPException(404, "Graph not found")
    return FileResponse(graphs / name, media_type="image/png")


@router.get("/research")
def phase35_research(db=Depends(authenticated_db)):
    folder = PROJECT_ROOT / "reports" / "phase35_research"
    try:
        summary = json.loads((folder / "summary.json").read_text(encoding="utf-8"))
        human_path = folder / "human_validation_summary.json"
        human = json.loads(human_path.read_text(encoding="utf-8")) if human_path.exists() else {"status": "Pending"}
        with (folder / "model_comparison.csv").open(encoding="utf-8-sig", newline="") as f:
            comparison = list(csv.DictReader(f))
        return {"summary": summary, "human": human, "comparison": comparison}
    except (OSError, ValueError) as exc:
        raise HTTPException(503, "Research reports unavailable") from exc
