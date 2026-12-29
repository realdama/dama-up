// node prove/centrale-work.mjs (Node 24). Tutte le risposte HTTP sono simulate.
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { centrale, DAMA } from "../centrale.ts";
const db = new DatabaseSync(":memory:");
db.query = db.prepare.bind(db);
const avvisi = [], chiamate = [];
const work = DAMA.find(a => a.id === "ore"), zampa = DAMA.find(a => a.id === "zampa");
const c = centrale({ db, chiave: "locale", leggi: (_, d) => d, scrivi() {}, avvisa: t => avvisi.push(t), prova: [work, zampa] });
let stato;
const rete = globalThis.fetch;
globalThis.fetch = async (url, opts) => {
  chiamate.push([url, opts.headers]);
  if (url === zampa.url + "/api/centrale") return Response.json({ ok: true, versione: "test" });
  return stato();
};
try {
  const controlla = async (risposta, atteso) => {
    chiamate.length = 0;
    stato = risposta;
    await c.giro();
    const [w, z] = c.vista().app;
    assert.equal(w.ok, atteso); assert.equal(w.solo, true); assert.equal(z.ok, true);
    assert.deepEqual(chiamate.map(x => x[0]), [work.url + "/health", zampa.url + "/api/centrale"]);
    assert.deepEqual(chiamate[0][1], {}); assert.equal(chiamate[1][1].Authorization, "Bearer locale");
  };
  await controlla(() => Response.json({ok:true, archivio:true}), true);
  await controlla(() => new Response("ok"), false);
  await controlla(() => Response.json({ok:true, archivio:false}), false);
  assert.equal(avvisi.length, 0);
  await controlla(() => Response.json({ok:true, archivio:true, cloud:false}), false);
  assert.equal(avvisi.length, 1);
  await controlla(() => Response.json({ok:false, archivio:false}, {status:503}), false);
  await controlla(() => { throw Error("offline"); }, false);
  assert.equal(avvisi.length, 1);
  await controlla(() => Response.json({ok:true, archivio:true, cloud:true}), true);
  assert.equal(avvisi.length, 2);
  await assert.rejects(() => c.fai({ id:"ore", azione:"riavvia" }), /solo vedere/);
  console.log("Stelvio e Work · controlli, avvisi, ripristino e limiti dei comandi OK");
} finally { globalThis.fetch = rete; db.close(); }
