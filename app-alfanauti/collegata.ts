// Alfanauti Club · che cosa Stelvio può vedere del club, un permesso alla volta. Li dà il Presidente, dal suo profilo e con la sua password.
// Come ci si collega sta in legame.mjs, uguale in tutte le app Dama; qui c'è solo quello che è del club. Telefoni, e-mail e testi dei messaggi non escono da qui.
import { legame } from "./legame.mjs";

const MESI = "gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre".split(" ");
const conta = (n: number, uno: string, tanti: string) => `${n} ${n === 1 ? uno : tanti}`, euro = (n: number) => n.toLocaleString("it-IT", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }) + " €";

export function collegata(o: { db: any; tutti: (sql: string, ...a: any[]) => any[]; oggi: () => string; tappe: () => any[]; utente: (id: string) => any; dimenticati: () => any[]; cassa: () => { quote: number; ordini: number; attesa: number }; verifica: (uid: string, password: string) => Promise<boolean> }) {
  const nome = (id: string) => o.utente(id)?.nome || "Una persona", quando = (g: string, ora: string) => new Date(g + "T12:00:00Z").toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }) + (ora ? ` alle ${ora}` : "");
  return legame({
    app: "alfanauti", nome: "Alfanauti Club", db: o.db, segreto: "password", stelvio: process.env.PROVA_STELVIO,
    capo: (uid: string) => o.utente(uid)?.ruolo === "presidente", chi: (uid: string) => o.utente(uid)?.nome || "", verifica: o.verifica,
    permessi: {
      tappe: {
        nome: "Tappe e raduni", spiega: "Data, luogo e quante persone vengono", tipo: "vedi", parole: "tappe tappa raduni raduno club iscrizioni eventi evento uscite", conta: ["tappa", "tappe"],
        leggi() {
          const g = o.oggi(), t = o.tappe().filter((e) => !["annullato", "fatto"].includes(e.stato)), con = t.filter((e) => e.data >= g).sort((a, b) => `${a.data}${a.ora}`.localeCompare(`${b.data}${b.ora}`)), senza = t.filter((e) => !e.data && e.mese), mese = +g.slice(5, 7);
          const presenti = new Map(o.tutti("SELECT evento, COALESCE(SUM(persone),0) AS n FROM adesioni GROUP BY evento").map((r) => [r.evento, r.n])), p = con[0], poi = senza.sort((a, b) => ((a.mese - mese + 12) % 12) - ((b.mese - mese + 12) % 12))[0];
          return {
            frase: p ? `Prossima tappa: ${p.titolo}, ${quando(p.data, p.ora)}${p.luogo ? `, ${p.luogo}` : ""}. ${presenti.get(p.id) ? conta(presenti.get(p.id), "persona iscritta", "persone iscritte") : "Ancora nessun iscritto"}.` : `Nessuna tappa ha ancora una data.${poi ? ` In programma a ${MESI[poi.mese - 1]}: ${poi.titolo}.` : ""}`,
            totale: p ? `${conta(con.length, "tappa con la data", "tappe con la data")}, la prossima il ${p.data.slice(8)}/${p.data.slice(5, 7)}` : "nessuna tappa con la data",
            righe: con.map((e) => ({ id: e.id, ic: "🏁", t: e.titolo, s: [e.luogo, (presenti.get(e.id) ? conta(presenti.get(e.id), "iscritto", "iscritti") : "nessun iscritto") + (e.posti ? ` su ${e.posti} posti` : "")].filter(Boolean).join(" · "), giorno: e.data, ora: e.ora })),
          };
        },
      },
      segreteria: {
        nome: "Segreteria", spiega: "Tessere e ordini da controllare e chi ti ha scritto, non il testo", tipo: "vedi", parole: "segreteria richieste richiesta tessere tessera soci iscritti ordini ordine messaggi messaggio controllare",
        leggi() {
          const t = o.tutti("SELECT id, utente, stato FROM tessere WHERE stato IN ('attesa','verifica') ORDER BY creato"), r = o.tutti("SELECT id, utente, nome, stato FROM ordini WHERE stato IN ('prenotato','verifica') ORDER BY creato"), m = o.tutti("SELECT utente, COUNT(*) AS n FROM messaggi WHERE staff=0 AND letto=0 GROUP BY utente"), d = o.dimenticati(), scritti = m.reduce((s, x) => s + x.n, 0);
          const p = [t.length && conta(t.length, "tessera da controllare", "tessere da controllare"), r.length && conta(r.length, "ordine da controllare", "ordini da controllare"), scritti && conta(scritti, "messaggio da leggere", "messaggi da leggere"), d.length && conta(d.length, "password da rifare", "password da rifare")].filter(Boolean).join(", ");
          return {
            frase: p ? p[0].toUpperCase() + p.slice(1) + "." : "Niente da controllare.", totale: p, fare: t.length + r.length + m.length + d.length,
            righe: [...t.map((x) => ({ id: "t" + x.id, ic: "🪪", t: nome(x.utente), s: x.stato === "verifica" ? "Dice di aver pagato la tessera" : "Chiede la tessera" })), ...r.map((x) => ({ id: "o" + x.id, ic: "👕", t: nome(x.utente), s: `${x.nome} · ${x.stato === "verifica" ? "dice di aver pagato" : "prenotato"}` })),
              ...m.map((x) => ({ id: "m" + x.utente, ic: "💬", t: nome(x.utente), s: conta(x.n, "messaggio da leggere", "messaggi da leggere") })), ...d.map((x) => ({ id: "d" + x.id, ic: "🔑", t: x.nome || x.chi || "Una persona", s: "Ha dimenticato la password" }))],
          };
        },
      },
      cassa: {
        nome: "Cassa del club", spiega: "Quote, ordini e quanto deve arrivare. Non arriva mai a un’intelligenza artificiale esterna", tipo: "vedi", parole: "cassa quote quota entrate incassi incassato soldi",
        leggi() { const c = o.cassa(); return { frase: `In cassa ${euro(c.quote + c.ordini)}${c.attesa ? `, da incassare ${euro(c.attesa)}` : ""}.`, numeri: [["Quote dell’anno", euro(c.quote)], ["Ordini", euro(c.ordini)], ["Da incassare", euro(c.attesa)]] }; },
      },
    },
  });
}
