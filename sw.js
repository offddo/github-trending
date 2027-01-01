const prefix='github-trending-pwa-';
const version=prefix+'v16';
const core=[
  "./",
  "./index.html",
  "./manifest.json?v=20270102-ui1",
  "./icons/app.svg?v=20270102-ui1",
  "./icons/app-192.png?v=20270102-ui1",
  "./trending.css?v=20270102-ui1",
  "./ai-client.js?v=20270102a",
  "./trending.js?v=20270102-ui1",
  "./suite.css?v=20270102-ui1",
  "./suite.js?v=20270102-ui1",
  "./icons/app-512.png?v=20270102-ui1"
];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(version);
  await cache.addAll(core.map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()){
    if(key.startsWith(prefix)&&key!==version)await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||!request.url.startsWith(self.registration.scope))return;
  event.respondWith((async()=>{
    const cache=await caches.open(version);
    try{
      const response=await fetch(request);
      if(response.ok)await cache.put(request,response.clone()).catch(()=>{});
      return response;
    }catch(error){
      const saved=await cache.match(request);
      if(saved)return saved;
      if(request.mode==='navigate')return cache.match('./index.html');
      throw error;
    }
  })());
});
