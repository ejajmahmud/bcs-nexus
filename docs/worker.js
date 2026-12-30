// Each cache contains one complete, self-consistent study edition.
const version='nexus-public-170e9dd14af3c3'
const assets=["LUCIDE-LICENSE.txt","annual.png","app.css","app.js","bank.js","bengali-license.txt","bengali.woff2","checks.js","icons.js","index.html","latin-license.txt","latin.woff2","nexus-192.png","nexus-512.png","offline.js","plan.js","previous.js","reader.js","review.js","samir.ttf","site.webmanifest","sittings-ui.js","sittings.js","studio.css","studio.png","study-pack.js","study.html","study.js","coverage.csv"]
const figures="https://raw.githubusercontent.com/SangbitDas/bcs-dataset/554ae8c8bed2c9bf650345dc7b1794a45bcdcb86/images/"
const scoped=path=>new URL(path,self.registration.scope).href
const known=new Set(assets.map(scoped))
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(version).then(cache=>cache.addAll(
    assets.map(file=>new Request(scoped(file), {cache:'reload'}))
  )).then(()=>self.skipWaiting()))
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const k of await caches.keys()){
      if(k.startsWith('nexus-public-')&&k!==version)await caches.delete(k)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch',event=>{
  const r=event.request
  if(r.method!=='GET')return
  const url=new URL(r.url)
  if(r.destination==='image' && url.href.startsWith(scoped('facsimiles/'))){
    event.respondWith(caches.match(r).then(hit=>hit||Response.error()))
    return
  }
  if(figures && r.destination==='image' && url.href.startsWith(figures)){
    event.respondWith(caches.match(r).then(hit=>hit||fetch(r)))
    return
  }
  url.search=''
  if(url.href===self.registration.scope)url.pathname+='index.html'
  if(!known.has(url.href))return
  event.respondWith(caches.open(version).then(async cache=>
    (await cache.match(url.href))||fetch(r)))
})
