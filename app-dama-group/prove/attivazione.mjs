// node prove/attivazione.mjs · interfaccia reale, rete e telefono simulati
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { randomBytes } from "node:crypto";
globalThis.window = { Gruppo: { riga: () => "" } };
const { entra } = await import("../public/js/viste.js");
const js = readFileSync(new URL("../public/js/app.js", import.meta.url), "utf8");
const comandi = js.slice(js.indexOf("async function fuori()"), js.indexOf("/* ---- comandi"));
const invio = js.slice(js.indexOf('document.addEventListener("submit"'), js.indexOf('document.addEventListener("input"'));
async function scenario(stato, hash = "") {
  const chiamate = [], memoria = [], percorsi = [];
  let submit, pagina, reset = false;
  const ambiente = {
    D: {}, DamaSocial: { esci() {} }, memo: { set: (...d) => memoria.push(d) },
    location: { hash }, history: { replaceState: (...a) => percorsi.push(a) },
    telefono: () => "test", leggi: async () => {}, disegna: () => { pagina = entra(ambiente.porta)[0]; },
    api: async (m, url, dati) => {
      if (m === "GET") { assert.equal(url, "/api/io"); return stato; }
      if (dati.guarda) return { nome: "Utente" };
      chiamate.push([m, url, dati]);
    },
    document: { addEventListener(tipo, f) { if (tipo === "submit") submit = f; } },
    FormData: class { constructor(f) { return Object.entries(f.dati); } },
    $: (k, f) => f ? (k === ".er" ? f.er : f.b) : { replaceChildren() {} }
  };
  runInNewContext("var porta, flusso;" + comandi + invio + ";this.apri=fuori", ambiente);
  await ambiente.apri();
  const spedisci = async (codice, uguali = true, tipo = "attiva") => {
    const pin = String(Math.floor(Math.random() * 900000 + 100000));
    const f = { dataset: { form: tipo }, dati: { codice, pin, pin2: uguali ? pin : "", nome: "Test" },
      b: { innerHTML: "Entra", isConnected: true }, er: {}, querySelectorAll: () => [],
      reset() { reset = true; } };
    await submit({ target: f, preventDefault() {} });
    return f.er.textContent;
  };
  return { pagina, spedisci, chiamate, memoria, percorsi, pulito: () => reset };
}
const segno = () => randomBytes(10).toString("hex");
const c = segno();
const s = await scenario({ nuova: true, attiva: true });
assert.match(s.pagina, /type="password" name="codice"/);
assert.match(s.pagina, /method="post"/);
assert.match(await s.spedisci("breve"), /completo/);
assert.match(await s.spedisci(c, false), /diversi/);
assert.equal(s.chiamate.length, 0);
assert.equal(await s.spedisci(" " + c + " "), "");
assert.equal(s.chiamate.length, 1);
assert.deepEqual(s.chiamate[0].slice(0, 2), ["POST", "/api/attiva"]);
assert.equal(s.chiamate[0][2].codice, c);
assert.equal(s.pulito(), true);
assert.ok(!JSON.stringify([s.memoria, s.percorsi, s.pagina]).includes(c));
const attesa = await scenario({ nuova: true, attiva: false });
assert.doesNotMatch(attesa.pagina, /data-form="attiva"/);
const esistente = await scenario({ nuova: false, attiva: true });
assert.match(esistente.pagina, /data-form="entra"/);
assert.doesNotMatch(esistente.pagina, /name="codice"/);
for (const tipo of ["invito", "attiva"]) {
  const token = segno();
  const link = await scenario({}, "#" + tipo + "=" + token);
  assert.doesNotMatch(link.pagina, /name="codice"/);
  assert.ok(!link.pagina.includes(token));
  assert.equal(await link.spedisci(c, true, tipo), "");
  assert.equal(link.chiamate[0][1], "/api/" + tipo);
  assert.equal(link.chiamate[0][2].codice, token);
}
console.log("Dama Group · prima attivazione, dati incompleti, segretezza, accesso ordinario e inviti OK");
