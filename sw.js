// 一度開けば、通信がなくてもアプリとBGMを使えるようにする
const V='travelsleep-1';
const APP=['./','index.html','routes.js','japan.js','manifest.json','scenes.js','scene-train-n.pak','scene-air-n.pak','scene-bus-n.pak','scene-ship-n.pak','scene-bed-n.pak','map.js','icon-180.png','icon-192.png','icon-512.png'];
const SKY=["scene-train-a.pak","scene-air-a.pak","scene-bus-a.pak","scene-ship-a.pak","scene-bed-a.pak","scene-train-d.pak","scene-air-d.pak","scene-bus-d.pak","scene-ship-d.pak","scene-bed-d.pak","scene-train-e.pak","scene-air-e.pak","scene-bus-e.pak","scene-ship-e.pak","scene-bed-e.pak"];
const BGM=['night','window','snow','star','noon','dawn'].map(n=>`bgm-${n}.mp3`).concat(['rain','nwr','storm','wave','river','gale','fire','bug','camp','bird','train','boat','heart','piano','box','harp','guitar','koto','kalimba','pad','bowl','appd','appn','env-train','env-air','env-bus','env-ship','env-bed','env-horn','env-whistle2','env-ship-d','env-bed-d'].map(n=>`snd-${n}.mp3`));
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(APP).then(()=>Promise.all(['map-jp.json','map-osm.json'].concat(SKY).map(u=>c.add(u).catch(()=>{}))))))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('travelsleep-')&&x!==V).map(x=>caches.delete(x)))).then(()=>caches.open(V)).then(c=>c.keys().then(k=>Promise.all(k.filter(r=>/\/art\//.test(r.url)).map(r=>c.delete(r))))).then(()=>clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='bgm')e.waitUntil(caches.open(V).then(async c=>{for(const b of BGM)if(!await c.match(b))await c.add(b).catch(()=>{});for(const w of await clients.matchAll())w.postMessage({bgm:(await Promise.all(BGM.map(b=>c.match(b)))).filter(Boolean).length})}))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url),font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);if(e.request.method!=='GET'||u.origin!==location.origin&&!font)return;
  const keep=q=>{if(q.status===200){const d=q.clone();e.waitUntil(caches.open(V).then(c=>c.put(e.request,d)))}return q};
  // BGMと書体は保存済みを優先、画面は新しいものを優先
  if(font||u.pathname.endsWith('.mp3'))e.respondWith(caches.match(e.request).then(c=>c||fetch(e.request).then(keep)));
  else e.respondWith(fetch(e.request).then(keep).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(c=>c||caches.match('./'))));
});
