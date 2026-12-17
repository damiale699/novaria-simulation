// NOVARIA PWA service worker — mobile city simulation v26 — company management release.
const CACHE="novaria-pwa-v26";
const CORE=["./","./manifest.webmanifest","./icon.svg","./city/index.html","./city/renderer-v13.js","./city/engine-v14.js","./city/app-v15.js","./city/style-v4.css"];
self.addEventListener("install",event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await Promise.all(CORE.map(async url=>{try{const response=await fetch(new Request(url,{cache:"reload"}));if(response.ok)await cache.put(url,response)}catch{}}));
  await self.skipWaiting();
 })());
});
self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith("novaria-pwa-")&&key!==CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});
self.addEventListener("message",event=>{if(event.data==="NOVARIA_SKIP_WAITING")self.skipWaiting()});
self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET"||new URL(request.url).origin!==self.location.origin)return;
 const url=new URL(request.url),isAppAsset=/\.(html|js|css|webmanifest)$/.test(url.pathname)||url.pathname.endsWith("/");
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  if(isAppAsset){
   try{const response=await fetch(new Request(request,{cache:"no-store"}));if(response.ok)await cache.put(request,response.clone());return response}
   catch(error){return (await cache.match(request))||(await cache.match(request,{ignoreSearch:true}))||(await cache.match("./"))||Response.error()}
  }
  const cached=await cache.match(request);if(cached)return cached;
  try{const response=await fetch(request);if(response.ok)await cache.put(request,response.clone());return response}catch(error){return Response.error()}
 })());
});