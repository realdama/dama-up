/* Dama Zampa · profilo, foto, musica e suoni, PIN dimenticato, telefoni collegati.
   Le finestre stanno in insieme.js e colori.js, uguali in tutte le app Dama: qui si collegano al salone.
   La pagina chiama ZampaAvvio una volta sola, prima di partire, e le passa le sue funzioni. */
(() => {
  const V = new URL(document.currentScript.src).searchParams.get("v") || "1";
  window.ZampaAvvio = (P) => {
    const { Insieme, Colori, Legame } = window;
    const chiedi = async (...a) => { try { return await P.rpc(...a); } catch (e) { throw e.status ? e : Error("Sei senza rete: riprova quando torna"); } };
    Insieme.prepara({
      app: "zampa", nome: "Dama Zampa", indirizzo: "app-production-4073aa21.up.railway.app", segreto: "PIN", chi: "Il tuo nome",
      sorelle: ["dama-work-production.up.railway.app", "dama-home.up.railway.app", "stelvio-production.up.railway.app", "alfanauti-club.up.railway.app", "dama-group.up.railway.app", "damalog.up.railway.app", "dama-shield.up.railway.app", "dama-sea-trade.up.railway.app"],
      io: () => { const u = P.io(); return u && { nome: u.nome, ruolo: u.ruolo === "admin" ? "Amministratore" : "Operatore", foto: P.foto(u), colore: u.colore || "" }; },
      api: (metodo, via, corpo) => chiedi(via, metodo === "POST" ? corpo || {} : undefined),
      musica: { file: "/public/zampa-rock.m4a?v=" + V, inizio: 0, fine: 16.842109, volume: 0.24 },
      foto: { salva: async (_, dati) => { let via; try { via = await P.carica(dati); } catch (e) { throw e.status ? e : Error("Sei senza rete: riprova quando torna"); } await P.salva({ avatar: via }); }, togli: () => P.salva({ avatar: "iniziali" }) },
      cambia: (vecchio, nuovo) => chiedi("/api/pin", { vecchio, nuovo }), esci: P.esci, dice: P.dice, occupato: P.occupato, chiuso: P.chiuso,
      persone: () => P.persone().map((p) => p.nome), profili: () => P.persone().map(({ id, nome }) => ({ id, nome })),
      righe: () => [{ ic: "altro", t: "Personalizza", s: "Nome, colore, orari, team e dati", fai: () => P.vai("impostazioni") }, ...Legame.righe()],
      rientrato: (r) => P.scegli(r.uid), // dopo il codice si torna al proprio PIN
    });
    Legame.prepara({ nome: "Dama Zampa", segreto: "PIN", dice: P.dice, chiuso: P.chiuso, api: (metodo, via, corpo) => chiedi(via, metodo === "POST" ? corpo || {} : undefined) });
    return {
      /** appena si sa chi è entrato. Chi entra su un telefono usato da più persone non trova, e non si porta via, le cose di chi c'era prima: sono già nel cloud di ognuno */
      entra(id) {
        try { const prima = localStorage.getItem("dg.persona"); if (prima !== id) { localStorage.setItem("dg.persona", id); if (prima) for (const k of Object.keys(localStorage)) if (k.startsWith("d10.") && k !== "d10.colori2") localStorage.removeItem(k); } } catch {}
        Colori.di(id); Insieme.entrato(); Legame.entrato(!!id);
      },
      /** dal cloud, subito: una richiesta di PIN dimenticato, un accesso da un telefono nuovo, una foto o un nome cambiati, oppure questo telefono è stato scollegato */
      novita(cosa) {
        if (cosa === "fuori" || cosa === "profili") return P.allinea();
        Insieme.aggiorna().then(() => { if (cosa === "richiesta" && Insieme.stato?.richieste?.length) P.dice("PIN dimenticato: una persona aspetta le istruzioni"); });
      },
    };
  };
})();
