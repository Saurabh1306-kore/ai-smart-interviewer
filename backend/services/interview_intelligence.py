import re
from collections import Counter


def tokens(text):
    return set(re.findall(r"[a-z0-9]+", str(text).lower()))


def summarize(answers):
    missing = Counter()
    covered = Counter()
    repeats = []
    topics = {}
    for i, answer in enumerate(answers):
        feedback = answer.get("feedback") or {}
        missing.update(set(map(str, feedback.get("missing_keywords", []))))
        covered.update(set(map(str, feedback.get("matched_keywords", []))))
        topics.setdefault(answer.get("topic", "Unknown"), []).append(answer["predicted_score"])
        a = tokens(answer.get("candidate_answer", ""))
        if len(a) < 8:
            continue
        for j in range(i):
            b = tokens(answers[j].get("candidate_answer", ""))
            if len(b) >= 8 and len(a & b) / len(a | b) >= .85:
                repeats.append({"first": j+1, "second": i+1})
                break
    return {"covered": covered.most_common(12), "missing": missing.most_common(12),
            "repeated_pairs": repeats,
            "topics": [{"topic": k, "score": round(sum(v)/len(v), 2), "count": len(v)} for k,v in topics.items()],
            "review_count": sum(bool(a.get("review_required")) for a in answers)}
