from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import func, or_
from backend.routes.accounts import authenticated_db, is_admin
from backend.database.models import Account, AccountToken, InterviewSession, InterviewResponse, AdminAudit
router = APIRouter(prefix="/api/admin", tags=["Administration"])
def admin_db(db=Depends(authenticated_db)):
    if not is_admin(db.info["owner_id"]):
        raise HTTPException(403, "Administrator required")
    return db
@router.get("/stats")
def stats(db=Depends(admin_db)):
    return dict(users=db.query(Account).count(), suspended=db.query(Account).filter_by(suspended=True).count(), interviews=db.query(InterviewSession).filter(InterviewSession.owner_id.isnot(None)).count(), completed=db.query(InterviewSession).filter(InterviewSession.owner_id.isnot(None), InterviewSession.status=="Completed").count(), roles=dict(db.query(InterviewSession.job_role,func.count(InterviewSession.id)).filter(InterviewSession.owner_id.isnot(None)).group_by(InterviewSession.job_role).all()))
@router.get("/users")
def users(q:str=Query("",max_length=100),offset:int=Query(0,ge=0),db=Depends(admin_db)):
    query=db.query(Account)
    if q: query=query.filter(or_(Account.username.contains(q,autoescape=True),Account.name.contains(q,autoescape=True)))
    return {"total":query.count(),"users":[dict(id=a.id,username=a.username,name=a.name,suspended=a.suspended,is_admin=is_admin(a.id)) for a in query.order_by(Account.username).offset(offset).limit(50).all()]}
class Status(BaseModel):
    suspended: bool
@router.put("/users/{account_id}/status")
def status(account_id:str,data:Status,db=Depends(admin_db)):
    a=db.get(Account,account_id)
    if not a: raise HTTPException(404,"Account not found")
    if is_admin(a.id): raise HTTPException(403,"Cannot suspend administrator")
    if a.suspended != data.suspended:
        a.suspended=data.suspended
        db.query(AccountToken).filter_by(owner_id=a.id).delete()
        db.add(AdminAudit(actor_id=db.info["owner_id"],target_id=a.id,action="suspend" if data.suspended else "reactivate"))
        db.commit()
    return {"suspended":a.suspended}
@router.get("/audit")
def audit(db=Depends(admin_db)):
    return [dict(actor_id=a.actor_id,target_id=a.target_id,action=a.action,created_at=a.created_at.isoformat()) for a in db.query(AdminAudit).order_by(AdminAudit.id.desc()).limit(100).all()]
