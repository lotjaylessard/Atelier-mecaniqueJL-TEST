// Retire the legacy cache-first worker. Garage data and browser storage are untouched.
self.addEventListener("install",event=>{event.waitUntil(self.skipWaiting());});
self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    await caches.delete("garage-v2-cache-v1");
    await self.clients.claim();
    await self.registration.unregister();
  })());
});
// No fetch handler: normal browser/network caching applies.
