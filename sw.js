// App shell: cache-first. Forecast APIs: network-first, fall back to the last saved forecast when offline.
const SHELL='wing-shell-v1';
const DATA='wing-data-v1';
const FILES=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==SHELL&&k!==DATA).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET')return;
  if(u.hostname.endsWith('open-meteo.com')){
    e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(DATA).then(c=>c.put(e.request,cp))}return r})
      .catch(()=>caches.match(e.request).then(r=>{if(!r)throw new Error('offline');const h=new Headers(r.headers);h.set('x-from-cache','1');return r.blob().then(b=>new Response(b,{status:200,headers:h}))})));
    return;
  }
  if(u.origin===location.origin&&e.request.mode==='navigate'){
    // network-first for the page so updates arrive, cached copy offline
    e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(SHELL).then(c=>c.put('./index.html',cp));return r}).catch(()=>caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{
    if(res.ok&&(u.origin===location.origin||u.hostname==='fonts.gstatic.com'||u.hostname==='fonts.googleapis.com')){const cp=res.clone();caches.open(SHELL).then(c=>c.put(e.request,cp))}
    return res})));
});
