import time, logging, json
from collections import OrderedDict, deque
from fastapi.responses import JSONResponse

class RateLimiter:
    def __init__(self, capacity=4096):
        self.buckets=OrderedDict(); self.capacity=capacity
    def allow(self,key,limit,now=None):
        now=time.monotonic() if now is None else now
        if key not in self.buckets:
            if len(self.buckets)>=self.capacity:
                for k,v in list(self.buckets.items()):
                    if not v or v[-1]<=now-60: del self.buckets[k]
                if len(self.buckets)>=self.capacity: return False
            self.buckets[key]=deque()
        q=self.buckets[key]
        while q and q[0]<=now-60: q.popleft()
        if len(q)>=limit: return False
        q.append(now); return True

limiter=RateLimiter()
async def quality_guard(request,call_next):
    start=time.monotonic(); path=request.url.path
    if request.method not in ('GET','HEAD','OPTIONS'):
        length=request.headers.get('content-length')
        if length is not None:
            try: size=int(length)
            except ValueError: return JSONResponse({'detail':'Invalid content length'},400)
            if size<0 or size>65536: return JSONResponse({'detail':'Request too large'},413)
        if path in ('/api/accounts/login','/api/accounts/register'):
            peer=request.client.host if request.client else 'unknown'
            if not limiter.allow((peer,path),10):
                return JSONResponse({'detail':'Retry in one minute'},429,headers={'Retry-After':'60'})
    response=await call_next(request)
    response.headers['X-Content-Type-Options']='nosniff'
    response.headers['Referrer-Policy']='no-referrer'
    response.headers['X-Frame-Options']='DENY'
    response.headers['Permissions-Policy']='geolocation=(), payment=(), usb=()'
    if path.startswith('/api/'): response.headers['Cache-Control']='no-store'
    logging.getLogger('quality').info(json.dumps({'method':request.method,'status':response.status_code,'elapsed_ms':round((time.monotonic()-start)*1000,1)}))
    return response
