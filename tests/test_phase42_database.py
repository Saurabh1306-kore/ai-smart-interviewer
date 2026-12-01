import unittest
from pathlib import Path
from backend.database.settings import resolve_database_url

class DatabaseSettingsTests(unittest.TestCase):
    def test_local(self):
        self.assertEqual(resolve_database_url(None, Path("test.db"), "development"), "sqlite:///test.db")
    def test_production_requires_url(self):
        with self.assertRaises(RuntimeError):
            resolve_database_url(None, Path("test.db"), "production")
    def test_postgres(self):
        for scheme in ("postgres", "postgresql", "postgresql+psycopg"):
            self.assertEqual(resolve_database_url(scheme+"://u:p@host/db?sslmode=require", Path("test.db"), "production"), "postgresql+psycopg://u:p@host/db?sslmode=require")
    def test_reject_unsafe(self):
        for url in ("sqlite:///test.db", "postgresql://host/db", "postgresql://host/db?sslmode=disable"):
            with self.assertRaises(ValueError):
                resolve_database_url(url, Path("test.db"), "production")
