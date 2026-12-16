// Raporlar: the page itself is always fetched fresh when online, the saved copy is used offline.
const C='raporlar-v3';
const FILES=['./','index.html','manifest.json','tr.ttf','tb.ttf','logo.jpg','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin!==location.origin)return;
  const page=r.mode==='navigate'||/\/(index\.html)?$/.test(u.pathname);
  if(page){
    const net=fetch(r.url,{cache:'no-store'});
    const save=net.then(res=>{if(!res.ok)return null;const cp=res.clone();return caches.open(C).then(c=>c.put('./',cp))}).catch(()=>null);
    e.waitUntil(save);
    const saved=()=>caches.match('./').then(h=>h||caches.match('index.html'));
    e.respondWith(new Promise(resolve=>{
      let done=false;
      const finish=res=>{if(!done&&res){done=true;resolve(res)}};
      const t=setTimeout(()=>saved().then(finish),4000);
      net.then(res=>{clearTimeout(t);if(res.ok)finish(res);else saved().then(h=>finish(h||res))},
               ()=>{clearTimeout(t);saved().then(h=>finish(h||Response.error()))});
    }));
    return;
  }
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(h=>h||fetch(r).then(res=>{
    if(res.ok){const cp=res.clone();e.waitUntil(caches.open(C).then(c=>c.put(r,cp)))}
    return res;
  })));
});
