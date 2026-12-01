import unittest
from unittest.mock import patch
from fastapi import HTTPException
from backend.routes.accounts import is_admin
from backend.routes.admin import admin_db
class AdminTests(unittest.TestCase):
    def test_default_denial(self):
        with patch.dict("os.environ",{"ADMIN_ACCOUNT_ID":""}): self.assertFalse(is_admin("candidate"))
    def test_exact_id(self):
        with patch.dict("os.environ",{"ADMIN_ACCOUNT_ID":"admin"}):
            self.assertTrue(is_admin("admin")); self.assertFalse(is_admin("Admin"))
    def test_guard(self):
        class DB: info={"owner_id":"candidate"}
        with patch.dict("os.environ",{"ADMIN_ACCOUNT_ID":"admin"}):
            with self.assertRaises(HTTPException) as ctx: admin_db(DB())
            self.assertEqual(ctx.exception.status_code,403)
