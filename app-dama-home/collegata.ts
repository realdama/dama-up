// Dama Home · che cosa Stelvio può vedere o fare in casa, un permesso alla volta. Li dà il capofamiglia, dal suo profilo e con la sua password.
// Come ci si collega sta in legame.mjs, uguale in tutte le app Dama; qui c'è solo quello che è della casa.
// Da qui non si aprono mai porte, cancelli e serrature, non si spegne la sorveglianza e non si toccano le telecamere: per quelle serve Dama Home, con la conferma sul telefono.
// Note private e dispositivi «solo miei» restano nascosti (casa.ts chiama tutto questo come «stelvio», che non è nessuna delle persone).
import { aggiungiVoce } from "./cervello";
import { legame } from "./legame.mjs";
import { avviaScena, cambiaModo, comanda, dispositivi, guardiaAttiva, MODI, modo, PERICOLO, scene, type D } from "./motore";
import { cambiato, db, env, FAMIGLIA, fai, giornoRoma, J, metaJ, oraRoma, tutte } from "./servizi/base";

const conta = (n: number, uno: string, tanti: string) => `${n} ${n === 1 ? uno : tanti}`, elenco = (l: string[], max = 5) => { const x = l.slice(0, max), altri = l.length - max; return altri > 0 ? `${x.join(", ")} e altri ${altri}` : x.length > 1 ? `${x.slice(0, -1).join(", ")} e ${x.at(-1)}` : x.join(""); };
const num = (n: number) => String(Math.round(n * 10) / 10).replace(".", ","), euro = (n: number) => n.toLocaleString("it-IT", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }) + " €";
const piano = (s: any) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim(), grande = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const no = (testo: string, stato = 409) => { throw Object.assign(new Error(testo), { stato }); };
const quando = (g: string) => (g === giornoRoma() ? "oggi" : new Date(g + "T12:00:00Z").toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }));
const SOLO_QUI = "Porte, cancelli, sorveglianza e telecamere si usano solo da Dama Home";

/* ---- che cosa si può comandare da fuori ---- */
/** tipo: [simbolo, nome, acceso, spento] */
const TIPI: Record<string, [string, string, string, string]> = {
  luce: ["💡", "Luce", "accesa", "spenta"], presa: ["🔌", "Presa", "accesa", "spenta"], interruttore: ["🔘", "Interruttore", "acceso", "spento"], clima: ["❄️", "Clima", "acceso", "spento"], ventilatore: ["🌀", "Ventilatore", "acceso", "spento"], tv: ["📺", "Televisore", "acceso", "spento"],
  purificatore: ["🍃", "Purificatore", "acceso", "spento"], umidificatore: ["💧", "Umidificatore", "acceso", "spento"], deumidificatore: ["💧", "Deumidificatore", "acceso", "spento"], tapparella: ["🪟", "Tapparella", "alzata", "abbassata"],
};
const APRE = /cancell|garage|porton|portone|serratur|\bbox\b|sirena|allarme|apri ?porta|telecamer|citofon/i, SCOTTA = /stuf|pellet|camin|forno|fornell|piastr|ferro da stiro|scaldin|friggitric|bollitor/i; // un interruttore può essere quello del cancello: conta anche il nome
const su = (d: D) => (d.tipo === "tapparella" ? (typeof d.stato.posizione === "number" ? d.stato.posizione > 0 : d.stato.aperto === true) : d.stato.acceso === true);
/** perché da qui non si può ("" = si può) */
function vietato(d: D, acceso: boolean): string {
  if (!TIPI[d.tipo] || (d.tipo !== "luce" && APRE.test(d.nome))) return SOLO_QUI;
  if (d.tipo === "tapparella") return !d.comandi.some((c) => c.k === "apri") ? `«${d.nome}» si muove solo da Dama Home` : acceso && guardiaAttiva() ? "La casa è sorvegliata: le tapparelle si alzano solo da Dama Home" : "";
  if (!d.comandi.some((c) => c.k === "acceso")) return `«${d.nome}» si comanda solo da Dama Home`;
  return (acceso && d.tipo !== "luce" && SCOTTA.test(d.nome)) || PERICOLO(d, "acceso", acceso) ? `«${d.nome}» ${acceso ? "si accende" : "si spegne"} solo da Dama Home, dopo aver controllato` : "";
}
/** cambiare modalità da qui non può spegnere la sorveglianza, nemmeno passando per una scena */
const sorvegliata = (m: string) => ["fuori", "vacanza"].includes(m) || (m === "notte" && metaJ<any>("opzioni", {}).guardiaNotte !== false);
const modoOk = (m: string, giro = 0): boolean => { const s = metaJ<any>("scene_modo", {})[m], x = s && scene().find((y) => y.id === s); return !!MODI[m] && (!guardiaAttiva() || sorvegliata(m)) && (!x || scenaOk(x, giro + 1)); };
/** una scena parte da qui solo se tutto quello che fa si potrebbe fare da qui: quelle nate in altre app, che non si possono leggere, restano in Dama Home */
function scenaOk(s: any, giro = 0): boolean {
  if (s.origine || giro > 4 || !s.azioni.length) return false; const D = dispositivi(true);
  return s.azioni.every((a: any) => {
    if (a.t === "dispositivo") { const d = D.find((x) => x.id === a.id); return !!d && !!TIPI[d.tipo] && (d.tipo === "luce" || !APRE.test(d.nome)) && (a.k === "acceso" ? !vietato(d, !!a.v) : a.k === "apri" ? a.v !== "open" || !vietato(d, true) : a.k === "posizione" ? !(Number(a.v) > 0) || !vietato(d, true) : !PERICOLO(d, a.k, a.v)); }
    if (a.t === "gruppo") return a.tipo === "luci" || (!a.v && (a.tipo === "clima" || D.every((d) => !PERICOLO(d, "acceso", false)))); // accendere tutto insieme no: potrebbe esserci una stufa
    if (a.t === "scena") { const x = scene().find((y) => y.id === a.id); return !!x && scenaOk(x, giro + 1); }
    return a.t === "modo" ? modoOk(a.v, giro) : ["notifica", "alexa", "attesa"].includes(a.t);
  });
}
/** la conferma che chiede il motore qui non si può dare: si dice dove farlo */
const prova = async <T>(f: () => Promise<T>) => { try { return await f(); } catch (e: any) { if (e?.codice === 428) no("Questo si fa solo da Dama Home, con la conferma sul telefono"); throw e; } };

/* ---- le cose della casa ---- */
const COSE: Record<string, [string, string]> = { faccenda: ["🧹", "Faccenda"], scadenza: ["📅", "Scadenza"], manutenzione: ["🔧", "Manutenzione"], ricordo: ["🔔", "Promemoria"] };
const voci = (...tipi: string[]) => tutte(`SELECT id,tipo,dati,uid FROM voci WHERE fatto=0 AND privata=0 AND tipo IN (${tipi.map(() => "?").join(",")}) ORDER BY creata`, ...tipi).map((v) => ({ ...J<any>(v.dati, {}), id: v.id, tipo: v.tipo, uid: v.uid }));

export function collegata(o: { persona: (uid: string) => any; verifica: (uid: string, password: string) => Promise<boolean>; fatto: (uid: string, id: string) => any }) {
  return legame({
    app: "home", nome: "Dama Home", db, segreto: "password", stelvio: env.PROVA_STELVIO, cambiato,
    capo: (uid: string) => !FAMIGLIA && o.persona(uid)?.ruolo === "capo", chi: (uid: string) => o.persona(uid)?.nome || "", verifica: o.verifica, // Stelvio si collega alla prima casa, quella di chi gestisce l'app
    permessi: {
      casa: {
        nome: "Com’è la casa", spiega: "Luci accese, porte e finestre aperte, gradi. Mai le telecamere", tipo: "vedi", parole: "luci luce accese porte porta finestre finestra aperto aperta chiuso gradi temperatura caldo freddo modalità lavatrice asciugatrice",
        leggi() {
          const l = dispositivi().filter((d) => !/telecamera|citofono/.test(d.tipo)), ok = l.filter((d) => d.online), luci = ok.filter((d) => d.tipo === "luce" && d.stato.acceso), aperti = ok.filter((d) => d.stato.aperto === true), via = l.filter((d) => !d.online), t = ok.filter((d) => typeof d.stato.temp === "number"), media = t.length ? num(t.reduce((s, d) => s + d.stato.temp, 0) / t.length) : "";
          if (!l.length) return { frase: "Non c’è ancora nessun dispositivo collegato." };
          const lavori = ok.filter((d) => d.tipo === "elettrodomestico" && (d.stato.lavoro === "run" || d.stato.finisce > Date.now()));
          return {
            frase: `${luci.length ? `${conta(luci.length, "luce accesa", "luci accese")}: ${elenco(luci.map((d) => d.nome))}` : "Le luci sono spente"}.${aperti.length ? ` Aperto: ${elenco(aperti.map((d) => d.nome))}.` : ok.some((d) => d.stato.aperto != null) ? " Porte e finestre chiuse." : ""}${media ? ` ${media} gradi.` : ""} Modalità «${MODI[modo()]}».`,
            totale: `${conta(luci.length, "luce accesa", "luci accese")}${media ? `, ${media} gradi` : ""}`, fare: guardiaAttiva() ? aperti.length : 0,
            righe: [...aperti.map((d) => ({ id: "a" + d.id, ic: "🚪", t: d.nome, s: ["Aperto", d.stanza].filter(Boolean).join(" · "), tono: "male" })), ...lavori.map((d) => ({ id: "l" + d.id, ic: "🧺", t: d.nome, s: d.stato.finisce > Date.now() ? `Finisce alle ${oraRoma(d.stato.finisce)}` : "In funzione" })),
              ...t.map((d) => ({ id: "t" + d.id, ic: "🌡️", t: d.stanza || d.nome, s: `${num(d.stato.temp)} gradi${d.stanza ? ` · ${d.nome}` : ""}` })), ...via.map((d) => ({ id: "v" + d.id, ic: "📡", t: d.nome, s: ["Scollegato", d.stanza].filter(Boolean).join(" · "), tono: "male" }))],
          };
        },
      },
      cose: {
        nome: "Faccende e scadenze", spiega: "Con la data, l’ora e l’importo. Mai le note private", tipo: "vedi", parole: "faccende faccenda scadenze scadenza bollette bolletta manutenzione promemoria fare", conta: ["cosa da fare", "cose da fare"],
        leggi(uid: string) {
          const g = giornoRoma(), l = voci("faccenda", "scadenza", "manutenzione", "ricordo").filter((v) => v.tipo !== "ricordo" || !v.per || v.per === uid).sort((a, b) => `${a.data || "9"}${a.ora || ""}`.localeCompare(`${b.data || "9"}${b.ora || ""}`)), oggi = l.filter((v) => v.data === g).length, tardi = l.filter((v) => v.data && v.data < g).length, detto = `oggi ${oggi ? conta(oggi, "cosa da fare", "cose da fare") : "niente da fare"}${tardi ? `, ${tardi} in ritardo` : ""}`;
          return {
            frase: grande(detto) + ".", totale: detto, fare: oggi + tardi,
            righe: l.map((v) => { const tardi = v.data && v.data < g; return { id: v.id, ic: COSE[v.tipo][0], t: v.nome || COSE[v.tipo][1], s: [tardi ? `In ritardo dal ${v.data.slice(8)}/${v.data.slice(5, 7)}` : COSE[v.tipo][1], v.importo ? euro(+v.importo) : ""].filter(Boolean).join(" · "), ...(tardi ? { tono: "male" } : v.data ? { giorno: v.data, ora: v.ora } : {}), tasto: { a: "fatto", v: { id: v.id }, t: "Fatto" } }; }),
          };
        },
      },
      spesa: {
        nome: "Lista della spesa", spiega: "Che cosa c’è da comprare per la casa", tipo: "vedi", parole: "spesa comprare lista manca",
        leggi() { const l = voci("spesa"); return { frase: l.length ? `Da comprare: ${elenco(l.map((v) => v.nome), 8)}.` : "La lista della spesa è vuota.", totale: l.length ? conta(l.length, "cosa da comprare", "cose da comprare") : "", righe: l.map((v) => ({ id: v.id, ic: "🛒", t: v.nome, s: v.quantita || "", tasto: { a: "fatto", v: { id: v.id }, t: "Preso" } })) }; },
      },
      comandi: {
        nome: "Luci, prese, clima e scene", spiega: "Accendere e spegnere. Mai porte, cancelli, serrature, sorveglianza e telecamere", tipo: "fai",
        leggi() {
          const l = dispositivi().filter((d) => d.online && TIPI[d.tipo] && (!vietato(d, true) || !vietato(d, false))), luci = l.filter((d) => d.tipo === "luce"), accese = luci.filter(su).length;
          return {
            righe: [...(luci.length > 1 && accese ? [{ id: "luci", ic: "🌙", t: "Tutte le luci", s: `${accese} ${accese === 1 ? "accesa" : "accese"}`, tasto: { a: "luci_spente", v: {}, t: "Spegni" } }] : []),
              ...l.map((d) => { const [ic, tipo, si, spento] = TIPI[d.tipo], on = su(d), s = [tipo, d.stanza, on ? si : spento].filter(Boolean).join(" · "), r = { id: d.id, ic, t: d.nome, s }; return vietato(d, !on) ? r : { ...r, tasto: d.tipo === "tapparella" ? { a: "tapparella", v: { id: d.id, su: !on }, t: on ? "Abbassa" : "Alza" } : { a: "accendi", v: { id: d.id, si: !on }, si: on } }; }),
              ...scene().filter((s) => scenaOk(s)).map((s) => ({ id: "s" + s.id, ic: "🎬", t: s.nome, s: "Scena", tasto: { a: "scena", v: { id: s.id }, t: "Avvia" } })),
              ...Object.entries(MODI).filter(([k]) => k !== modo() && modoOk(k)).map(([k, nome]) => ({ id: "m" + k, ic: "🏠", t: nome, s: "Modalità", tasto: { a: "modo", v: { modo: k }, t: "Attiva" } }))],
          };
        },
        azioni: {
          accendi: { t: "Accendi o spegni", muta: true, campi: [{ k: "id", t: "Dispositivo", tipo: "testo", max: 200 }, { k: "si", t: "Acceso", tipo: "si" }], async fai(v: any) { const d = dispositivi().find((x) => x.id === v.id); if (!d || d.tipo === "tapparella") no("Questo dispositivo non c’è più", 404); const perche = vietato(d!, v.si); if (perche) no(perche); await prova(() => comanda(d!.id, "acceso", v.si, { chi: "Stelvio" })); return `${d!.nome}: ${TIPI[d!.tipo][v.si ? 2 : 3]}`; } },
          tapparella: { t: "Tapparella", muta: true, campi: [{ k: "id", t: "Tapparella", tipo: "testo", max: 200 }, { k: "su", t: "Su", tipo: "si" }], async fai(v: any) { const d = dispositivi().find((x) => x.id === v.id && x.tipo === "tapparella"); if (!d) no("Questa tapparella non c’è più", 404); const perche = vietato(d!, v.su); if (perche) no(perche); await prova(() => comanda(d!.id, "apri", v.su ? "open" : "close", { chi: "Stelvio" })); return `${d!.nome}: la ${v.su ? "alzo" : "abbasso"}`; } },
          luci_spente: { t: "Spegni tutte le luci", muta: true, campi: [], async fai() { const l = dispositivi().filter((d) => d.online && d.tipo === "luce" && d.stato.acceso && !vietato(d, false)); if (!l.length) return "Le luci erano già spente"; const r = await Promise.allSettled(l.map((d) => comanda(d.id, "acceso", false, { chi: "Stelvio" }))), male = l.filter((_, i) => r[i].status === "rejected"); return male.length ? `${conta(l.length - male.length, "luce spenta", "luci spente")}. Non risponde: ${elenco(male.map((d) => d.nome))}` : "Luci spente"; } },
          scena: { t: "Scena", muta: true, campi: [{ k: "id", t: "Scena", tipo: "testo", max: 80 }], async fai(v: any) { const s = scene().find((x) => x.id === v.id); if (!s) no("Questa scena non c’è più", 404); if (!scenaOk(s)) no("Questa scena si avvia solo da Dama Home"); const e = await avviaScena(s!.id, "Stelvio"); return `Scena «${s!.nome}» avviata${e.errori.length ? `. Non riuscito: ${e.errori[0]}` : ""}`; } },
          modo: { t: "Modalità", muta: true, campi: [{ k: "modo", t: "Modalità", tipo: "scelta", voci: Object.entries(MODI) }], async fai(v: any) { if (!modoOk(v.modo)) no("La casa è sorvegliata: questa modalità si cambia solo da Dama Home"); await cambiaModo(v.modo, "Stelvio"); return `Modalità «${MODI[v.modo]}» attiva`; } },
        },
      },
      segna: {
        nome: "Segnare spesa e promemoria", spiega: "Li aggiunge a nome tuo e segna quello che hai fatto. Non cancella niente", tipo: "fai",
        azioni: {
          spesa: {
            t: "Alla spesa", ic: "🛒", campi: [{ k: "cosa", t: "Che cosa comprare", tipo: "testo", max: 300 }],
            fai(v: any, uid: string) {
              const gia = new Set(voci("spesa").map((x) => piano(x.nome))), l = [...new Set<string>(v.cosa.split(/\s*[,;]\s*|\s+e\s+/).map((s: string) => grande(s.trim().replace(/^(?:(?:il|lo|la|i|gli|le|un|uno|una|del|dello|della|dei|degli|delle|un po[’'] di)\s+|(?:l|un|dell)[’']\s*)/i, "").trim()).slice(0, 80)).filter(Boolean))].slice(0, 20), nuove = l.filter((x) => !gia.has(piano(x)));
              if (!l.length) no("Scrivi che cosa comprare", 400); if (!nuove.length) return `${elenco(l, 20)}: era già nella spesa`;
              for (const n of nuove) fai("UPDATE voci SET uid=? WHERE id=?", uid, aggiungiVoce("spesa", { nome: n }, o.persona(uid)?.nome || "Stelvio")); return `Nella spesa: ${elenco(nuove, 20)}`;
            },
          },
          promemoria: {
            t: "Promemoria", ic: "🔔", campi: [{ k: "nome", t: "Che cosa", tipo: "testo", max: 200 }, { k: "giorno", t: "Giorno", tipo: "data" }, { k: "ora", t: "Ora", tipo: "ora", forse: true }],
            fai(v: any, uid: string) { const g = giornoRoma(); if (v.giorno < g || (v.giorno === g && v.ora && v.ora <= oraRoma())) no("Quel momento è già passato", 400); fai("UPDATE voci SET uid=? WHERE id=?", uid, aggiungiVoce("ricordo", { nome: grande(v.nome), data: v.giorno, ...(v.ora && { ora: v.ora }), per: uid }, o.persona(uid)?.nome || "Stelvio")); return `${grande(v.nome)}: ${quando(v.giorno)}${v.ora ? ` alle ${v.ora}` : ""}`; },
          },
          fatto: { t: "Fatto", muta: true, campi: [{ k: "id", t: "Voce", tipo: "testo", max: 80 }], async fai(v: any, uid: string) { const x = voci("spesa", ...Object.keys(COSE)).find((y) => y.id === v.id); if (!x) no("Questa voce non c’è più", 404); const r = await o.fatto(uid, x!.id); return x!.tipo === "spesa" ? `${x!.nome}: preso` : `${x!.nome}: fatto${r?.prossima ? `. Prossima volta ${quando(r.prossima)}` : ""}`; } },
        },
      },
    },
  });
}
