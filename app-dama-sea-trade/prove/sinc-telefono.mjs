// Node 24, senza rete. Usa lo stesso modulo del telefono e un orologio controllato.
import assert from 'node:assert/strict';
globalThis.addEventListener = () => {};
globalThis.document = { hidden:false, addEventListener() {} };
globalThis.localStorage = { getItem(){return null;}, setItem(){} };
const { D, sinc, PASSO_CLOUD } = await import('../public/js/dati.js');
const prima = { fetch, setTimeout, clearTimeout, ora:Date.now };
let adesso = 10_000, prossimo = 0, rete, invii = [];
Date.now = () => adesso;
globalThis.setTimeout = (f,ms) => { if(f===sinc) prossimo=ms; return 1; };
globalThis.clearTimeout = () => {};
globalThis.fetch = async (via,opzioni) => {
  if(via==='/api/eventi') return new Response(null,{status:204});
  assert.equal(via,'/api/sinc');
  const {cambi,dopo,epoca} = JSON.parse(opzioni.body);
  adesso+=325; invii.push(cambi.length);
  return Response.json(rete({adesso,seq:7,epoca:'prova',da:epoca==='prova'?dopo:0,altro:false,righe:[],fatti:cambi.map(c=>c.op),rifiutati:[],ruolo:'capo',conPin:[],nomi:{}}));
};
try {
  assert.equal(PASSO_CLOUD,10_000);
  D.token='locale';
  for(let i=0;i<401;i++) D.coda.push({tipo:'chat',id:'id'+i,op:'op'+i,val:{testo:'prova'}});
  for(const difetto of [r=>({...r,righe:null}),r=>({...r,righe:[['tipo-inesistente','a',{}]]}),
      r=>({...r,righe:[['chat','a']]}),r=>({...r,da:5}),r=>({...r,altro:true}),r=>({...r,nomi:null}),
      r=>({...r,fatti:r.fatti.slice(1)}),r=>({...r,fatti:[...r.fatti,'estranea']})]) {
    rete=difetto; await sinc(); assert.equal(D.coda.length,401); assert.equal(D.seq,0); assert.notEqual(D.stato,'ok');
  }
  rete=r=>r; invii=[];
  await sinc(); assert.equal(D.coda.length,1); assert.equal(prossimo,50);
  await sinc(); assert.equal(D.coda.length,0); assert.deepEqual(invii,[400,1]); assert.equal(D.seq,7);
  assert.equal(prossimo,9675); assert.equal(D.stato,'ok');
  rete=r=>({...r,seq:1});
  await sinc(); assert.equal(D.seq,7); assert.equal(D.stato,'errore');
  rete=r=>r;
  document.hidden=true; await sinc(); assert.equal(prossimo,60_000);
  console.log('Sincronizzazione · 401 modifiche, conferme incomplete e intervalli primo piano/sfondo OK');
} finally {
  Date.now=prima.ora; globalThis.fetch=prima.fetch; globalThis.setTimeout=prima.setTimeout; globalThis.clearTimeout=prima.clearTimeout;
}
