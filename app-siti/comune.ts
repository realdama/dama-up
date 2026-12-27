/* I siti di Dama Group: la cornice uguale per tutti (testa, menu, modulo per scrivere, piede) e gli attrezzi delle pagine.
   Ogni sito ha i suoi colori, i suoi caratteri e la sua pagina in pagine/. Le pagine le fa il server: si leggono anche senza JavaScript. */
export const e = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
export const dati = (id: string, o: unknown) => `<script type="application/json" id="${id}">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;
export const euro = (n: number) => n.toLocaleString("it-IT", { style: "currency", currency: "EUR", minimumFractionDigits: Number.isInteger(n) ? 0 : 2 });
export const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];

const DIS: Record<string, string> = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', via: '<path d="m6 6 12 12M18 6 6 18"/>', cerca: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>',
  dx: '<path d="m9 5 7 7-7 7"/>', sx: '<path d="m15 5-7 7 7 7"/>', giu: '<path d="m5 9 7 7 7-7"/>', ok: '<path d="m5 13 4.500 4.500L19 7"/>', no: '<path d="m7 7 10 10M17 7 7 17"/>', manda: '<path d="M4 12 20 4l-5 16-3.500-6.500z"/>', scarica: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
};
export const ic = (n: string, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DIS[n]}</svg>`;

/** app = dove si apre l'app; sito = la via qui dentro (oppure un indirizzo, se il sito sta da un'altra parte) */
export type Marchio = { k: string; nome: string; riga: string; per: string; colore: string; su: string; gruppo: string; sito?: string; app?: string; tasto?: string };
const U = (k: string, d: string) => process.env["URL_" + k] || d;
/* L'ordine è quello delle pedine sulla scacchiera. Chi non ha ancora un indirizzo non compare. */
export const MARCHI: Marchio[] = ([
  { k: "sea-trade", nome: "Dama Sea Trade", riga: "Aste, ordini e conti del pesce", per: "Per chi compra e vende pesce. Con 173 specie spiegate una per una.", colore: "#0f47c4", su: "#ffffff", gruppo: "Lavoro", sito: "/sea-trade", app: "https://dama-sea-trade.up.railway.app" },
  { k: "zampa", nome: "Dama Zampa", riga: "Toelettatura e addestramento", per: "Per i cani e per chi ci vive insieme. Listino chiaro, taglia per taglia.", colore: "#a8ff00", su: "#0c0d0b", gruppo: "Cani", sito: "/zampa" },
  { k: "damalog", nome: "DamaLog", riga: "Logistica dei camion", per: "Per autisti e uffici: turni, consegne con la firma e preventivi.", colore: "#12151a", su: "#c8ff00", gruppo: "Lavoro", sito: "/damalog", app: "https://damalog.up.railway.app" },
  { k: "work", nome: "Dama Work", riga: "Ore e turni della squadra", per: "Per chi lavora in squadra: entri, esci, e le ore si contano da sole.", colore: "#ffd21f", su: "#14110a", gruppo: "Lavoro", sito: "/work", app: "https://dama-work-production.up.railway.app" },
  { k: "damessence", nome: "Damessence", riga: "Bombe da bagno, saponi e profumi", per: "Il negozio di Mr Dama: colori forti e schiuma alta.", colore: "#ff0fae", su: "#ffffff", gruppo: "Negozi", app: U("DAMESSENCE", ""), tasto: "Entra nel negozio" },
  { k: "ilovebags", nome: "I love Bags", riga: "Borse", per: "Borse pop, ognuna con il suo nome e il suo colore.", colore: "#ffa8f0", su: "#0b0b0f", gruppo: "Negozi", app: U("ILOVEBAGS", ""), tasto: "Entra nel negozio" },
  { k: "shop", nome: "Dama Shop", riga: "Le cose di Dama", per: "Damiere, magliette, tazze e adesivi del gruppo.", colore: "#6a1fe0", su: "#ffd91a", gruppo: "Negozi", app: U("SHOP", ""), tasto: "Entra nel negozio" },
  { k: "shield", nome: "Dama Shield", riga: "Contro truffe e file pericolosi", per: "Per tutti, gratis: incolli un messaggio e ti dice se è una truffa.", colore: "#2f6bff", su: "#ffffff", gruppo: "Per tutti", app: "https://dama-shield.up.railway.app" },
  { k: "wallet", nome: "Dama Wallet", riga: "Le tessere in tasca", per: "Tessere, biglietti e buoni in un posto solo, con il codice grande.", colore: "#12c98a", su: "#04241a", gruppo: "Per tutti", app: U("WALLET", "") },
  { k: "meteo", nome: "Dama Meteo", riga: "Il tempo, vestito da Mr Dama", per: "Dimmi dove sei: ti dico come vestirti.", colore: "#38b6ff", su: "#04203a", gruppo: "Per tutti", app: U("METEO", "") },
  { k: "social", nome: "Dama Social", riga: "La bacheca di chi conosci", per: "Foto, sondaggi e storie, solo tra persone invitate.", colore: "#ff5a36", su: "#ffffff", gruppo: "Per tutti", app: U("SOCIAL", "") },
  { k: "gioco", nome: "Dama Gioco", riga: "La dama italiana", per: "Contro Mr Dama o contro chi hai accanto.", colore: "#e5202e", su: "#fff4dc", gruppo: "Per tutti", app: U("GIOCO", ""), tasto: "Gioca" },
  { k: "home", nome: "Dama Home", riga: "La casa in una mano", per: "Luci, clima, telecamere e spesa di tutta la famiglia.", colore: "#55cdf5", su: "#04243a", gruppo: "Casa e persone", app: "https://dama-home.up.railway.app" },
  { k: "stelvio", nome: "Stelvio", riga: "Il maggiordomo personale", per: "Agenda, medicine e scadenze: tu chiedi, lui ricorda.", colore: "#7c3bff", su: "#ffffff", gruppo: "Casa e persone", app: "https://stelvio-production.up.railway.app" },
  { k: "alfanauti", nome: "Alfanauti Club", riga: "Il club degli alfisti", per: "Raduni, tessere e divise. Si guarda anche senza iscriversi.", colore: "#c4122f", su: "#ffffff", gruppo: "Club", app: "https://alfanauti-club.up.railway.app", tasto: "Entra nel club" },
  { k: "store", nome: "Dama Store", riga: "Tutte le app da installare", per: "Scegli il telefono che hai: ti accompagna passo passo.", colore: "#ff6d00", su: "#04123f", gruppo: "Per tutti", app: "https://le-app-dama.up.railway.app", tasto: "Apri lo store" },
] as Marchio[]).filter((m) => m.sito || m.app);

export type Sito = {
  k: string; via: string; nome: string; titolo: string; descr: string; tema: string; largo: [number, number]; riga: string;
  voci: [string, string][]; azione: [string, string]; app?: string; css: string;
};
export type Pagina = { titolo?: string; descr?: string; corpo: string; img?: string; js?: string[]; indice?: boolean; stato?: number; ld?: unknown; classe?: string };

export function cornice(s: Sito, via: string, p: Pagina, o: { base: string; v: string; csp: string; sicure: Record<string, string>; societa: Record<string, string> }) {
  const titolo = p.titolo ? `${p.titolo}, ${s.nome}` : s.titolo, d = p.descr || s.descr, v = "?v=" + o.v, foto = o.base + (p.img || `/m/${s.k}/condividi.jpg`), z = o.societa;
  const nav = s.voci.map(([h, n]) => `<a href="${h}"${via === h ? ' aria-current="page"' : ""}>${e(n)}</a>`).join("");
  const altri = MARCHI.filter((m) => m.k !== s.k).map((m) => `<a href="${m.sito || m.app}" title="${e(m.nome)}"><img src="/m/icone/${m.k}.webp${v}" alt="${e(m.nome)}" width="56" height="56" loading="lazy" decoding="async"></a>`).join("");
  const contatti = [z.titolare, z.indirizzo, z.piva && `P. IVA ${z.piva}`].filter(Boolean).map(e).join(", "), via2 = [z.telefono && `<a href="tel:${e(z.telefono.replace(/[^+\d]/g, ""))}">${e(z.telefono)}</a>`, z.email && `<a href="mailto:${e(z.email)}">${e(z.email)}</a>`].filter(Boolean).join(" ");
  const html = `<!doctype html><html lang="it" class="s-${s.k}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${e(titolo)}</title><meta name="description" content="${e(d)}">${p.indice === false ? '<meta name="robots" content="noindex">' : o.base ? `<link rel="canonical" href="${o.base}${via}">` : ""}<meta name="theme-color" content="${s.tema}"><meta property="og:type" content="website"><meta property="og:locale" content="it_IT"><meta property="og:site_name" content="${e(s.nome)}"><meta property="og:title" content="${e(titolo)}"><meta property="og:description" content="${e(d)}"><meta property="og:image" content="${e(foto)}"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/m/${s.k}/favicon.png${v}"><link rel="apple-touch-icon" href="/m/${s.k}/icona-180.png${v}"><link rel="stylesheet" href="/css/comune.css${v}"><link rel="stylesheet" href="/css/${s.css}.css${v}">${p.ld ? `<script type="application/ld+json">${JSON.stringify(p.ld).replace(/</g, "\\u003c")}</script>` : ""}</head><body${p.classe ? ` class="${p.classe}"` : ""}>
<a class="salta" href="#pagina">Vai al contenuto</a>
<header class="cima"><div class="dentro"><a class="marchio" href="${s.via}" aria-label="${e(s.nome)}, pagina iniziale">${s.riga}</a><nav class="largo" aria-label="Pagine">${nav}</nav><a class="b primo" href="${s.azione[0]}">${e(s.azione[1])}</a><details class="menu"><summary aria-label="Menu">${ic("menu", 26)}</summary><nav aria-label="Menu">${nav}${s.app ? `<a href="${s.app}">Apri l’app</a>` : ""}</nav></details></div></header>
<main id="pagina" tabindex="-1">${p.corpo}</main>
<footer class="fondo"><div class="dentro">
<div class="fondo-su"><div class="di"><img src="/gruppo.svg" alt="" width="64" height="72" loading="lazy"><p><b>${s.k === "gruppo" ? "Dama Group" : `${e(s.nome)} è un marchio di Dama Group`}</b>${contatti ? `<span>${contatti}</span>` : ""}${via2 ? `<span>${via2}</span>` : ""}</p></div>
<nav class="legge" aria-label="Regole">${s.k === "gruppo" ? "" : '<a href="/">Dama Group</a>'}<a href="/privacy">Privacy</a><a href="/condizioni">Condizioni</a>${s.k === "sea-trade" ? '<a href="/sea-trade/foto">Chi ha fatto le foto</a>' : ""}</nav></div>
<nav class="altri" aria-label="Gli altri marchi di Dama Group">${altri}</nav></div></footer>
${(p.js || []).map((f) => `<script type="module" src="/js/${f}.js${v}"></script>`).join("")}<script type="module" src="/js/comune.js${v}"></script></body></html>`;
  return new Response(html, { status: p.stato || 200, headers: { ...o.sicure, "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": o.csp, "Cache-Control": "no-cache" } });
}

/** il modulo per scrivere: funziona anche senza JavaScript, il messaggio arriva nell'app Dama Group */
export function scrivi(s: Sito, t: { titolo: string; testo: string; tasto: string; campi?: string; segno?: string; esempio?: string }) {
  return `<section class="scrivi" id="scrivi"><div class="dentro"><div class="invito"><h2>${t.titolo}</h2><p>${e(t.testo)}</p></div>
<form method="post" action="/scrivi" data-scrivi><input type="hidden" name="da" value="${s.k}">${t.campi || ""}
<label class="campo"><span>Come ti chiami</span><input name="nome" required maxlength="60" autocomplete="name"></label>
<label class="campo"><span>Email o telefono, per risponderti</span><input name="contatto" required maxlength="120" autocomplete="email"></label>
<label class="campo pieno"><span>Il tuo messaggio</span><textarea name="testo" rows="4" maxlength="1200" required placeholder="${e(t.esempio || "")}"></textarea></label>
<label class="miele" aria-hidden="true">Lascia vuoto<input name="sito" tabindex="-1" autocomplete="off"></label>
<div class="pieno manda"><button class="b primo grande" type="submit">${e(t.tasto)}</button><p>Usiamo questi dati solo per risponderti. <a href="/privacy">Privacy</a></p></div><p class="esito pieno" role="status"></p></form></div></section>`;
}
