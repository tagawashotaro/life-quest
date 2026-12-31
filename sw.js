const version='lifequest-v21'
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(['./','sync.js','quest.css','quest.js','index.html','world.png','192.png','512.png','app.webmanifest'])).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 if(e.request.mode==='navigate'&&e.request.url.startsWith(self.registration.scope)){
 e.respondWith(fetch(e.request).then(r=>r.ok?r:caches.match('./',{cacheName:version})).catch(()=>caches.match('./',{cacheName:version})))
 }else e.respondWith(caches.match(e.request,{cacheName:version}).then(r=>r||fetch(e.request)))
}
