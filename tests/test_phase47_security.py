import unittest
from backend.services.body_limit import BodyLimitMiddleware

class BodyLimitTests(unittest.IsolatedAsyncioTestCase):
    async def run_case(self, chunks, method='POST'):
        messages=[{'type':'http.request','body':c,'more_body':i<len(chunks)-1} for i,c in enumerate(chunks)]
        sent=[]; seen=[]
        async def receive(): return messages.pop(0) if messages else {'type':'http.disconnect'}
        async def send(m): sent.append(m)
        async def app(scope,receive,send):
            seen.append(await receive()); await send({'type':'http.response.start','status':200,'headers':[]})
        await BodyLimitMiddleware(app,limit=8)({'type':'http','method':method},receive,send)
        return sent[0]['status'],seen
    async def test_chunked_rejected(self):
        self.assertEqual(await self.run_case([b'12345',b'6789']),(413,[]))
    async def test_boundary(self):
        status,seen=await self.run_case([b'1234',b'5678']); self.assertEqual(status,200); self.assertEqual(seen[0]['body'],b'12345678')
    async def test_empty(self):
        self.assertEqual((await self.run_case([b'']))[0],200)
