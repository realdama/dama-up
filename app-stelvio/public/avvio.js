/* Stelvio · si carica prima di disegnare la pagina.
   Colori scelti (colori.js) e profilo, foto, suoni, PIN dimenticato, telefoni collegati (insieme.js): quei due file sono uguali in tutte le app Dama.
   Le funzioni della pagina (S, TOKEN, LS, api, pref, salvaSuoni…) si usano solo più tardi, quando ci sono. */
(() => {
  /* ================= colori ================= */
  const { lch, fa, pieno, scritto, contrasto } = Colori.conti, BIANCO = "#ffffff";
  const sposta = (h, l, c = 1) => { const [L, C, H] = lch(h); return fa(L + l, C * c, H); };
  const sfuma = (a, b) => `linear-gradient(180deg,${a},${b})`;
  /** a metà strada tra due colori, girando dalla parte più corta */
  const mezzo = (a, b, l) => { const [L1, C1, H1] = lch(a), [L2, C2, H2] = lch(b); let d = H2 - H1; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return fa(l ?? (L1 + L2) / 2, (C1 + C2) / 2, H1 + d / 2); };
  /** dai ruoli di colori.js ai nomi di pop.css; con i colori di serie non viene chiamata */
  function vars(r, scuro) {
    const su = (h, l, t) => pieno(sposta(h, l), 4.6, t); // più chiaro o più scuro, ma la scritta sopra resta leggibile
    const g0 = su(r.sole, 0.05, r.suSole), g1 = su(r.sole, -0.05, r.suSole), y0 = su(r.cielo, 0.06, r.suCielo), y1 = su(r.cielo, -0.06, r.suCielo), m0 = su(r.main, 0.05, r.suMain), m1 = su(r.main, -0.05, r.suMain);
    const scura = pieno(r.main, 5, BIANCO), tra = pieno(mezzo(r.notte, scura), 5.4, BIANCO); // testate e ingresso: sempre scure, con le scritte bianche
    return {
      "--bg": r.fondo, "--panel": r.piano, "--panel2": r.piano2, "--line2": r.testo + "3d", "--cyan": r.cielo, "--gold": r.sole, "--gold2": g1, "--mag": r.main, "--vio": r.notte,
      "--cream": r.testo, "--mut": r.testo2, "--mut2": r.testo2, "--tf": r.testo2, "--bad": r.rosso, "--warn": r.giallo,
      "--b1": sposta(r.fondo, scuro ? 0.05 : 0.02), "--b2": r.fondo, "--b3": sposta(r.fondo, scuro ? -0.04 : -0.025), "--al1": r.main + (scuro ? "2e" : "30"), "--al2": r.cielo + (scuro ? "24" : "38"), "--pt": scuro ? r.cielo + "1c" : r.k + "12",
      "--c1": scuro ? r.piano2 : r.piano, "--c2": scuro ? r.piano : r.piano2, "--cg1": scuro ? r.notte : r.piano3, "--cg2": scuro ? r.notte2 : r.piano, "--f2": scuro ? r.fondo : r.piano2, "--w1": scuro ? r.piano2 : r.piano, "--w2": scuro ? r.piano : r.piano2,
      "--riga": scuro ? r.barra : r.k + "2b", "--fascia": r.barra, "--tabt": r.suBarra2, "--spento": scuro ? r.piano3 : "#8d88a6", "--ore": scuro ? "#ffffff2e" : r.k + "26",
      "--g0": g0, "--y0": y0, "--y2": y1, "--st1": sfuma(y0, y1), "--st3": sfuma(g0, g1), "--st4": sfuma(m0, m1), "--me": sfuma(y0, r.cielo), "--me-t": r.suCielo, "--me-m": r.suCielo, "--me-l": r.suCielo,
      "--h0": r.notte2 + "a8", "--h1": r.notte + "b8", "--h2": tra + "a8", "--h3": scura + "b0", "--hr": r.cielo + "52", "--fr": r.cielo + "66", "--ch1": r.notte, "--ch2": scura, "--l1": r.notte, "--l2": tra, "--l3": r.notte2, "--lr": r.cielo + "2b", "--lg": r.sole + "4d",
      "--at-a": r.sole, "--at-s": r.suSole, "--at-t": r.testo2, "--at-c": r.piano3, "--passato": scuro ? ".78" : ".93", "--cs": scuro ? "dark" : "light",
    };
  }
  Colori.prepara({
    chiave: "d10.colori", serie: "stelvio", base: "scuro", mia: { n: "Stelvio", s: "#0c0630", c: "#ece6ff", m: "#ff3db4", a: "#ffe11f", d: "#2be8ff" }, meta: () => "#1B0B57", vars,
    font: "-apple-system,BlinkMacSystemFont", titolo: "O", marchio: "Stelvio <b>Concierge</b>", prova: ["Riunione", "Alle 10", "Da ricordare", "Domani mattina"], dove: ["Titoli, microfono, scadenze", "Pulsanti, orari, menu"], nota: "Si salvano da soli, su tutti i tuoi dispositivi",
    stile: "h2{font-size:21px;font-weight:700;letter-spacing:0}h3{font-size:16px;font-weight:700;letter-spacing:0;padding:6px 12px}.pv .bar{font-size:14px;font-weight:700}.io strong{font-size:21px;font-weight:700}.av b{font-weight:700;font-size:34px}@media(max-width:360px){h2{font-size:18px}}",
    schede: [
      { n: "Colore delle sezioni", voci: [["agenda", "Agenda", (r) => r.cielo], ["medicine", "Medicine", "#6bff8f"], ["ricorda", "Da ricordare", (r) => r.sole], ["scadenze", "Scadenze", "#ff7fa6"], ["note", "Note", "#a9b8ff"], ["spesa", "Spesa", "#ffc04d"]] },
      { n: "Messaggi con Stelvio", voci: [["mie", "I miei", (r) => r.cielo], ["sue", "Quelli di Stelvio", "#ffffff"]] },
    ],
  });
  // il cloud passa dalla cassetta degli attrezzi, come il resto delle cose personali; se un'altra finestra cambia i colori, qui si vede entro cinque secondi
  Colori.collega({ salva: () => window.StelvioAttrezzi?.sincronizza?.() }).segui();

  /* ================= profilo, suoni, PIN, telefoni ================= */
  const io = () => { if (!TOKEN || !S.utente) return null; const u = S.stato?.utente || {}, nome = imp().nome || S.utente; return { nome, ruolo: `@${S.utente} · ${u.admin ? "Amministratore" : "Utente"}`, foto: u.foto || "" }; };
  async function foto(via, corpo) {
    let r; try { r = await fetch(via, { method: "POST", headers: { Authorization: "Bearer " + TOKEN, "X-Stelvio": "1", "Content-Type": corpo ? "image/jpeg" : "application/json" }, body: corpo || "{}" }); } catch { throw Error("Sei senza rete: riprova quando torna"); }
    const j = await r.json().catch(() => ({})); if (!r.ok) throw Error(j.error || "Non ha funzionato: riprova"); if (S.stato?.utente) { S.stato.utente.foto = j.foto || ""; saveCache(); }
  }
  const altre = () => [...document.body.children].some((x) => x.shadowRoot?.querySelector("dialog[open]"));
  /** c'è una finestra aperta o si sta scrivendo: niente avvisi sopra e niente aggiornamento della pagina */
  window.finestraAperta = altre;
  const profili = () => { if (!S.utenti && S.stato?.utente?.admin && !S.load.ut) caricaUtenti().then(() => Insieme.aggiorna()); return (S.utenti?.utenti || []).map((u) => ({ id: u.id, nome: "@" + u.utente + (u.nome ? " · " + u.nome : "") })); };
  Insieme.prepara({
    app: "stelvio", nome: "Stelvio", indirizzo: "stelvio-production.up.railway.app", segreto: "PIN", chi: "Il tuo nome utente",
    sorelle: ["app-production-4073aa21.up.railway.app", "dama-work-production.up.railway.app", "dama-home.up.railway.app", "alfanauti-club.up.railway.app", "dama-group.up.railway.app", "dama-sea-trade.up.railway.app", "dama-shield.up.railway.app", "damalog.up.railway.app", "desilog.up.railway.app"], fidati: ["copilot.microsoft.com"],
    io, api: (metodo, via, corpo) => api(via, metodo === "POST" ? corpo || {} : undefined),
    musica: { acceso: () => pref().musica, metti: (si) => { voluta = si; if (si) preparaAudio(); salvaSuoni({ musica: si, sigla: si }); } },
    tocchi: { acceso: () => pref().tasti, metti: (si) => salvaSuoni({ tasti: si }), suona: (n) => blip({ tocco: "tap", vai: "nav", si: "ok", no: "stop", via: "via", fatto: "ok" }[n]) },
    muto: () => !!S.rec || parlando(), occupato: () => altre() || !!document.querySelector("#sheet.on,#boot") || !!document.activeElement?.matches?.("input,textarea,select"),
    foto: { salva: (b) => foto("/api/foto", b), togli: () => foto("/api/foto/via") }, cambia: (vecchio, nuovo) => api("/api/pin", { vecchio, nuovo }), esci: () => ACT.esci(), dice: (t) => toast(t), chiuso: () => { if (S.reloadDopo) checkVersion(); },
    profili, righe: () => [{ ic: "altro", t: "Impostazioni", s: "Nome, voce, notifiche, AI e copia dei dati", fai: () => go("impostazioni") }, { ic: "scudo", t: "Privacy e Dama Group", s: "I tuoi dati, segnalazioni, permesso per l’AI, elimina account", fai: () => Gruppo.apri() }],
    rientrato: (r) => { if (TOKEN || !r.utente) return; S.utente = r.utente; LS.set("utente", r.utente); S.modo = ""; renderLogin(); },
  });

  /** chi entra su un telefono usato da più persone non trova, e non si porta via, le cose di chi c'era prima: sono già nel cloud di ognuno */
  window.entraPersona = () => {
    const prima = LS.get("persona", ""); if (prima !== S.utente) { LS.set("persona", S.utente); if (prima) for (const k of Object.keys(localStorage)) if (k.startsWith("d10.") && k !== "d10.colori") localStorage.removeItem(k); }
    Colori.di(S.utente); Insieme.entrato(); Societa.entrato();
  };

  /* le notifiche «PIN dimenticato» portano qui: si apre l'elenco delle richieste */
  let apri = false;
  const guarda = () => { if (location.hash !== "#dimenticati") return false; history.replaceState(null, "", "#oggi"); return true; };
  const mostra = () => { if (io()) { profili(); Insieme.apri("richieste"); Insieme.aggiorna(); } };
  if (guarda()) apri = true; // prima che la pagina legga l'indirizzo
  addEventListener("hashchange", () => { if (guarda()) setTimeout(mostra, 60); });
  addEventListener("DOMContentLoaded", () => { if (apri) setTimeout(mostra, 1500); });
  // le righe che si comportano da pulsante rispondono anche alla tastiera
  document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("[role=button][data-insieme]")) { e.preventDefault(); e.target.click(); } });
})();
