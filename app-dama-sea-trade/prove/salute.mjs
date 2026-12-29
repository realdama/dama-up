// Prova su un database temporaneo. Nessun accesso all'archivio online.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createServer } from 'node:net';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as pausa } from 'node:timers/promises';
import { join } from 'node:path';
import { PASSO_CLOUD } from '../public/js/intervallo.js';
const p = createServer();
p.listen(0, '127.0.0.1'); await once(p, 'listening');
const n = String(p.address().port);
p.close(); await once(p, 'close');
const dir = mkdtempSync(join(tmpdir(), 'ds-prova-'));
const url = 'http://127.0.0.1:' + n + '/health';
const server = spawn(process.execPath,['server.js'], { cwd:new URL('../',import.meta.url),
  env:{ PATH:process.env.PATH, DATA_DIR:dir, PORT:n }, stdio:['ignore','ignore','inherit'] });
let db;
try {
  for(let i=0;i<140;i++) {
    if(await fetch(url).then(r=>r.ok,()=>false)) break;
    await pausa(100);
  }
  async function verifica(ok) {
    const esito = await fetch(url);
    assert.equal(esito.status, ok ? 200 : 503);
    assert.equal(esito.headers.get('cache-control'), 'no-store');
    const d = await esito.json();
    assert.equal(d.app,'Dama Sea Trade');
    assert.equal(d.syncSeconds, PASSO_CLOUD / 1000);
    assert.equal(d.syncSeconds,10);
    for(const k of ['ok','cloud','archivio']) assert.equal(d[k],ok,k);
    assert.deepEqual(Object.keys(d).sort(), ['ok','app','release','versione','avviato','archivio','cloud','syncSeconds','errori24h','copie','ultimaCopia'].sort());
    return d;
  }
  await verifica(true);
  db = new DatabaseSync(join(dir,'seatrade.sqlite'));
  const seq = db.prepare("UPDATE meta SET v=? WHERE k='seq'");
  seq.run('dato non valido'); await verifica(false); seq.run('0'); await verifica(true);
  db.exec("INSERT INTO voci(tipo,id,scheda,quando,seq) VALUES('mare','prova','nota',0,1)");
  await verifica(false); seq.run('1'); await verifica(true);
  renameSync(join(dir,'copie'),join(dir,'altrove'));
  assert.equal((await verifica(true)).copie, null);
  db.exec("DELETE FROM meta WHERE k='epoca'"); await verifica(false);
  console.log('Sea Trade · lettura, disallineamento, guasto, ripristino, copie e intervallo OK');
} finally {
  db?.close();
  if(server.exitCode===null && server.signalCode===null){server.kill(); await once(server,'exit');}
  rmSync(dir,{recursive:true,force:true});
}
