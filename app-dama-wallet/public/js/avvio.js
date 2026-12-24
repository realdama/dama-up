/* prima di disegnare: i colori scelti su questo telefono (colori.js è lo stesso in tutte le app Dama) */
(function () {
  Colori.prepara({
    app: "wallet", serie: "wallet", mia: { n: "Dama Wallet", s: "#062417", c: "#dff7e8", m: "#0f7a39", a: "#ffc83d", d: "#5ee39a" },
    font: "system-ui,-apple-system,sans-serif", titolo: "Fumetto,system-ui,sans-serif", marchio: "Dama <b>Wallet</b>",
    meta: function () { return "#072a1a"; }, prova: ["Saldo del mese", "Aggiungi", "1.250,00 €", "Dama Group"],
    dove: ["Saldo e pulsanti principali", "Etichette e titoli"], nota: "Si salvano da soli su questo telefono",
  });
  try { if (localStorage.getItem("wallet.nascondi") === "1") document.documentElement.classList.add("nascondi"); } catch (e) {}
})();
for (const e of ["gesturestart", "gesturechange"]) document.addEventListener(e, (x) => x.preventDefault(), { passive: false });
