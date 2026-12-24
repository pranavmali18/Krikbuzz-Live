const CACHE='krikbuzz-v2';
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['/','/manifest.webmanifest','/icon.svg'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/')||u.pathname.startsWith('/ws'))return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}return r;}).catch(async()=>await caches.match(e.request)|| (e.request.mode==='navigate'?await caches.match('/'):Response.error())));});
self.addEventListener('push',e=>{let d={title:'Krikbuzz Live',body:'Wicket update'};try{d=e.data.json();}catch{}e.waitUntil(self.registration.showNotification(d.title,{body:d.body,icon:'/icon.svg'}));});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.openWindow('/'));});
