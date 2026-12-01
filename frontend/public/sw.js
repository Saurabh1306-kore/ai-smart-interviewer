const CACHE='aisi-public-v46-1';
const PUBLIC=['/offline.html','/manifest.webmanifest','/pwa-icon.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(PUBLIC))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('aisi-public-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==self.location.origin||r.headers.has('Authorization')||r.headers.has('X-Demo-Password'))return;
 if(r.mode==='navigate'){e.respondWith(fetch(r).catch(()=>caches.match('/offline.html')));return;}
 if(PUBLIC.includes(u.pathname)&&!u.search){e.respondWith(caches.match(r).then(v=>v||fetch(r)));return;}
 if(/^\/assets\/[\w.-]+-[\w-]{6,}\.(js|css|woff2|png|svg)$/.test(u.pathname)&&!u.search){e.respondWith(caches.match(r).then(async v=>{if(v)return v;const res=await fetch(r);if(res.ok&&res.type==='basic'&&!/no-store|private/i.test(res.headers.get('Cache-Control')||'')){try{await (await caches.open(CACHE)).put(r,res.clone());}catch{}}return res;}));}
});
