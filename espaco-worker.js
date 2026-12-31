// Optional offline shell. Only a fixed list of same-origin static resources, with exact queries.
// Never cache a user document, an API response, an authenticated URL or any payment route.
const cacheName='tb-espaco-static-v658-18';
const shell=['/espaco.html','/espaco.webmanifest','/assets/hub.css','/assets/flourish.svg','/assets/workspace.css',
 '/assets/workspace.js?v=658','/assets/portal.js?v=658','/assets/workspace-core.js','/assets/workspace-store.js',
 '/assets/workspace-reader.js','/assets/photos.js','/assets/photos.css','/assets/workspace-info.js','/assets/workspace-translate.js',
 '/assets/i18n.js','/assets/file-safety.js','/assets/local.js','/assets/document-hints.js',
 '/assets/metric-source.js','/assets/mark-v51.svg','/assets/logo-v51.png','/assets/folder-v6.webp',
 '/assets/app-v6-192.png','/assets/app-v6-512.png','/assets/winter-v568.js?v=571',
 '/assets/winter-v568.css?v=571','/assets/snowfall.svg','/assets/snowbank.svg','/assets/winter-hat-v568.svg?v=569',
 '/assets/lights-573.svg','/assets/holly-573.svg','/assets/starlight-575.svg'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await cache.addAll(shell.map(x=>new Request(x,{cache:'reload',redirect:'error'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key!==cacheName&&key.startsWith('tb-espaco-static-'))await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==self.location.origin||!shell.includes(u.pathname+u.search))return;
 event.respondWith((async()=>{
  try{
   const response=await fetch(req);
   if(response.ok&&!response.redirected&&await caches.has(cacheName)){
    const copy=response.clone();
    try{const c=await caches.open(cacheName);await c.put(req,copy)}catch{}
   }
   return response;
  }catch{
   const c=await caches.open(cacheName);
   return await c.match(req)||Response.error();
  }
 })());
});
