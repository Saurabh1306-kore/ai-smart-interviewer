from collections import Counter
from datetime import timedelta, timezone

LEVELS = [(0,"Beginner"),(100,"Explorer"),(250,"Learner"),(500,"Practitioner"),(1000,"Achiever"),(2000,"Professional"),(4000,"Expert"),(7500,"Interview Master")]

def day(dt):
    return (dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)).date()

def progress(rows, today):
    events=[]; days=Counter(); weeks=Counter(); roles=set(); advanced=0; run=0; longest=0; previous=None
    def reward(key,label,xp,date):
        events.append(dict(key=key,label=label,xp=xp,date=str(date)))
    eligible=sorted((r for r in rows if r.completed_at and r.answered_questions>=3 and day(r.completed_at)<=today),key=lambda r:(day(r.completed_at),r.id))
    for r in eligible:
        date=day(r.completed_at); roles.add(r.job_role); days[date]+=1; week=date-timedelta(days=date.weekday()); weeks[week]+=1
        reward(f"interview:{r.id}","Interview completed",50,date)
        if r.initial_difficulty=="Advanced":
            advanced+=1; reward(f"advanced:{r.id}","Advanced interview",25,date)
        if days[date]==1: reward(f"daily:{date}","Daily challenge",30,date)
        if weeks[week]==5: reward(f"weekly:{week}","Weekly challenge",150,date)
    for date in sorted(days):
        run=run+1 if previous and date-previous==timedelta(days=1) else 1
        longest=max(longest,run); previous=date
        if run in (7,30) and not any(e['key']==f'streak:{run}' for e in events): reward(f'streak:{run}',f'{run}-day streak',100 if run==7 else 500,date)
    xp=sum(e['xp'] for e in events); level=max(i for i,(n,_) in enumerate(LEVELS) if xp>=n); challenges=sum(e['key'].startswith(('daily:','weekly:')) for e in events)
    badges=[(name,ok) for name,ok in [("First Interview",len(eligible)>=1),("Consistent Learner",len(eligible)>=5),("Interview Champion",len(eligible)>=25),("On Fire",longest>=7),("Unstoppable",longest>=30),("Role Explorer",len(roles)>=7),("Challenge Master",challenges>=10),("Advanced Challenger",advanced>=5),("XP Legend",xp>=7500)]]
    return dict(xp=xp,level=level+1,title=LEVELS[level][1],next_xp=LEVELS[level+1][0] if level+1<len(LEVELS) else None,streak=run if previous and (today-previous).days<=1 else 0,longest=longest,interviews=len(eligible),daily=min(1,days[today]),weekly=min(5,weeks[today-timedelta(days=today.weekday())]),badges=[dict(name=n,earned=b) for n,b in badges],history=sorted(events,key=lambda e:e['date'],reverse=True)[:100])
