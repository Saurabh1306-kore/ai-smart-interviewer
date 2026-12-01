import unittest
from datetime import datetime,date,timedelta
from types import SimpleNamespace
from backend.services.gamification import progress
class RewardsTest(unittest.TestCase):
    def row(self,i,offset=0,answers=3,difficulty="Beginner"):
        return SimpleNamespace(id=i,completed_at=datetime(2026,12,1)+timedelta(days=offset),answered_questions=answers,initial_difficulty=difficulty,job_role="Python Developer")
    def test_empty(self): self.assertEqual(progress([],date(2026,12,1))["xp"],0)
    def test_repeat(self):
        rows=[self.row(1),self.row(2)]; a=progress(rows,date(2026,12,1)); self.assertEqual(a["xp"],130); self.assertEqual(a,progress(rows,date(2026,12,1)))
    def test_ineligible(self): self.assertEqual(progress([self.row(1,answers=2)],date(2026,12,1))["xp"],0)
    def test_advanced(self): self.assertEqual(progress([self.row(1,difficulty="Advanced")],date(2026,12,1))["xp"],105)
    def test_streak(self): self.assertEqual(progress([self.row(i,i) for i in range(7)],date(2026,12,7))["streak"],7)
    def test_weekly(self): self.assertEqual(progress([self.row(i) for i in range(5)],date(2026,12,1))["xp"],430)
