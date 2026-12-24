/* prima di disegnare: i colori scelti su questo telefono (colori.js è lo stesso in tutte le app Dama). DamaLog nasce scura. */
(function () {
  try { if (!localStorage.getItem("colori.desilog")) localStorage.setItem("colori.desilog", JSON.stringify({ q: 0, t: "scuro" })); } catch (e) {}
  Colori.prepara({
    app: "desilog", serie: "desilog", mia: { n: "DamaLog", s: "#060708", c: "#eef0f2", m: "#ccff00", a: "#ccff00", d: "#8fd3ff" },
    font: "-apple-system,system-ui,sans-serif", titolo: "Titolo,system-ui,sans-serif", marchio: "Dama<b>Log</b>",
    meta: function () { return "#000000"; }, prova: ["In turno da", "Inizia turno", "4 h 30", "Dama Group"],
    dove: ["Pulsanti principali e turno", "Evidenze e numeri"], nota: "Si salvano da soli su questo telefono",
  });
})();
for (const e of ["gesturestart", "gesturechange"]) document.addEventListener(e, (x) => x.preventDefault(), { passive: false });
