import unittest
from backend.services.interview_intelligence import summarize
class IntelligenceTests(unittest.TestCase):
    def test_empty(self):
        self.assertEqual(summarize([])["topics"], [])
    def test_summary(self):
        a = {"candidate_answer":"one two three four five six seven eight nine", "topic":"Python", "predicted_score":60, "review_required":True,"feedback":{"missing_keywords":["loop","loop"],"matched_keywords":["list"]}}
        r = summarize([a,a])
        self.assertEqual(r["missing"], [("loop",2)])
        self.assertEqual(r["repeated_pairs"], [{"first":1,"second":2}])
        self.assertEqual(r["review_count"],2)
    def test_short(self):
        a={"candidate_answer":"yes", "predicted_score":10}
        self.assertEqual(summarize([a,a])["repeated_pairs"],[])
