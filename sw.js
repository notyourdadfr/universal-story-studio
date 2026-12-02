const prefix='story-studio:'+self.registration.scope+':';
const cacheName=prefix+'phase4-1';
const paths=['./','index.html','manifest.webmanifest','studio-icon.svg','studio/visual.mjs','studio/rig-editor.mjs','studio/sample.mjs','engine/core.mjs','engine/alignment.mjs','engine/project.mjs','engine/rig.mjs','engine/mixer.mjs','engine/director.mjs','engine/storage.mjs','engine/offline.mjs','sample/dialogue.wav','vendor/mediabunny.min.mjs','vendor/aac.min.mjs'];
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(paths))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return;
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  return await cache.match(event.request,{ignoreSearch:true})||fetch(event.request);
 })());
});
