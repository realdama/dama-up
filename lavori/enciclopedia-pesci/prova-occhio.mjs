// Node 24. Eseguire dopo genera.py. Nessuna chiamata a servizi esterni.
import { strict as assert } from 'node:assert';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { PESCI } from './uscita/catalogo.js';
import * as schede from './uscita/schede.js';

const sapere = { PESCI, ...schede };
test('Catalogo e schede si importano insieme', () => {
  assert.equal(PESCI.length, 173);
  assert.deepEqual(new Set(PESCI.map(p => p.k)), new Set(Object.keys(schede.SCHEDE)));
  assert.equal(schede.PRODOTTI.length, 24);
  assert.equal(schede.FESTE.length, 16);
  assert.equal(schede.QUALITA.length, 7);
  assert.equal(schede.DIFETTI.length, 29);
});

if (process.argv[2]) {
  const chiamate = [];
  const risultato = { specie: [{ chiave: 'alici', nome: 'Alici' }, { chiave: 'inventata', nome: 'Da verificare' }] };
  const risposta = JSON.stringify(risultato);
  const simulaFetch = async (url, opts) => {
    const { pathname, host } = new URL(url);
    const corpo = JSON.parse(opts.body);
    chiamate.push(host);
    if (host === 'openai.invalid' && pathname === '/chat/completions') {
      assert(corpo.messages[0].content.includes('Engraulis encrasicolus'));
      return Response.json({ error: { message: 'Prova limite' } }, { status: 429 });
    }
    assert.equal(host, 'gemini.invalid');
    assert.match(pathname, /:generateContent$/);
    assert(corpo.systemInstruction.parts[0].text.includes('Huso huso'));
    assert(!corpo.contents[0].parts.at(-1).text.includes('inventata'));
    return Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: risposta }] } }] });
  };
  Object.assign(process.env, {
    OPENAI_BASE_URL: 'https://openai.invalid', GEMINI_BASE_URL: 'https://gemini.invalid',
    OPENAI_MODELLO: 'prova', GEMINI_MODELLO: 'prova', CLAUDE_MODELLO: 'prova',
  });
  const finto = 'export default class Anthropic { beta = { messages: { create: async () => ({ stop_reason: "end_turn", content: [{ type: "text", text: ' + JSON.stringify(risposta) + ' }] }) } } }';
  const hook = registerHooks({
    resolve(spec, ctx, next) {
      if (spec === '@anthropic-ai/sdk') return { url: 'data:text/javascript,' + encodeURIComponent(finto), shortCircuit: true };
      return next(spec, ctx);
    }
  });
  const { occhio, istruzioni } = await import(pathToFileURL(resolve(process.argv[2])).href);
  hook.deregister();

  const crea = () => {
    const memoria = new Map();
    const meta = (k, v) => v === undefined ? memoria.get(k) : memoria.set(k, v);
    return occhio({ meta, sapere });
  };
  const richiesta = { foto: ['dGVzdA=='], ipotesi: ['alici', 'inventata'] };
  test('Il modulo riceve tutte le specie e rimane spento senza chiavi', async () => {
    const testo = istruzioni(sapere);
    for (const p of PESCI) assert(testo.includes(p.k + ' = ' + p.nome + ', ' + p.latino));
    const o = crea();
    assert.equal(o.pronto(), false);
    await assert.rejects(o.guarda(richiesta), { stato: 409 });
    assert.equal(chiamate.length, 0);
  });
  test('Risposta Claude simulata e rimozione delle chiavi di specie sconosciute', async () => {
    const o = crea();
    const k = 'sk-ant-' + 'prova'.repeat(6);
    await o.scrivi('claude', k);
    assert(!JSON.stringify(o.stato()).includes(k));
    const r = await o.guarda(richiesta);
    assert.equal(r.da, 'Claude');
    assert.deepEqual(r.specie.map(s => s.chiave), ['alici', '']);
    await o.scrivi('claude', null);
    assert.equal(o.pronto(), false);
  });
  test('In caso di 429 simulato risponde il secondo servizio e la pausa è rispettata', async t => {
    t.mock.method(globalThis, 'fetch', simulaFetch);
    const o = crea();
    await o.scrivi('gemini', 'prova'.repeat(6));
    await o.scrivi('openai', 'sk-' + 'prova'.repeat(6));
    assert.equal((await o.guarda(richiesta)).da, 'Gemini');
    assert.equal((await o.guarda(richiesta)).da, 'Gemini');
    assert.deepEqual(chiamate, ['openai.invalid', 'gemini.invalid', 'gemini.invalid']);
  });
}
