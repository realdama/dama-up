/* prima di disegnare: i colori scelti su questo telefono (colori.js è lo stesso in tutte le app Dama) */
(function () {
  var sole = function (r) { return r.sole; }, cielo = function (r) { return r.cielo; };
  /* la finestra Colori e quelle comuni, vestite da mare: onda al posto delle strisce, bolle nella testata, cartelli dritti */
  const ONDA = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 12'%3E%3Cpath d='M0 0H40V6Q30 0 20 6T0 6Z'/%3E%3C/svg%3E\") 0 0/34px 11px repeat-x";
  Colori.prepara({
    stile: `header{background:radial-gradient(circle at 74% 30%,#ffffff40 0 6px,transparent 7px),radial-gradient(circle at 82% 66%,#ffffff33 0 4px,transparent 5px),radial-gradient(circle at 67% 70%,#ffffff26 0 9px,transparent 10px),linear-gradient(180deg,color-mix(in srgb,var(--x-main) 55%,var(--x-cielo)),var(--x-main))}h3{transform:none!important}.pv .str{height:11px;background:linear-gradient(var(--x-barra) 0 0) 0 0/100% 0 no-repeat,var(--x-sole);-webkit-mask:${ONDA};mask:${ONDA}}`,
    app: 'seatrade', serie: 'seatrade', nomi: { barra: 'cima' }, // --barra qui è già l'altezza del menu
    mia: { n: 'Dama Sea Trade', s: '#07143f', c: '#e9f6ff', m: '#0b4dff', a: '#ffd400', d: '#22b8ff' },
    font: 'Archivo', titolo: 'Fumetto,Archivo', marchio: 'Dama <b>Sea Trade</b>', meta: function () { return '#07143f'; },
    prova: ['Asta di oggi', 'Nuovo ordine', 'Lampuga', '24 kg a 8,50 €'], dove: ['Titoli, «Nuovo», finestre', 'Pulsanti, etichette, icone'], nota: 'Si salvano da soli, su tutti i tuoi dispositivi',
    vars: function (r) { return { '--sole-chiaro': 'color-mix(in srgb,' + r.sole + ' 55%,#fff)', '--sole-scuro': 'color-mix(in srgb,' + r.sole + ' 88%,#000)' }; }, // la sfumatura dei pulsanti
    dopo: function (r, scuro) { document.documentElement.dataset.tema = scuro ? 'scuro' : 'chiaro'; },
    schede: [
      { n: 'Colore delle pagine', voci: [['oggi', 'Oggi', sole], ['aste', 'Aste', sole], ['ordini', 'Ordini', sole], ['mappa', 'Mappa', sole], ['altro', 'Altro', sole]] },
      { n: 'Colore delle icone', voci: [['ico1', 'Prima', sole], ['ico2', 'Seconda', cielo], ['ico3', 'Terza', '#ffa600'], ['ico4', 'Quarta', '#5fe8bb']] }
    ]
  });
})();
// niente ingrandimento involontario quando si tocca in fretta il PIN o un campo
for (const e of ['gesturestart', 'gesturechange']) document.addEventListener(e, x => x.preventDefault(), { passive: false });
