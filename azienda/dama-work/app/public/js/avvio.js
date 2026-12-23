/* prima di disegnare: i colori scelti su questo telefono (colori.js è lo stesso in tutte le app Dama) */
(function () {
  try { // chi aveva già scelto chiaro o scuro lo ritrova nella finestra Colori
    var t = localStorage.getItem('dw.tema'); if ((t === 'chiaro' || t === 'scuro') && !localStorage.getItem('colori.work')) localStorage.setItem('colori.work', JSON.stringify({ q: 1, t: t })); localStorage.removeItem('dw.tema');
  } catch (e) {}
  var buio = function (r) { return r.testo === '#ffffff'; }, sole = function (r) { return r.sole; };
  Colori.prepara({
    app: 'work', serie: 'work', nomi: { barra: 'cima' }, // --barra qui è già l'altezza del menu
    font: 'Archivo', titolo: 'Fumetto,Archivo', marchio: 'Dama <b>Work</b>', meta: function () { return '#0b1020'; },
    prova: ['Ore di oggi', 'Entra ora', 'Settimana', '32 ore su 40'], dove: ['Titoli, «Metti ore», finestre', 'Pulsanti, etichette, icone'], nota: 'Si salvano da soli, su tutti i tuoi dispositivi',
    vars: function (r) { return { '--sole-chiaro': 'color-mix(in srgb,' + r.sole + ' 55%,#fff)', '--sole-scuro': 'color-mix(in srgb,' + r.sole + ' 88%,#000)' }; }, // la sfumatura dei pulsanti
    dopo: function (r, scuro) { document.documentElement.dataset.tema = scuro ? 'scuro' : 'chiaro'; },
    schede: [
      { n: 'Colore delle schede', voci: [['oggi', 'Oggi', sole], ['schede', 'Schede', sole], ['conti', 'Conti', sole], ['altro', 'Altro', sole]] },
      { n: 'Colore delle ore', voci: [['ord', 'Ore normali', function (r) { return buio(r) ? '#4fb4ff' : '#1f7fe0'; }], ['ext', 'Ore in più', function (r) { return buio(r) ? '#ff8a2a' : '#f26a12'; }]] },
      { n: 'Colore delle icone', voci: [['ico1', 'Prima', sole], ['ico2', 'Seconda', function (r) { return r.cielo; }], ['ico3', 'Terza', '#ff8a7a'], ['ico4', 'Quarta', '#5fe8bb']] }
    ]
  });
})();
// niente ingrandimento involontario quando si tocca in fretta il PIN o un campo
for (const e of ['gesturestart', 'gesturechange']) document.addEventListener(e, x => x.preventDefault(), { passive: false });
