const key='rusy-1797222247976'
oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(["./","./icon.png","./index.html","./manifest.webmanifest","./assets/index-BlQ1zeX-.js","./assets/index-WvILwqgF.css"])).then(()=>skipWaiting()))
onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('rusy-')&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim()))
onfetch=e=>e.respondWith(caches.open(key).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)))