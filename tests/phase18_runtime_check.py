import os, sys, json, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import psutil
from backend.main import app
from backend.services.ml_service import get_ml_service
from backend.config import QUESTION_BANK_PATH
import pandas as pd
p=psutil.Process()
def memory(): return round(p.memory_info().rss/1024**2,2)
print("Backend import RSS MB:", memory())
service=get_ml_service()
print("Loaded backend RSS MB:", memory())
rows=pd.read_csv(QUESTION_BANK_PATH).groupby(["Job_Role","Difficulty"], group_keys=False).head(2)
results=[]
peak=memory()
for _, r in rows.iterrows():
    for answer in [r.Answer, str(r.Answer).split('.')[0][:60], "The weather is sunny today."]:
        start=time.perf_counter()
        result=service.evaluate(r.Question,r.Answer,answer,r.Expected_Keywords,r.Difficulty,r.Job_Role)
        results.append(result)
        peak=max(peak,memory())
print("Evaluations:",len(results),"Observed RSS MB:",peak)
mode=os.environ.get("EMBEDDING_RUNTIME","pytorch")
Path(f"phase18_{mode}_results.json").write_text(json.dumps(results,indent=2),encoding="utf-8")
if mode=="onnx":
    baseline=json.loads(Path("phase18_pytorch_results.json").read_text())
    assert len(baseline)==len(results)
    for key in ["predicted_label","voting_label","score_based_label","review_required","response_cluster"]:
        print(key,"matches:",sum(a[key]==b[key] for a,b in zip(baseline,results)),"/",len(results))
    for key in ["predicted_score","semantic_similarity","model_confidence"]:
        print(key,"maximum difference:",max(abs(a[key]-b[key]) for a,b in zip(baseline,results)))
