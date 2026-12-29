// node prove/sync-offline.mjs · usa le funzioni reali della pagina con rete e memoria simulate.
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const sorgente = html.slice(html.indexOf("const APP_VERSION="), html.indexOf("function onRemote("));
const vuoto = () => {};
function dispositivo(disco = new Map()) {
  const utente = { id:"prova", nome:"Prova" };
  disco.set("dg.token","locale"); disco.set("dg.user",JSON.stringify(utente));
  let n=0;
  const contesto = {
    AbortController, setTimeout:(f,ms)=>ms===20000?setTimeout(f,50):0, clearTimeout,
    navigator:{onLine:false}, document:{addEventListener:vuoto}, window:{addEventListener:vuoto},
    localStorage:{getItem:k=>disco.get(k),setItem:(k,v)=>disco.set(k,v)},
    healthLog:[], newVer:null, uid:()=>"k"+(++n), nowStamp:()=>new Date().toISOString(),
    setCloud:s=>{contesto.CL.state=s}, render:vuoto, paintPres:vuoto, onRemote:vuoto, scheduleRender:vuoto,
    toast:vuoto, migraLocale:vuoto, esci:()=>assert.fail("Sessione valida")
  };
  runInNewContext(sorgente+"\nObject.assign(this,{CL,S,AUTH,save,syncNow,mirrorNow})",contesto);
  return contesto;
}
const dati = new Map(), a = dispositivo(dati);
a.save("animali",{id:"a",nome:"Prova"});
await a.syncNow(); assert.equal(a.CL.state,"off");
const b = dispositivo(dati);
assert.equal(b.S.animali.a.nome,"Prova");assert.equal(b.CL.pending.length,1);
b.navigator.onLine=true;
const chiave=b.CL.pending[0].k;
const replica={now:Date.now(),epoch:"prima",seq:2,reset:true,more:false,docs:[],ok:[chiave],bad:[]};
for(const x of [null,{}, {...replica,ok:[]}, {...replica,ok:["altro"]}, {...replica,bad:[chiave]}, {...replica,docs:[null]}, {...replica,seq:-1}]) {
  b.fetch=async()=>Response.json(x); await b.syncNow();
  assert.equal(b.CL.state,"err"); assert.equal(b.CL.seq,0); assert.equal(b.CL.pending[0].k,chiave);
  assert.equal(JSON.parse(dati.get("dg.cloud.v2")).pending.length,1);
}
for (const rete of [async()=>new Response("<html>rete</html>"),async()=>new Response("",{status:503}),
    (_,opt)=>new Promise((_,no)=>opt.signal.addEventListener("abort",()=>no(Error("timeout"))))]) {
  b.fetch=rete; await b.syncNow(); assert.equal(b.CL.busy,false); assert.equal(b.CL.pending.length,1); assert.equal(b.CL.state,"err");
}
b.fetch=async()=>{b.AUTH.token="seconda";return Response.json(replica)};
await b.syncNow(); assert.equal(b.CL.pending.length,1); assert.equal(b.CL.seq,0);
let n=0;
b.fetch=async(_,opt)=>{
  const body=JSON.parse(opt.body);assert.equal(body.changes.length,1);
  if(!n++) {
    assert.equal(body.changes[0].k,chiave);
    b.save("animali",{id:"b",nome:"Secondo"});
    return Response.json({...replica,docs:[{c:"animali",id:"a",v:{nome:"Prova"}}]});
  }
  assert.equal(b.S.animali.b.nome,"Secondo"); assert.equal(body.since,2);
  return Response.json({...replica,seq:3,reset:false,ok:[body.changes[0].k],docs:[{c:"animali",id:"b",v:{nome:"Secondo"}}]});
};
await b.syncNow(); assert.equal(n,2); assert.equal(b.CL.state,"ok"); assert.equal(b.CL.seq,3);
assert.equal(b.CL.pending.length,0); assert.equal(b.S.animali.a.nome,"Prova");assert.equal(b.S.animali.b.nome,"Secondo");
b.mirrorNow(); assert.equal(dispositivo(dati).CL.pending.length,0);
console.log("Zampa · offline, riapertura, conferme parziali, timeout, cambio sessione e riallineamento OK");
