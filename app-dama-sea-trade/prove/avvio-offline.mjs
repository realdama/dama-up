// Contratto di avvio offline. Nessun servizio, browser o account esterno.
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
const codice=readFileSync(new URL(existsSync(new URL('../sw.js',import.meta.url))?'../sw.js':'../public/sw.js',import.meta.url),'utf8')
  .replaceAll('__VERSIONE__','v123').replaceAll('__VERSION__','v123').replaceAll('__FILE__','["/js/app.js"]');
const origine='https://esempio.invalid';
const eventi={},salvati=new Map(), chiave=r=>typeof r==='string'?r:r.url.slice(origine.length);
const inserisci = r=>salvati.set(chiave(r),new Response(chiave(r)==='/'?'pagina originale':'risorsa'));
const cache={add:async r=>inserisci(r),addAll:async l=>l.forEach(inserisci),match:async r=>salvati.get(chiave(r))?.clone(),put:async(r,x)=>salvati.set(chiave(r),x)};
let rete,installato=false;
runInNewContext(codice, { Response, URL, setTimeout, clearTimeout, location:{origin:origine}, fetch:r=>rete(r), 
  Request:class {constructor(u){this.url=origine+u;}}, caches:{open:async()=>cache,match:cache.match},
  self:{addEventListener:(k,f)=>eventi[k]=f,skipWaiting:()=>{installato=true;}} });
const installa=()=>new Promise((resolve,reject)=>eventi.install({waitUntil:p=>p.then(resolve,reject)}));
const apri=async path=>{
  let risposta;
  eventi.fetch({request:{url:origine+path,method:'GET',mode:'navigate',headers:new Headers()},respondWith:r=>risposta=r});
  return risposta;
};
const aggiungi=cache.addAll;
cache.addAll=async()=>{throw Error('script non disponibile')};
await assert.rejects(installa,/script non disponibile/); assert.equal(installato,false);
cache.addAll=aggiungi;await installa();assert.equal(installato,true);
assert.ok(salvati.has('/'));assert.ok([...salvati.keys()].some(k=>k.includes('.js')));
if(codice.includes('dg-media')) assert.ok(salvati.has('/public/listino-zampa.webp?v=lime1'));
if(codice.includes('alfanauti-foto')) assert.ok(salvati.has('/manifest.json?v=v123'));
rete=async()=>new Response('foto',{headers:{'Content-Type':'image/png'}});
await apri('/img/foto.png'); assert.equal(await (await apri('/')).text(),'pagina originale');
rete=async()=>new Response('nuova',{headers:{'Content-Type':'text/html'}});
assert.equal(await (await apri('/')).text(),'nuova');
// Una risposta HTML o un errore non devono finire tra le foto.
const foto='/pesci/palombo-stellato.webp';
await apri(foto); assert.equal(salvati.has(foto),false);
rete=async()=>new Response('foto corretta',{headers:{'Content-Type':'image/webp'}});
await apri(foto);
assert.ok(salvati.has(foto));
const put=cache.put;cache.put=async()=>{throw Error('spazio esaurito')};
assert.equal(await (await apri('/pesci/altra.webp')).text(),'foto corretta');
assert.equal(salvati.has('/pesci/altra.webp'),false);
cache.put=put;
rete=async()=>new Response('errore',{status:503});
assert.equal(await (await apri('/')).text(),'pagina originale');
rete=async()=>{throw Error('offline')};
assert.equal(await (await apri(foto)).text(),'foto corretta');
for(const via of ['/','/?v=test','/index.html']) assert.equal(await (await apri(via)).text(),'pagina originale');
for(const via of ['/api/sinc','/health','/sw.js']) assert.equal(await apri(via),undefined);
console.log('Avvio offline · installazione interrotta, foto, aggiornamento, 503 e assenza di rete OK');
