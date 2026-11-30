import unittest
from backend.services.review_policy import review_reasons
class ReviewTests(unittest.TestCase):
    def test_agreement(self): self.assertEqual(review_reasons("Relevant","Relevant","Relevant",90,95),[])
    def test_disagreement(self): self.assertTrue(review_reasons("Relevant","Irrelevant","Relevant",90,95))
    def test_low_confidence(self): self.assertTrue(review_reasons("Relevant","Relevant","Relevant",90,79))
    def test_boundary(self): self.assertTrue(review_reasons("Relevant","Relevant","Relevant",75,95))
    def test_invalid(self): self.assertTrue(review_reasons("Relevant","Relevant","Relevant",float("nan"),95))
