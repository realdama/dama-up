/* Prova di recupero con archivio temporaneo e dati fittizi. */
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { setTimeout as pausa } from 'node:timers/promises';

test('Il recupero vale una volta anche dopo un riavvio e non cambia i dati', async () => {
  const archivio = mkdtempSync(join(tmpdir(), 'prova-recupero-'));
  const porta = randomInt(22000, 54000), base = 'http://127.0.0.1:' + porta;
  const sha = x => createHash('sha256').update(x).digest('hex');
  const codice = randomBytes(4).toString('hex').toUpperCase(), nuovo = '715382';
  const env = { PORT: String(porta), DATA_DIR: archivio, DAMA_PIN_HASH: sha('382613'), DAMA_RECUPERO_HASH: sha(codice) };
  let s, log = '';
  async function avvia() {
    s = spawn(process.execPath, ['server.js'], { cwd: join(import.meta.dirname, '..'), env });
    for (const canale of [s.stdout, s.stderr]) canale.on('data', b => { log += b; });
    for (let i=0;i<140;i++) {
      if (await fetch(base+'/health').then(r=>r.ok).catch(()=>false)) return;
      await pausa(100);
    }
    throw Error('Avvio non riuscito');
  }
  async function ferma() { if (s && s.exitCode === null && !s.killed) { const fine = once(s,'exit'); s.kill(); await fine; } }
  async function post(via, dati, token) {
    const r = await fetch(base+'/api/'+via, { method:'POST', headers:{ 'Content-Type':'application/json', ...(token && { Authorization:'Bearer '+token }) }, body:JSON.stringify(dati) });
    return { stato:r.status, ...await r.json() };
  }
  const cambia = () => post('insieme/nuovo', { codice, segreto:nuovo });
  try {
    await avvia();
    const prima = await post('entra',{pin:'382613'}); assert.ok(prima.token);
    const dati = await post('sinc',{dopo:0,cambi:[]},prima.token);
    assert.equal((await cambia()).uid,'capo');
    assert.equal((await post('sinc',{dopo:0,cambi:[]},prima.token)).stato,401);
    assert.equal((await cambia()).stato,401);
    await ferma(); await avvia();
    assert.equal((await cambia()).stato,401);
    const dopo = await post('entra',{pin:nuovo}); assert.ok(dopo.token);
    const ora = await post('sinc',{dopo:0,cambi:[]},dopo.token);
    assert.equal(ora.ruolo,'capo'); assert.deepEqual(ora.righe,dati.righe);
    assert.ok(!log.includes(codice) && !log.includes(sha(codice)));
  } finally { await ferma(); rmSync(archivio,{recursive:true,force:true}); }
});
