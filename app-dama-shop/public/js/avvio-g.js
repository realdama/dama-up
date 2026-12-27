/* prima di disegnare la gestione: i colori scelti su questo telefono (colori.js è lo stesso in tutte le app Dama) */
(function () {
  var k = document.documentElement.className.replace("m-", "").trim(), T = {
    damessence: { n: "Damessence", s: "#3a0c2c", c: "#ffe6f6", m: "#ff0fae", a: "#ffe11a", d: "#3fdcff", t: "Titan", b: "#1a0014" },
    ilovebags: { n: "I love Bags", s: "#1d1220", c: "#ffeefb", m: "#ffa8f0", a: "#d91239", d: "#7fe3ff", t: "Lilita", b: "#0b0b0f" },
    shop: { n: "Dama Shop", s: "#2a0a5e", c: "#efe6ff", m: "#6a1fe0", a: "#ffd91a", d: "#5fe3ff", t: "Bangers", b: "#2a0a5e" },
  }[k];
  Colori.prepara({
    app: k + "-g", serie: k, mia: { n: T.n, s: T.s, c: T.c, m: T.m, a: T.a, d: T.d }, font: "Nunito,system-ui,sans-serif", titolo: T.t + ",Nunito,sans-serif", marchio: T.n,
    meta: function () { return T.b; }, prova: ["Un ordine nuovo", "Apri", "Pronto da spedire", "Gestione"], dove: ["Pulsanti principali", "Etichette e numeri"], nota: "Si salvano da soli su questo telefono",
  });
})();
