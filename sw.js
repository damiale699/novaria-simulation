// NOVARIA PWA service worker — road-network simulation release.
// v9 invalidates the previous shell after the road-graph engine update.
// Keep the shell available offline, but never pin application code to an old cache.
const CACHE="novaria-pwa-v9";
const CORE=["./","./manifest.webmanifest","./icon.svg","./city/index.html","./city/app.js","./city/engine.js","./city/renderer.js"];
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
 const url=new URL(request.url);
 const isAppAsset=/\.(html|js|css|webmanifest)$/.test(url.pathname)||url.pathname.endsWith("/");
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  if(isAppAsset){
   try{
    const response=await fetch(new Request(request,{cache:"no-store"}));
    if(response.ok)await cache.put(request,response.clone());
    return response;
   }catch(error){return (await cache.match(request))|| (await cache.match("./"))||Response.error()}
  }
  const cached=await cache.match(request);
  if(cached)return cached;
  try{const response=await fetch(request);if(response.ok)await cache.put(request,response.clone());return response}
  catch(error){return Response.error()}
 })());
});
