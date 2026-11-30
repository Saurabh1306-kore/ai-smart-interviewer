"""Read-only HTTP checks and inference benchmark against local development server."""
import json, urllib.request, urllib.error, time, statistics, os
BASE="http://127.0.0.1:8000"
def request(path,body=None,expected=200):
    req=urllib.request.Request(BASE+path,data=json.dumps(body).encode() if body is not None else None,headers={"Content-Type":"application/json"})
    try:
        with urllib.request.urlopen(req,timeout=300) as r: status=r.status; data=json.load(r)
    except urllib.error.HTTPError as e: status=e.code;data=None
    assert status==expected,(path,status,expected)
    return data
health=request("/api/health");assert health["all_models_available"] and health["question_bank_available"]
request("/api/questions/roles");request("/api/diagnostics");request("/api/dashboard/stats");request("/api/dashboard/history")
request("/api/interview/evaluate",{"question_id":"NONEXISTENT","candidate_answer":"test"},404)
request("/api/interview/evaluate",{"question_id":"Q0001","candidate_answer":""},422)
request("/api/interview/evaluate",{"question_id":"Q0001","candidate_answer":" "},400)
request("/api/interview/evaluate",{"question_id":"Q0001","candidate_answer":"x"*10001},422)
times=[]
for answer in ["Python is a high-level programming language.","Programming.","The office printer needs paper."]:
    start=time.perf_counter(); result=request("/api/interview/evaluate",{"question_id":"Q0001","candidate_answer":answer});elapsed=time.perf_counter()-start;times.append(elapsed)
    result=result["evaluation"]
    assert 0<=result["predicted_score"]<=100 and isinstance(result["review_required"],bool)
    print(json.dumps({"answer":answer,"score":result["predicted_score"],"label":result["predicted_label"],"review":result["review_required"],"seconds":round(elapsed,3)}))
print("PASS: API contracts; first request may include model loading. Warm sample median seconds:",round(statistics.median(times[1:]),3))
