import unittest
from backend.services.quality_guard import RateLimiter
class GuardTests(unittest.TestCase):
    def test_limit(self):
        r=RateLimiter(); self.assertTrue(r.allow('a',1,0)); self.assertFalse(r.allow('a',1,1)); self.assertTrue(r.allow('a',1,60))
    def test_isolation(self):
        r=RateLimiter(); self.assertTrue(r.allow('a',1,0)); self.assertTrue(r.allow('b',1,0))
    def test_capacity(self):
        r=RateLimiter(1); self.assertTrue(r.allow('a',1,0)); self.assertFalse(r.allow('b',1,1)); self.assertTrue(r.allow('b',1,61))

