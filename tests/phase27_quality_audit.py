"""Local quality audit. No training, database writes or network requests."""
import csv, json, hashlib, collections, pathlib, sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
def read(p):
    with p.open(encoding="utf-8-sig",newline="") as f: return list(csv.DictReader(f))
def locate(name):
    return next(iter(sorted((ROOT/"datasets").rglob(name))),None)
def main():
    out={}
    p=locate("master_training_dataset.csv")
    if p:
        rows=read(p); keys=[(r["Question"].strip().casefold(),r["Candidate_Answer"].strip().casefold()) for r in rows]
        out["dataset"]={"rows":len(rows),"labels":dict(collections.Counter(r["Answer_Label"] for r in rows)),"extra_exact_normalized_pairs":len(keys)-len(set(keys)),"blank_cells":sum(not str(v or "").strip() for r in rows for v in r.values()),"sha256":hashlib.sha256(p.read_bytes()).hexdigest()}
    else: out["dataset"]="Not found"
    p=locate("human_validation_sample.csv")
    if p:
        rows=read(p); valid=[]
        for r in rows:
            if r.get("Human_Review_Status","").strip().lower() not in {"reviewed","completed","approved"}: continue
            try: score=float(r["Human_Reviewed_Score"])
            except (ValueError,KeyError,TypeError): continue
            if r.get("Human_Reviewed_Label") in {"Relevant","Partially Relevant","Irrelevant"} and 0<=score<=100: valid.append(r)
        out["human_review"]={"sample":len(rows),"valid_reviewed":len(valid),"synthetic_label_agreement":sum(r["Answer_Label"]==r["Human_Reviewed_Label"] for r in valid)/len(valid) if valid else None,"note":"Agreement with original synthetic labels, NOT model accuracy."}
    else: out["human_review"]="Not found"
    out["model_hashes"]={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted((ROOT/"ml/saved_models").glob("*.joblib"))}
    dest=ROOT/"backups/phase27_quality_audit.json";dest.parent.mkdir(exist_ok=True);dest.write_text(json.dumps(out,indent=2));print(json.dumps(out,indent=2))
if __name__=="__main__": main()
