import unittest
from backend.routes.accounts import password_hash,matches,digest,authenticated_db
from backend.database.models import Account,AccountToken,InterviewSession
from backend.database.connection import Base
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from fastapi import HTTPException
import time
class Accounts(unittest.TestCase):
 def test_password(self):
    a=password_hash("example-password"); self.assertTrue(matches("example-password",a)); self.assertFalse(matches("wrong",a)); self.assertNotEqual(a,password_hash("example-password"))
 def test_token(self):
    engine=create_engine("sqlite://"); Base.metadata.create_all(engine)
    with Session(engine) as db:
      db.add(Account(id="a",username="alice",name="Alice",password_hash="unused")); db.add(AccountToken(digest=digest("token"),owner_id="a",expires=time.time()+60)); db.commit()
      self.assertEqual(authenticated_db(db,"Bearer token").info["owner_id"],"a")
      with self.assertRaises(HTTPException): authenticated_db(db,"Bearer wrong")
      db.get(AccountToken,digest("token")).expires=0; db.commit()
      with self.assertRaises(HTTPException): authenticated_db(db,"Bearer token")

