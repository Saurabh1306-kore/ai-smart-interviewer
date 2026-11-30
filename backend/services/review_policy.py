"""Conservative review policy; does not change trained model predictions."""
import math
POLICY_VERSION = "27.1"
def review_reasons(label, voting, score_label, score, confidence):
    reasons = []
    if len({label, voting, score_label}) != 1:
        reasons.append("Model disagreement")
    if not math.isfinite(confidence) or confidence < 80:
        reasons.append("Low or invalid classifier confidence")
    if not math.isfinite(score) or min(abs(score-35), abs(score-75)) <= 3:
        reasons.append("Score near a category boundary or invalid")
    return reasons
