/* prima di disegnare: i colori scelti su questo telefono (colori.js è lo stesso in tutte le app Dama) */
Colori.prepara({
  app: "gruppo", serie: "gruppo", mia: { n: "Dama Group", s: "#0b2d96", c: "#e2eaff", m: "#ff6d00", a: "#ffa72b", d: "#3f8cff" }, font: "Barlow", titolo: "Bangers", marchio: "DAMA <b>GROUP</b>", meta: function () { return "#04123f"; },
  prova: ["Dama Work", "Online", "Tutte insieme", "Cinque app su cinque"], dove: ["Caselle, pulsanti, menu", "Etichette e numeri"], nota: "Si salvano da soli, su tutti i tuoi telefoni",
  dopo: function (r, scuro) { document.documentElement.dataset.tema = scuro ? "scuro" : "chiaro"; }
});
// niente ingrandimento involontario quando si tocca in fretta il PIN o un campo
for (const e of ["gesturestart", "gesturechange"]) document.addEventListener(e, function (x) { x.preventDefault(); }, { passive: false });
