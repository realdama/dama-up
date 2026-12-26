// Dama Zampa · che cosa Stelvio può vedere o fare al salone, un permesso alla volta. Li dà chi amministra, dal suo profilo e con il suo PIN.
// Come ci si collega sta in legame.mjs, uguale in tutte le app Dama; qui c'è solo quello che è del salone.
import { randomUUID } from "node:crypto";
import { legame } from "./legame.mjs";

const euro = (n: number) => n.toLocaleString("it-IT", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }) + " €";
const conta = (n: number, uno: string, tanti: string) => `${n} ${n === 1 ? uno : tanti}`;
const piano = (s: any) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const minuti = (h: string) => +h.slice(0, 2) * 60 + +h.slice(3), orario = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const LAVORO: Record<string, string> = { toelettatura: "Toelettatura", addestramento: "Addestramento" };

export function collegata(o: { db: any; tutti: (c: string) => any[]; giornoDi: (d: Date | number) => string; piu: (g: string, n: number) => string; salva: (c: string, id: string, p: any, uid: string) => boolean; utente: (uid: string) => any; verifica: (uid: string, pin: string) => Promise<boolean> }) {
  const oggi = () => o.giornoDi(Date.now());
  const quando = (g: string) => (g === oggi() ? "oggi" : g === o.piu(oggi(), 1) ? "domani" : new Date(g + "T12:00:00Z").toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }));
  const nomi = () => { const m = new Map(o.tutti("animali").map((a) => [a.id, a.nome])); return (a: any) => m.get(a.animale) || a.nomeLibero || "Cliente"; };
  const appuntamenti = (da: string, a: string) => o.tutti("appuntamenti").filter((x) => x.stato !== "noshow" && x.data >= da && x.data <= a).sort((x, y) => `${x.data}${x.ora}`.localeCompare(`${y.data}${y.ora}`));
  const daOrdinare = (x: any) => (x.stato || "da ordinare") === "da ordinare";
  const sottoScorta = () => o.tutti("prodotti").filter((p) => p.attivo !== false && p.scortaMin != null && p.scortaMin !== "" && +p.scorta <= +p.scortaMin);

  return legame({
    app: "zampa", nome: "Dama Zampa", db: o.db, segreto: "PIN", stelvio: process.env.PROVA_STELVIO,
    capo: (uid: string) => o.utente(uid)?.ruolo === "admin", chi: (uid: string) => o.utente(uid)?.nome || "", verifica: o.verifica,
    permessi: {
      agenda: {
        nome: "Appuntamenti", spiega: "Nome dell’animale, servizio e orario", tipo: "vedi", parole: "appuntamenti appuntamento agenda lezioni lezione toelettature cani gatti clienti", conta: ["appuntamento", "appuntamenti"],
        leggi() {
          const g = oggi(), l = appuntamenti(g, o.piu(g, 30)), nome = nomi(), di = (d: string) => l.filter((x) => x.data === d), a = di(g), b = di(o.piu(g, 1)), dice = (x: any[]) => (x.length ? conta(x.length, "appuntamento", "appuntamenti") : "nessun appuntamento");
          return {
            frase: `Oggi ${dice(a)}${a.length ? `, si comincia alle ${a[0].ora} con ${nome(a[0])}` : ""}. Domani ${b.length || "nessuno"}.`, totale: `oggi ${dice(a)}, domani ${b.length}`,
            righe: l.map((x) => ({ id: x.id, ic: x.tipo === "addestramento" ? "🎓" : "✂️", t: nome(x), s: [x.servizio || LAVORO[x.tipo] || "Toelettatura", x.operatore, x.stato === "completato" ? "fatto" : ""].filter(Boolean).join(" · "), giorno: x.data, ora: x.ora, fine: x.ora && +x.durata ? orario(minuti(x.ora) + +x.durata) : "" })),
          };
        },
      },
      lavoro: {
        nome: "Ordini, scorte e chat", spiega: "Che cosa ordinare e quanti messaggi hai da leggere, non il testo", tipo: "vedi", parole: "ordini ordine ordinare scorte scorta prodotti messaggi finito manca",
        leggi(uid: string) {
          const ord = o.tutti("ordini"), da = ord.filter(daOrdinare), arrivo = ord.filter((x) => x.stato === "ordinato"), poche = sottoScorta(), letto = o.tutti("letture").find((x) => x.id === uid)?.chat || "", msg = o.tutti("chat").filter((m) => m.da !== uid && String(m.ts || "") > letto).length;
          const p = [da.length && conta(da.length, "prodotto da ordinare", "prodotti da ordinare"), arrivo.length && `${arrivo.length} in arrivo`, poche.length && conta(poche.length, "scorta quasi finita", "scorte quasi finite"), msg && conta(msg, "messaggio da leggere", "messaggi da leggere")].filter(Boolean).join(", ");
          return {
            frase: p ? p[0].toUpperCase() + p.slice(1) + "." : "Niente da ordinare e nessun messaggio nuovo.", totale: p, fare: da.length + poche.length + msg,
            righe: [...da.map((x) => ({ id: "o" + x.id, ic: "🛒", t: x.nome, s: `Da ordinare${+x.qta > 1 ? ` · ${x.qta} pezzi` : ""}${x.fornitore ? ` · ${x.fornitore}` : ""}`, tasto: { a: "ordine_stato", v: { id: x.id, stato: "ordinato" }, t: "Ordinato" } })),
              ...poche.map((x) => ({ id: "s" + x.id, ic: "📦", t: x.nome, s: +x.scorta > 0 ? `Ne ${+x.scorta === 1 ? "resta 1" : "restano " + +x.scorta}` : "Finito", tono: "male", tasto: { a: "ordine", v: { nome: x.nome }, t: "Ordina" } })),
              ...arrivo.map((x) => ({ id: "a" + x.id, ic: "🚚", t: x.nome, s: "In arrivo", tasto: { a: "ordine_stato", v: { id: x.id, stato: "arrivato" }, t: "Arrivato" } }))],
          };
        },
      },
      incassi: {
        nome: "Incassi", spiega: "Quanto è entrato oggi, nella settimana e nel mese. Non arrivano mai a un’intelligenza artificiale esterna", tipo: "vedi", parole: "incassi incasso incassato soldi guadagni guadagnato vendite saldare",
        leggi() {
          const g = oggi(), sette = o.piu(g, -6), mese = g.slice(0, 7), v = o.tutti("vendite").map((x) => ({ d: o.giornoDi(new Date(x.data || 0)), p: +x.pagato || 0, r: Math.max(0, (+x.totale || 0) - (+x.pagato || 0)) })), somma = (f: (x: any) => boolean, k: "p" | "r" = "p") => Math.round(v.filter(f).reduce((s, x) => s + x[k], 0) * 100) / 100;
          const og = somma((x) => x.d === g), me = somma((x) => x.d.startsWith(mese)), saldo = somma(() => true, "r");
          return { frase: `Oggi ${euro(og)}, questo mese ${euro(me)}.${saldo ? ` Da saldare ${euro(saldo)}.` : ""}`, numeri: [["Oggi", euro(og)], ["Ultimi 7 giorni", euro(somma((x) => x.d >= sette && x.d <= g))], ["Questo mese", euro(me)], ["Da saldare", euro(saldo)]] };
        },
      },
      segna: {
        nome: "Segnare appuntamenti e ordini", spiega: "Li aggiunge a nome tuo. Non cancella niente", tipo: "fai",
        azioni: {
          appuntamento: {
            t: "Appuntamento", ic: "✂️", campi: [{ k: "nome", t: "Nome dell’animale o del cliente", tipo: "testo", max: 80 }, { k: "giorno", t: "Giorno", tipo: "data" }, { k: "ora", t: "Ora", tipo: "ora" }, { k: "tipo", t: "Che cosa", tipo: "scelta", voci: Object.entries(LAVORO) }, { k: "note", t: "Note", tipo: "testo", max: 300, forse: true }],
            fai(v: any, uid: string) {
              if (v.giorno < oggi()) throw Object.assign(new Error("Quel giorno è già passato"), { stato: 400 }); if (v.giorno > o.piu(oggi(), 730)) throw Object.assign(new Error("Quel giorno è troppo lontano"), { stato: 400 });
              const uguali = o.tutti("animali").filter((a) => piano(a.nome) === piano(v.nome)), a = uguali.length === 1 ? uguali[0] : null, durata = 60, da = minuti(v.ora), nome = nomi(); // due animali con lo stesso nome: si sceglie poi nell'app
              const altro = appuntamenti(v.giorno, v.giorno).find((x) => x.ora && minuti(x.ora) < da + durata && minuti(x.ora) + (+x.durata || 60) > da), ora = new Date().toISOString();
              if (!o.salva("appuntamenti", randomUUID(), { data: v.giorno, ora: v.ora, durata, tipo: v.tipo, animale: a?.id || "", ...(a ? {} : { nomeLibero: v.nome }), servizio: "", prezzo: "", stato: "prenotato", operatore: "", ...(v.note && { note: v.note }), creato: ora, agg: ora }, uid)) throw new Error("Appuntamento non salvato");
              return `${a?.nome || v.nome}, ${LAVORO[v.tipo].toLowerCase()}: ${quando(v.giorno)} alle ${v.ora}${altro ? `. Attenzione: c’è già ${nome(altro)} alle ${altro.ora}` : ""}`;
            },
          },
          ordine: {
            t: "Da ordinare", ic: "🛒", campi: [{ k: "nome", t: "Prodotto", tipo: "testo", max: 80 }, { k: "qta", t: "Quanti", tipo: "numero", min: 1, max: 999, forse: true }],
            fai(v: any, uid: string) {
              if (o.tutti("ordini").some((x) => x.stato !== "arrivato" && piano(x.nome) === piano(v.nome))) return `${v.nome}: era già tra gli ordini`; const ora = new Date().toISOString();
              if (!o.salva("ordini", randomUUID(), { nome: v.nome, qta: Math.round(+v.qta || 1), stato: "da ordinare", creato: ora, agg: ora }, uid)) throw new Error("Ordine non salvato"); return `${v.nome}: aggiunto agli ordini`;
            },
          },
          ordine_stato: {
            t: "Stato dell’ordine", muta: true, campi: [{ k: "id", t: "Ordine", tipo: "testo" }, { k: "stato", t: "Stato", tipo: "scelta", voci: [["ordinato", "Ordinato"], ["arrivato", "Arrivato"]] }],
            fai(v: any, uid: string) { const x = o.tutti("ordini").find((y) => y.id === v.id); if (!x) throw Object.assign(new Error("Questo ordine non c’è più"), { stato: 404 }); o.salva("ordini", x.id, { stato: v.stato, agg: new Date().toISOString() }, uid); return `${x.nome}: ${v.stato}`; },
          },
        },
      },
    },
  });
}
