/* ICTUS CORDIS – offline: aplikacija se otvara odmah iz spremljene kopije, a nova verzija se preuzme u pozadini. */
const V='375sw3';
const SHELL='ic-shell-v1',RT='ic-rt-v1';
const FILES=['./','./index.html','./k.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==SHELL&&k!==RT).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function hdrVer(r){try{const t=await r.clone().text();const m=t.match(/data-build="([^"]+)"/);return m?m[1]:''}catch(e){return ''}}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const u=new URL(req.url);
  if(/script\.google(usercontent)?\.com$/.test(u.hostname))return; /* most – nikad iz spremljene kopije */
  if(u.origin===location.origin){
    if(/\/(app|go)\.html$/.test(u.pathname))return; /* pomoćne stranice za otvaranje – uvijek s mreže */
    const nav=req.mode==='navigate'||/\/(index\.html)?$/.test(u.pathname);
    const isK=/\/k\.html$/.test(u.pathname);const key=isK?'./k.html':(nav?'./index.html':req);
    e.respondWith(caches.open(SHELL).then(async c=>{
      const hit=await c.match(key,{ignoreSearch:true});const old=hit&&nav&&!isK?hit.clone():null; /* kopija za usporedbu – hit se troši čim ga stranica dobije */
      const net=fetch(req,{cache:'no-cache'}).then(async r=>{if(r&&r.ok){
          if(old){const a=await hdrVer(old),b=await hdrVer(r);await c.put(key,r.clone());if(a&&b&&a!==b){const cl=await self.clients.matchAll();cl.forEach(x=>x.postMessage({t:'nova',v:b}))}}
          else await c.put(key,r.clone())}return r});
      if(hit){e.waitUntil(net.catch(()=>{}));return hit}
      return net.catch(()=>c.match(isK?'./k.html':'./index.html'))}));
    return}
  if(/(fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare)\.com$/.test(u.hostname)){
    e.respondWith(caches.open(RT).then(async c=>{const hit=await c.match(req);if(hit)return hit;const r=await fetch(req);if(r&&(r.ok||r.type==='opaque'))c.put(req,r.clone());return r}))}
});
