/* prima di disegnare: i colori scelti su questo telefono (colori.js è lo stesso in tutte le app Dama) */
(function () {
  Colori.prepara({
    app: "shield", serie: "shield", mia: { n: "Dama Shield", s: "#0a1433", c: "#dbe6ff", m: "#2350ff", a: "#ffd43b", d: "#2bd9ff" },
    font: "system-ui,-apple-system,sans-serif", titolo: "Fumetto,system-ui,sans-serif", marchio: "Dama <b>Shield</b>",
    meta: function () { return "#0b1433"; }, prova: ["Controlla un link", "Controlla", "Nessun pericolo", "Dama Group"],
    dove: ["Pulsanti principali", "Etichette e titoli"], nota: "Si salvano da soli su questo telefono",
  });
})();
for (const e of ["gesturestart", "gesturechange"]) document.addEventListener(e, (x) => x.preventDefault(), { passive: false });
