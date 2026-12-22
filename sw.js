/* Eden — garde l'app disponible hors connexion. Jamais les données : elles ont leur propre stockage. */
const V='eden-1923cbac90',F=['./','index.html','app.css','config.js','core.js','store.js','app.js','motion.js','cal.js','read.js','study.js','plus.js','messages.js','programme.js','boot.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','vendor/pdf.min.mjs','vendor/pdf.worker.min.mjs','vendor/mammoth.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request))))});
