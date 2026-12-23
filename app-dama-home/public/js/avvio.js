/* prima di disegnare: i colori scelti su questo telefono (colori.js è lo stesso in tutte le app Dama) */
(function () {
  try { // chi aveva già scelto chiaro o scuro lo ritrova nella finestra Colori
    var t = JSON.parse(localStorage.getItem('dh_tema')); if ((t === 'giorno' || t === 'notte') && !localStorage.getItem('colori.home')) localStorage.setItem('colori.home', JSON.stringify({ q: 1, t: t === 'notte' ? 'scuro' : 'chiaro' })); localStorage.removeItem('dh_tema');
  } catch (e) {}
  var PAGINE = ['casa', 'dispositivi', 'chat', 'messaggi', 'gestione', 'altro'], sole = function (r) { return r.sole; }, diSerie = function () { var v = Colori.valore; return (!v.p || v.p === 'home') && !v.f && !v.m && !v.a; };
  Colori.prepara({
    app: 'home', serie: 'home', mia: { n: 'Dama Home', s: '#24165c', c: '#55cdf5', m: '#7a4cef', a: '#ffd23f', d: '#2ec4f1', t: '#4a1fc4' },
    nomi: { barra: null, verde: null, giallo: null }, // qui --barra è l'altezza del menu, --giallo l'evidenza, --verde i link
    font: 'Testo', titolo: 'Titoli', marchio: 'Dama <b>Home</b>', meta: function (scuro) { return scuro ? '#24165C' : '#55CDF5'; },
    prova: ['Luce salotto', 'Accesa', 'In casa', '21 gradi'], dove: ['Scelte, link e tasto Parla', 'Pulsanti, luci accese, menu'], nota: 'Si salvano da soli, su tutti i tuoi dispositivi',
    vars: function (r, scuro) {
      return {
        '--ink': r.k, '--punti': 'color-mix(in oklab,' + r.fondo + ' 87%,' + (scuro ? '#fff' : '#000') + ')', '--carta': r.piano, '--carta2': scuro ? r.piano2 : r.piano3, '--riga': scuro ? '#ffffff2e' : r.k + '2b', '--tenue': r.testo2,
        '--giallo': r.sole, '--su-giallo': r.suSole, '--su-menu': r.suSole, '--viola': r.main, '--su-viola': r.suMain, '--mic': r.main, '--su-mic': r.suMain, '--verde': scuro ? r.soleT : r.mainT,
        '--acceso': r.sole, '--acceso-t': r.soleT, '--acceso-f': 'color-mix(in oklab,' + r.sole + ' 24%,' + r.piano + ')'
      };
    },
    dopo: function (r, scuro) { // i titoli hanno il contorno scuro: il colore scelto si schiarisce quanto basta per leggerli
      var d = document.documentElement, s = Colori.valore.s || {}; d.dataset.tema = scuro ? 'notte' : 'giorno';
      PAGINE.forEach(function (k) { if (s[k]) d.style.setProperty('--t-' + k, Colori.conti.scritto(s[k], ['#1b1230'], 6)); else d.style.removeProperty('--t-' + k); });
    },
    schede: [
      { n: 'Colore delle pagine', voci: [['casa', 'Casa', sole], ['dispositivi', 'Dispositivi', sole], ['chat', 'Parla', function (r) { return diSerie() ? '#e11d48' : r.main; }], ['messaggi', 'Chat', sole], ['gestione', 'Note e spesa', sole], ['altro', 'Menu', sole]] },
      { n: 'Dispositivi accesi', voci: [['luci', 'Luci', sole], ['prese', 'Prese e interruttori', '#3ddc84'], ['tv', 'TV e musica', '#c6a7ff'], ['caldo', 'Riscaldamento', '#ff8a3d'], ['tende', 'Tapparelle', '#ffb3d1']] },
      { n: 'Riquadri di Note e spesa', voci: [['nota', 'Note', '#ffe14d'], ['spesa', 'Spesa', '#6fe8a4'], ['ricordo', 'Da ricordare', '#ff9dc2'], ['faccenda', 'Faccende', '#ffb25e'], ['scadenza', 'Scadenze', '#c9aeff'], ['manutenzione', 'Manutenzioni', '#5fe3d3'], ['bacheca', 'Bacheca', '#ff9c8a'], ['contatto', 'Contatti', '#c6ee5a']] }
    ]
  });
})();
