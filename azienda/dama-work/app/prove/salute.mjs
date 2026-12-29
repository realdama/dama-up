// Node 24, solo su un archivio temporaneo. Prova insieme /health, il vecchio indirizzo e un guasto di lettura.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createServer } from 'node:net';
import { stripTypeScriptTypes } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { runInNewContext } from 'node:vm';
import path from 'node:path';
const porta = createServer();
porta.listen(0, '127.0.0.1'); await once(porta,'listening');
const n = porta.address().port;
porta.close(); await once(porta,'close');
const dir = mkdtempSync(path.join(tmpdir(), 'work-salute-'));
const url = 'http://127.0.0.1:' + n;
const server = spawn(process.execPath,['server.js'], { cwd:new URL('../',import.meta.url), env:{ PATH:process.env.PATH, DATA_DIR:dir, PORT:String(n) }, stdio:['ignore','ignore','inherit'] });
try {
  let pronto = false;
  for(let i=0;i<100 && !pronto;i++){
    try { pronto = (await fetch(url+'/health')).ok; }
    catch { await new Promise(r=>setTimeout(r,100)); }
  }
  assert.ok(pronto);
  const salute = await (await fetch(url+'/health')).json();
  assert.equal(salute.syncSeconds, 10); assert.equal(salute.app, 'Dama Work');
  let funzione, controllo = () => fetch(url+'/health');
  const codice = readFileSync(new URL('../../vecchio-indirizzo.tsx', import.meta.url),'utf8');
  const richieste = [];
  runInNewContext(stripTypeScriptTypes(codice),{
    URL, Response, AbortSignal, console:{log(){}}, Bun:{env:{},serve(x){funzione=x.fetch}},
    fetch:async (u,o)=>{ richieste.push([u,o]); return controllo(); }
  });
  const ore = via=>funzione(new Request('https://esempio.invalid'+via, {headers:{'X-Prova':'locale'}}));
  assert.equal((await ore('/api/sinc')).status,410);
  assert.match(await (await ore('/')).text(), /Apri Dama Work/);
  assert.equal(richieste.length,0);
  const verifica = async ok=>{
    const risposta = await ore('/health?prova=1');
    assert.equal(risposta.status, ok ? 200 : 503);
    assert.equal(risposta.headers.get('cache-control'),'no-store');
    assert.deepEqual(await risposta.json(), {app:'Dama Work',ok,archivio:ok,cloud:ok});
    const [u,o] = richieste.at(-1);
    assert.equal(u,'https://dama-work-production.up.railway.app/health');
    assert.equal(o.headers,undefined); assert.equal(o.redirect,'error');
  };
  await verifica(true);
  const db = new DatabaseSync(path.join(dir,'damawork.sqlite'));
  // Nessun dato di lavoro. Rimuovi e ripristina solo la chiave di test.
  const epoca = db.prepare("SELECT v FROM meta WHERE k='epoca'").get().v;
  db.exec("DELETE FROM meta WHERE k='epoca'");
  const guasto = await fetch(url+'/health');
  assert.equal(guasto.status,503); assert.equal((await guasto.json()).cloud,false);
  await verifica(false);
  db.prepare("INSERT INTO meta(k,v) VALUES('epoca',?)").run(epoca);
  await verifica(true);
  db.close();
  for(const replica of [()=>new Response('ok'),()=>Response.json({ok:true}),()=>Response.json({ok:true,cloud:false,archivio:true}),()=>{throw Error('offline')}]) {
    controllo = replica;
    await verifica(false);
  }
  console.log('Work e Ore · archivio vuoto, guasto, ripristino, rete e migrazione OK');
} finally {
  if(server.exitCode===null && server.signalCode===null){server.kill(); await once(server,'exit');}
  rmSync(dir,{recursive:true,force:true});
}
