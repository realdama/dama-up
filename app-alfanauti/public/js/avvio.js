/* Alfanauti Club · si carica prima di disegnare la pagina: i colori scelti su questo telefono (colori.js è lo stesso file in tutte le app Dama).
   L'app nasce scura e resta scura: con i colori di serie qui non cambia niente, valgono quelli di app.css. */
(() => {
  const { lch, fa, pieno, scritto } = Colori.conti, B = "#ffffff";
  const sposta = (h, l, c = 1) => { const [L, C, H] = lch(h); return fa(L + l, C * c, H); };
  /** a metà strada tra due colori, girando dalla parte più corta */
  const mezzo = (a, b, k = 0.5) => { const [L1, C1, H1] = lch(a), [L2, C2, H2] = lch(b); let d = H2 - H1; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return fa(L1 + (L2 - L1) * k, C1 + (C2 - C1) * k, H1 + d * k); };
  const sotto = (h) => pieno(h, 5.6, B); // sopra ci va una scritta bianca
  /** dai ruoli di colori.js ai nomi di app.css */
  const vars = (r) => {
    const tra = mezzo(r.notte, r.main), giu = sposta(r.fondo, -0.05);
    return {
      "--notte": r.fondo, "--notte0": r.fondo + "00", "--notte2": r.piano, "--notte20": r.piano + "00", "--notte3": r.piano2, "--griglia": sposta(r.fondo, 0.014), "--prugna": r.notte, "--brace": r.sole, "--pesca": r.soleT,
      "--rosso": r.main, "--su-rosso": r.suMain, "--rosso-su": pieno(sposta(r.main, r.suMain === B ? -0.04 : 0.04), 4.6, r.suMain), "--rosso2": r.mainT, "--rosso3": scritto(r.main, [B], 5),
      "--cromo": r.testo2, "--nebbia": scritto(sposta(r.testo2, -0.13), [r.fondo, r.piano, r.barra], 5), "--carbonio": r.barra, "--carb0": r.barra + "00", "--carb9": r.barra + "d9", "--carb2": mezzo(r.barra, r.fondo), "--alto2": r.barra, "--ombra": r.barra + "8c",
      "--ve1": r.piano3, "--ve2": r.piano, "--pg1": giu, "--pg2": r.piano, "--al1": sotto(mezzo(r.notte, r.main, 0.55)) + "70", "--al2": r.notte + "80", "--oggi1": sotto(r.notte), "--oggi2": sotto(tra), "--oggi3": sotto(r.main), "--mia": sotto(mezzo(r.fondo, r.main, 0.6)),
      // i cieli in cima alle pagine: in alto la notte, in basso il colore scelto
      "--tr1": r.notte2, "--tr2": sotto(tra), "--tr3": r.main, "--trm1": sposta(r.notte, 0.02), "--trm2": r.notte2, "--no1": giu, "--no2": sotto(sposta(r.notte, -0.05)), "--no3": sotto(tra), "--nom1": sposta(r.notte, 0.08), "--nom2": r.notte,
      "--aa1": r.notte2, "--aa2": sotto(mezzo(r.notte, r.cielo)), "--aa3": r.sole, "--aam1": r.notte, "--aam2": r.notte2, "--se1": r.notte2, "--se2": sotto(mezzo(r.notte, r.main, 0.35)), "--se3": sotto(sposta(r.main, -0.05)), "--sem1": sposta(r.notte, 0.06), "--sem2": r.notte,
      "--tim": scritto(sposta(r.testo2, -0.2), [r.fondo, r.piano, r.piano2], 4.8), "--tim-si": r.mainT, "--at-f": r.fondo, "--at-1": r.piano, "--at-2": r.piano2, "--at-t": r.testo, "--at-3": r.testo2, "--at-a": r.sole, "--at-s": r.suSole, "--at-r": r.piano3, "--at-v": r.soleT,
    };
  };
  Colori.prepara({
    chiave: "d10.colori", serie: "alfanauti", solo: "scuro", min: 10, mia: { n: "Alfanauti", s: "#12122b", c: "#12122b", m: "#d8101d", a: "#ffb27d", d: "#62b6ff" }, meta: () => "#12122b", vars,
    nomi: { barra: null, verde: null, rosso: null, notte: null, notte2: null }, // app.css usa già questi nomi: --barra è un'altezza, gli altri li scrive vars
    font: "Saira", marchio: "Alfanauti <b>Club</b>", prova: ["Prossima tappa", "Ci sono", "Tessera", "Valida tutto l’anno"], dove: ["Pulsanti e messaggi tuoi", "Date, evidenze, barre"], nota: "Si salvano da soli, su tutti i tuoi telefoni",
    stile: `dialog{border:0;border-radius:22px 22px 0 0;background:var(--x-piano);box-shadow:0 -20px 60px #000b}header{background:none;border:0;padding:14px 14px 8px 20px;color:var(--x-testo)}h2{font:italic 850 27px/1.05 Saira,system-ui,sans-serif;letter-spacing:0;text-shadow:none}
main{padding-inline:20px}h3{margin:26px 0 10px;padding:0;border:0;border-radius:0;box-shadow:none;transform:none;background:none;color:var(--x-testo);font:750 19px/1.2 Saira,system-ui,sans-serif;letter-spacing:0}
.x,.su{border:0;background:#ffffff1a;color:var(--x-testo);width:44px;height:44px}.x:active,.su:active{transform:scale(.95)}
.l{border:0;border-radius:14px;box-shadow:none;background:#ffffff12}.l label+label,.l>*+button,.l>*+a,.l>*+label{border-top:1px solid #ffffff1c}.l svg{color:var(--x-main-t)}.l em{border:0;background:var(--x-main);color:var(--x-su-main)}.l .f{width:9px;height:9px;border-width:2.500px 2.500px 0 0;border-color:var(--x-testo2)}
.b,.z{border:0;border-radius:0;box-shadow:none;clip-path:polygon(12px 0,100% 0,calc(100% - 12px) 100%,0 100%);background:#ffffff21;color:var(--x-testo);font-weight:750}.b.g,.b.p{background:var(--x-main);color:var(--x-su-main)}.b.r{background:#ffffff17;color:#ffaab0}.b:active,.z:active{transform:scale(.98)}.b:focus-visible,.z:focus-visible,button.b.p:focus-visible{outline:0;background:#fff;color:#12122b}
.av{border:0;box-shadow:none;background:var(--x-av,#ffffff1a);color:var(--x-sav,var(--x-testo))}.av b{font:800 36px/1 Saira,sans-serif}.av i{border:3px solid var(--x-piano);background:var(--x-main);color:var(--x-su-main)}.io strong{font:italic 850 25px/1.1 Saira,sans-serif;letter-spacing:0}.io .b{min-height:44px;padding:8px 20px;font-size:15.500px}
.k input,.k select{border:0;border-radius:11px;background-color:#ffffff17;box-shadow:inset 0 0 0 1.500px #ffffff30;color:var(--x-testo);min-height:50px}.k select{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23f6f4f8' stroke-width='2.500'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")}.k option{color:#12122b}.k input:focus,.k select:focus{outline:0;box-shadow:inset 0 0 0 2.500px var(--x-sole-t)}
input.i{border:0;background:#ffffff2e}input.i::before{left:6px;top:6px;background:#fff}input.i:checked{background:#1fb866}
.q,li{border:0;box-shadow:none;border-radius:14px;background:#ffffff12}li svg{color:var(--x-main-t)}.att{border:0;border-left:4px solid var(--x-sole);border-radius:0;background:#ffffff12;color:var(--x-testo);font-weight:600}.att.r{border-color:#ff4b55;background:#ff4b5526;color:#ffd0d3}.att.v{border-color:#1fb866;background:#1fb86626;color:#b9f5d4}.cd{border:0;border-radius:10px;background:#07070d;color:#fff}
.rit{border:0;border-radius:18px}.pv{flex:none;border:0;border-radius:16px;overflow:hidden;margin:0 20px 6px;background:var(--x-fondo)}.pv .bar{font:italic 800 17px/1 Saira,sans-serif;letter-spacing:0}.pv .bar b{font-weight:800;color:var(--x-main-t)}.pv .str{height:3px;background:linear-gradient(90deg,#15996a 33%,#f0ece3 33% 66%,#e83c51 66%)}.pv .m,.pv .p{border:0;border-radius:12px;box-shadow:none;background:var(--x-piano);color:var(--x-testo)}.pv .m span{border:0;border-radius:0;clip-path:polygon(7px 0,100% 0,calc(100% - 7px) 100%,0 100%);padding:4px 14px;background:var(--x-main);color:var(--x-su-main)}.pv .p small{color:var(--x-sole-t)}
.tv button{border:0;border-radius:12px;box-shadow:none;background:#ffffff12;color:var(--x-testo)}.tv button[aria-pressed=true]{box-shadow:inset 0 0 0 2.500px var(--x-sole-t)}.tv i b{border-color:#ffffff70}input[type=color]{border:2px solid #ffffff70;box-shadow:none}`,
    schede: [
      { n: "Colore delle sezioni", voci: [["tappe", "Tappe", (r) => r.mainT], ["tessera", "Tessera", (r) => r.mainT], ["gadget", "Gadget", (r) => r.mainT], ["storia", "Storia", (r) => r.mainT]] },
      { n: "Messaggi", voci: [["mie", "I miei", (r) => r.main], ["sue", "Quelli del club", (r) => r.piano2]] },
    ],
  });
  // il cloud passa dalla cassetta degli attrezzi, come il resto delle cose personali; se un'altra finestra cambia i colori, qui si vede entro cinque secondi
  Colori.collega({ salva: () => window.AlfaAttrezzi?.sincronizza?.() }).segui();
})();
