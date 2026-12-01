import hashlib, secrets, time, re, uuid, os
from fastapi import APIRouter, Depends, HTTPException, Header
from pydantic import BaseModel, Field
from sqlalchemy.exc import IntegrityError
from backend.database.connection import get_db
from backend.database.models import Account, AccountToken, InterviewSession

router = APIRouter(prefix="/api/accounts", tags=["Accounts"])

def password_hash(password, salt=None):
    salt = salt or secrets.token_hex(16)
    return salt + ":" + hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), 600000).hex()

def matches(password, stored):
    return secrets.compare_digest(password_hash(password, stored.split(":")[0]), stored)

def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()

def authenticated_db(db=Depends(get_db), authorization: str = Header(default="")):
    if not authorization.startswith("Bearer ") or len(authorization)>200:
        raise HTTPException(401, "Login required")
    token = db.get(AccountToken, digest(authorization[7:]))
    if not token or token.expires <= time.time() or not db.get(Account, token.owner_id):
        raise HTTPException(401, "Session expired or invalid")
    if db.get(Account, token.owner_id).suspended:
        raise HTTPException(401, "Account suspended")
    db.info["owner_id"] = token.owner_id
    db.info["token_digest"] = token.digest
    return db

def is_admin(account_id):
    return bool(account_id and account_id == os.getenv("ADMIN_ACCOUNT_ID", ""))

def public(a):
    return {"id":a.id,"username":a.username,"name":a.name,"target_role":a.target_role,"is_admin":is_admin(a.id)}

class Credentials(BaseModel):
    username: str = Field(min_length=3,max_length=40)
    password: str = Field(min_length=12,max_length=128)
class Registration(Credentials):
    name: str = Field(min_length=1,max_length=100)
class Profile(BaseModel):
    name: str = Field(min_length=1,max_length=100)
    target_role: str = Field(default="",max_length=100)
class Password(BaseModel):
    password: str = Field(min_length=12,max_length=128)
class ChangePassword(Password):
    new_password: str = Field(min_length=12,max_length=128)

@router.post("/register")
def register(data: Registration, db=Depends(get_db)):
    username=data.username.lower().strip()
    if not re.fullmatch(r"[a-z0-9_.-]{3,40}",username) or not data.name.strip():
        raise HTTPException(400,"Invalid username or name")
    a=Account(id=uuid.uuid4().hex,username=username,name=data.name.strip(),password_hash=password_hash(data.password))
    db.add(a)
    try: db.commit()
    except IntegrityError:
        db.rollback(); raise HTTPException(409,"Username unavailable")
    return public(a)

@router.post("/login")
def login(data: Credentials, db=Depends(get_db)):
    a=db.query(Account).filter_by(username=data.username.lower().strip()).first()
    valid=matches(data.password,a.password_hash) if a else matches(data.password,"00"*16+":"+"00"*32)
    if not a or not valid or a.suspended: raise HTTPException(401,"Invalid credentials")
    token=secrets.token_urlsafe(32)
    db.query(AccountToken).filter(AccountToken.expires<=time.time()).delete()
    db.add(AccountToken(digest=digest(token),owner_id=a.id,expires=time.time()+28800)); db.commit()
    return {"token":token,"user":public(a)}

@router.get("/me")
def me(db=Depends(authenticated_db)):
    return public(db.get(Account,db.info["owner_id"]))

@router.put("/me")
def profile(data: Profile, db=Depends(authenticated_db)):
    a=db.get(Account,db.info["owner_id"])
    if not data.name.strip(): raise HTTPException(400,"Name required")
    a.name=data.name.strip(); a.target_role=data.target_role.strip(); db.commit(); return public(a)

@router.post("/logout")
def logout(db=Depends(authenticated_db)):
    db.query(AccountToken).filter_by(digest=db.info["token_digest"]).delete(); db.commit(); return {"ok":True}

@router.post("/password")
def change(data: ChangePassword, db=Depends(authenticated_db)):
    a=db.get(Account,db.info["owner_id"])
    if not matches(data.password,a.password_hash): raise HTTPException(403,"Incorrect password")
    a.password_hash=password_hash(data.new_password)
    db.query(AccountToken).filter_by(owner_id=a.id).delete(); db.commit(); return {"ok":True}

@router.post("/delete")
def delete(data: Password, db=Depends(authenticated_db)):
    a=db.get(Account,db.info["owner_id"])
    if not matches(data.password,a.password_hash): raise HTTPException(403,"Incorrect password")
    for row in db.query(InterviewSession).filter_by(owner_id=a.id).all(): db.delete(row)
    from backend.database.models import GamePrivacy
    db.query(GamePrivacy).filter_by(owner_id=a.id).delete()
    db.query(AccountToken).filter_by(owner_id=a.id).delete(); db.delete(a); db.commit(); return {"ok":True}
