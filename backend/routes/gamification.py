from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from backend.routes.accounts import authenticated_db
from backend.database.models import Account, InterviewSession, GamePrivacy
from backend.services.gamification import progress
from sqlalchemy.exc import IntegrityError
router=APIRouter(prefix="/api/gamification",tags=["Gamification"])
def calculate(db,owner):
    rows=db.query(InterviewSession).filter_by(owner_id=owner,status="Completed").all()
    return progress(rows,datetime.now(timezone.utc).date())
@router.get("")
def dashboard(db=Depends(authenticated_db)):
    owner=db.info['owner_id']; privacy=db.get(GamePrivacy,owner)
    return {**calculate(db,owner),"opt_in":bool(privacy and privacy.opt_in),"alias":privacy.alias if privacy else ""}
class Privacy(BaseModel):
    opt_in: bool
    alias: str=Field(default="",max_length=40)
@router.put("/privacy")
def privacy(data:Privacy,db=Depends(authenticated_db)):
    from fastapi import HTTPException
    alias=data.alias.strip()
    if data.opt_in and not alias: raise HTTPException(400,"Choose a public alias")
    owner=db.info['owner_id']; row=db.get(GamePrivacy,owner)
    if row is None:
        row=GamePrivacy(owner_id=owner); db.add(row)
    row.opt_in=data.opt_in; row.alias=alias if data.opt_in else ""
    try: db.commit()
    except IntegrityError:
        db.rollback(); raise HTTPException(409,"Retry privacy update")
    return {"ok":True}
@router.get("/leaderboard")
def leaderboard(db=Depends(authenticated_db)):
    entries=[]
    for p in db.query(GamePrivacy).join(Account,Account.id==GamePrivacy.owner_id).filter(GamePrivacy.opt_in==True,Account.suspended==False).all():
        result=calculate(db,p.owner_id); entries.append(dict(alias=p.alias,xp=result['xp'],level=result['level']))
    entries.sort(key=lambda e:(-e['xp'],e['alias']))
    return [dict(rank=i+1,**e) for i,e in enumerate(entries[:50])]
