import fs from "fs"; import { apri, pausa, chiudiTutto, RAD } from "./comune.mjs";
const U = "http://localhost:4501"; const p = await apri({}); p.on("dialog", (d) => d.accept());
await p.goto(U); await pausa(1200); await p.locator(".pcard").first().click(); await pausa(400);
for (const d of "111111") { await p.locator(".pinpad button", { hasText: new RegExp("^" + d + "$") }).first().click(); await pausa(60); } await pausa(2200);
const demo = p.locator("[data-a=demo]").first(); if (await demo.count()) { await demo.click(); await pausa(2500); }
const st = await p.context().storageState(); fs.writeFileSync(RAD + "stati/zampa.json", JSON.stringify(st));
const tok = await p.evaluate(() => localStorage.getItem("dg.token")); console.log("entrato", !!tok, p.err.slice(0, 4));
const sync = async (b) => (await fetch(U + "/api/sync", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + tok }, body: JSON.stringify(b) })).json();
let s = await sync({ epoch: "", since: 0, changes: [] }); const all = (c) => s.docs.filter((d) => d.c === c && !d.del).map((d) => d.v); console.log("animali demo", all("animali").length);
if (all("animali").length < 8) {
  const g = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString("sv", { timeZone: "Europe/Rome" }), d = g(0), ch = []; let k = 0; const uid = () => "p" + Date.now().toString(36) + (k++).toString(36).padStart(3, "0"), ora = () => new Date().toISOString();
  const save = (c, o) => { o = { ...o, id: o.id || uid(), agg: ora(), creato: ora() }; ch.push({ k: "k" + k, c, id: o.id, p: o, full: true }); return o; };
  for (const [nome, specie, razza, pelo, pack, proprietario, tel, taglia, colore] of [["Attila", "cane", "Alano", "raso", "A", "Ferdinando Bartolomei Castiglioni", "333 0000007", "gigante", "nero"], ["Principessa Sissi", "cane", "Barbone toy", "lungo", "B", "Maria", "333 0000008", "mini", "albicocca"], ["Thor", "cane", "Pastore tedesco", "medio", "A", "Gianluca", "333 0000009", "grande", "focato"], ["Minù", "gatto", "Persiano", "lungo", "A", "Sara", "333 0000010", "", "crema"]]) save("animali", { nome, specie, razza, pelo, pack, proprietario, tel, colore, taglia, nascita: g(2).replace(/^\d{4}/, "2021"), allergie: nome === "Attila" ? "Pollo e shampoo profumati" : "" });
  const A = [...all("animali"), ...ch.map((x) => x.p)];
  save("schede", { animale: A[1].id, data: g(-50), specie: A[1].specie, razza: A[1].razza, taglia: A[1].taglia, pelo: A[1].pelo, pack: "A", prezzo: 45, mantello: "in ordine", taglio: "Igienico", tempo: 60, prossimo: g(3), note: "Torna tra 50 giorni" });
  save("vendite", { data: new Date(Date.now() - 864e5 * 2).toISOString(), animale: A[2].id, righe: [{ n: "Pack B · Taglia media pelo lungo", p: 65, q: 1, k: "tol" }], sconto: 0, totale: 65, pagato: 30, metodo: "Contanti" });
  save("vendite", { data: ora(), animale: A[5].id, righe: [{ n: "Lezione 60 min", p: 40, q: 1, k: "lez" }, { n: "Snack dentali (busta)", p: 4.5, q: 2, k: "prod" }], sconto: 0, totale: 49, pagato: 49, metodo: "Contanti" });
  for (let i = 1; i < 26; i++) { const v = 30 + (i * 7) % 40; save("vendite", { data: new Date(Date.now() - 864e5 * i).toISOString(), animale: A[i % A.length].id, righe: [{ n: "Pack A", p: v, q: 1, k: i % 4 ? "tol" : "lez" }], sconto: 0, totale: v, pagato: v, metodo: ["Contanti", "Carta/Bancomat", "Satispay"][i % 3], operatore: i % 2 ? "Manuel" : "Christian" }); }
  const c = all("corsi")[0]; if (c) save("corsi", { ...c, fatti: [true, false, false] });
  for (const [o, durata, i, tipo, servizio] of [["09:00", 60, 6, "addestramento", "Lezione 1"], ["12:30", 45, 7, "toelettatura", "Bagno e asciugatura"], ["16:00", 90, 8, "toelettatura", "Pack B pelo medio"], ["19:00", 60, 5, "addestramento", "Richiamo e condotta"]]) save("appuntamenti", { data: d, ora: o, durata, tipo, animale: A[i % A.length].id, servizio, prezzo: 45, stato: "confermato", operatore: i % 2 ? "Manuel" : "Christian" });
  for (let n = 1; n < 5; n++) save("appuntamenti", { data: g(n), ora: "1" + n + ":00", durata: 60, tipo: n % 2 ? "toelettatura" : "addestramento", animale: A[n].id, servizio: "Bagno", prezzo: 40, stato: "prenotato" });
  save("ordini", { nome: "Lame per tosatrice n. 10", qta: 4, fornitore: "Fornitore abituale", stato: "ordinato" }); save("ordini", { nome: "Asciugamani in microfibra", qta: 12, fornitore: "Ingrosso", stato: "arrivato" });
  for (const [da, min, t] of [["christian", 60, "Ciao! Ho finito Attila, passa a prenderlo Ferdinando alle 12."], ["manuel", 50, "Perfetto, grazie! Preparo lo scontrino 🐾"], ["christian", 10, "Domani serve lo shampoo districante, ne è rimasto poco. Lo metto tra gli ordini?"]]) save("chat", { da, ts: new Date(Date.now() - min * 6e4).toISOString(), testo: t });
  const r = await sync({ epoch: s.epoch, since: s.seq, changes: ch }); console.log("salvati", r.ok?.length, "rifiutati", r.bad);
}
await chiudiTutto();
