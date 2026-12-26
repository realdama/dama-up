/* Stelvio · «App di proprietà di Dama Group»: privacy, condizioni, segnalazioni, persone bloccate, permesso per l'AI, elimina l'account.
   Le finestre sono in /gruppo.js, uguale in tutte le app Dama: qui si collegano a Stelvio.
   Le funzioni della pagina (S, TOKEN, LS, api, toast, render, esci…) si usano solo più tardi, quando ci sono. */
(() => {
  const admin = () => !!S.stato?.utente?.admin, DI = { claude: "Claude, di Anthropic", openai: "ChatGPT, di OpenAI", gemini: "Gemini, di Google" };
  const unisci = (l) => (l.length < 2 ? l[0] || "" : l.slice(0, -1).join("; ") + " o " + l[l.length - 1]);
  const cervelli = () => (S.stato?.ai?.prov || []).filter((p) => p.chiave).map((p) => DI[p.id] || p.nome);
  /** dopo «Elimina il mio account»: su questo telefono non resta niente di quella persona */
  async function pulisci() {
    try { await DamaCarte.dimentica(); } catch {}
    try { for (const k of Object.keys(localStorage)) if (/^(st_|cas\.stelvio\.|insieme\.stelvio\.|gruppo\.|(di\.)?d10\.)/.test(k)) localStorage.removeItem(k); sessionStorage.setItem("stelvio.detto", "Account eliminato"); } catch {}
    try { for (const n of (await caches.keys()).filter((n) => n.startsWith("stelvio-"))) { const c = await caches.open(n); for (const r of await c.keys()) if (r.url.includes("/foto/")) await c.delete(r); } } catch {}
    location.replace("/");
  }
  Gruppo.prepara({
    app: "stelvio", nome: "Stelvio", segreto: "PIN", copie: "due settimane", chat: true, get versione() { return S.stato?.versione || APP_LABEL; },
    io: () => (TOKEN && S.utente ? { id: S.stato?.utente?.id || S.utente, nome: imp().nome || S.utente } : null),
    persone: () => Strade.persone(), api: (metodo, via, corpo) => api(via, metodo === "POST" ? corpo || {} : undefined),
    dove: () => location.hash.slice(0, 40) || "#oggi", dice: (t) => toast(t), cambiato: () => { Strade.ricarica(); sync().then(scheda); },
    // chi gestisce Stelvio non si elimina da qui: senza di lui si ferma per tutti
    get nota() { return admin() ? "Gestisci tu Stelvio per tutti: per questo il tuo account non si elimina da qui. Se vuoi chiudere tutto, o passarlo a un’altra persona, tocca «Segnala o chiedi aiuto»." : ""; },
    get elimina() { return TOKEN && S.stato && !admin() ? (pin) => api("/api/elimina-account", { pin }) : null; },
    eliminaTesto: "Cancelliamo profilo, agenda, medicine, note, scadenze, spesa, attrezzi, Wallet, social, chat, memoria, foto e segnalazioni sulla mappa. Non si può tornare indietro.",
    eliminato: pulisci,
    get ai() {
      const l = cervelli(); return l.length ? { nome: unisci(l), testo: "Agenda, promemoria, medicine e spesa li capisce Stelvio da solo. Per le domande libere e per leggere le foto può chiedere a un’intelligenza artificiale di un’altra società.",
        manda: ["la domanda o la foto che mandi e le ultime righe della chat", "il tuo nome e quello che Stelvio ricorda di te", "agenda dei prossimi giorni, cose da ricordare, medicine, scadenze e spesa"] } : null;
    },
    font: "R", titolo: "O", titoloPeso: "700", titoloSpazio: "0",
    stile: { fondo: "var(--panel)", piano: "var(--c1)", testo: "var(--cream)", testo2: "var(--mut)", bordo: "var(--k)", filo: "3px", link: "var(--cyan)", rosso: "var(--bad)" },
  });
  const scheda = () => { const q = document.getElementById("permesso-ai"); if (q && S.stato?.ai && q.dataset.p !== S.stato.ai.permesso) q.outerHTML = schedaPermesso(S.stato.ai); };
  /** Chiede il permesso per l'AI. Anche il no va al server: così non lo si chiede più e risponde quello che c'è su Stelvio. */
  async function chiedi() {
    await Gruppo.aggiorna(); // il permesso può essere stato tolto da un altro telefono
    const si = await Gruppo.permesso(); if (!si) try { await api("/api/gruppo/consenso", { cosa: "ai", si: false }); } catch {}
    if (S.stato?.ai) S.stato.ai.permesso = si ? "si" : "no"; toast(si ? "Permesso dato: puoi toglierlo quando vuoi" : "Va bene: rispondo senza l’AI. Puoi cambiare idea nelle Impostazioni", 4200); scheda(); if (["oggi", "stelvio"].includes(S.route)) render(); return si;
  }
  // chi usava Stelvio prima della 1.0 continua come prima; alla prima apertura glielo chiediamo una volta sola, quando non sta facendo altro
  let vista = "", attesa = 0, segno = null;
  const attende = () => !!TOKEN && S.stato?.ai?.permesso === "prima" && vista !== S.utente && cervelli().length > 0;
  const libero = () => TOKEN && !document.hidden && navigator.onLine && !finestraAperta() && !document.querySelector("#sheet.on,#boot") && !S.rec && !S.typing && !parlando() && ["oggi", "altro"].includes(S.route) && !document.activeElement?.matches?.("input,textarea,select");
  function domanda() { clearTimeout(attesa); if (!attende()) return; attesa = setTimeout(() => { if (!libero()) return domanda(); vista = S.utente; chiedi(); }, 2500); }
  window.Societa = {
    chiedi, attende,
    /** a ogni sincronia: avvisi e risposte nuove di Dama Group, e la domanda sull'AI se manca */
    novita(st) { if (segno !== null && st?.gruppo !== segno) Gruppo.aggiorna(); segno = st?.gruppo ?? null; scheda(); domanda(); },
    /** a ogni accesso o uscita */
    entrato() { segno = null; vista = ""; clearTimeout(attesa); Gruppo.chiudi(); Gruppo.aggiorna(); },
    /** il numero delle risposte nuove, accanto ai pulsanti che portano lì: si rimette a ogni disegno */
    segna() { const n = Gruppo.nuove(); if (n) for (const b of document.querySelectorAll('[data-gruppo="proprieta"],[data-gruppo="mie"]')) b.dataset.nuove = n; },
  };
  /* la notifica «Dama Group ti ha risposto» porta qui */
  const risposta = () => { if (location.hash !== "#segnalazioni") return false; history.replaceState(null, "", "#oggi"); return true; }, apri = () => { if (TOKEN) Gruppo.aggiorna().then(() => Gruppo.apri("mie")); };
  const subito = risposta(); // prima che la pagina legga l'indirizzo
  addEventListener("hashchange", () => { if (risposta()) setTimeout(apri, 60); });
  addEventListener("DOMContentLoaded", () => { if (subito) setTimeout(apri, 1500); try { const t = sessionStorage.getItem("stelvio.detto"); if (t) { sessionStorage.removeItem("stelvio.detto"); toast(t, 4000); } } catch {} });
})();
