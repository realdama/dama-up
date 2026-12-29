/* Dama Sea Trade: catalogo, schede e analisi della foto con servizi finti. Nessuna chiamata fuori. Uso: node prove/occhio.mjs */
import { strict as assert } from 'node:assert';
import { registerHooks } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PESCI, SEZ, NON_SA } from '../public/js/catalogo.js';
import * as schede from '../public/js/schede.js';

const sapere = { PESCI, ...schede };
test('Catalogo e schede si importano insieme', () => {
  assert.equal(PESCI.length, 178);
  assert.deepEqual(new Set(PESCI.map(p => p.k)), new Set(Object.keys(schede.SCHEDE)));
  assert.equal(schede.PRODOTTI.length, 26);
  assert.equal(schede.FESTE.length, 16);
  assert.equal(schede.QUALITA.length, 7);
  assert.equal(schede.DIFETTI.length, 29);
});
test('Ogni collegamento tra le pagine porta da qualche parte e ogni foto esiste con il suo autore', () => {
  const k = new Set(PESCI.map(p => p.k)), pr = new Set(schede.PRODOTTI.map(p => p.k)), giu = new URL('../public', import.meta.url).pathname;
  for (const [n, s] of Object.entries(schede.SCHEDE)) { for (const [x] of s.x || []) assert(k.has(x), n + ' > ' + x); assert(s.p ? s.p.every(p => p[1] > 0 && p[1] <= p[2]) : s.preventivo === true || s.e >= 1 && s.e <= 4, n + ' senza prezzo'); assert(s.s.every(m => m >= 1 && m <= 12)); }
  for (const p of schede.PRODOTTI) for (const x of p.sp) assert(k.has(x), p.k + ' > ' + x);
  for (const f of schede.FESTE) for (const [n, sp, q] of f.piatti) { assert(sp.length && sp.every(x => k.has(x)), n); assert(!q || pr.has(q), n + ' > ' + q); }
  for (const p of PESCI) { assert(SEZ.some(([s]) => s === p.sez), p.k); if (p.foto) assert(existsSync(giu + p.foto), p.foto); for (const f of p.foti) { assert(existsSync(giu + f.f), f.f); assert(f.lic && f.chi && (f.oss || p.k === 'tonno-rosso' || (f.info?.fonte.startsWith('https://commons.wikimedia.org/wiki/File:') && f.info.licenza.startsWith('https://creativecommons.org/licenses/') && f.info.titolo)), f.f + ' senza autore'); } }
  assert.equal(PESCI.filter(p => p.foto).length, PESCI.length);
});
test('Il riconoscitore del telefono conosce solo specie del catalogo', () => {
  const t = JSON.parse(readFileSync(new URL('../public/pesce/testa.json', import.meta.url), 'utf8')), k = new Set(PESCI.map(p => p.k));
  assert(t.specie.every(x => k.has(x))); assert.equal(t.specie.length + NON_SA.length, PESCI.length); assert(NON_SA.includes('gambero-rosso'));
});

{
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
  const { occhio, istruzioni } = await import('../occhio.mjs');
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
