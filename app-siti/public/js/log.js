/* Il conto del viaggio, il tempo di guida che resta (Reg. CE 561/2006) e la firma di prova. Niente esce dal telefono. */
const $ = (s) => document.querySelector(s), n = (id) => Math.max(0, Number(String($("#" + id).value).replace(",", ".")) || 0);
const euro = (x, c = 2) => x.toLocaleString("it-IT", { style: "currency", currency: "EUR", minimumFractionDigits: c, maximumFractionDigits: c });

function conto() {
  const km = n("km"), gas = (km * n("consumo") * n("gasolio")) / 100, tot = gas + n("pedaggi") + n("ore") * n("orario") + km * n("altro");
  $("#costo").textContent = euro(tot, tot >= 1000 ? 0 : 2); $("#alkm").textContent = km ? euro(tot / km) : "0 €"; $("#soloG").textContent = euro(gas); $("#chiedi").textContent = euro(tot * (1 + n("margine") / 100));
}
$("#conto").addEventListener("input", conto); $("#conto").addEventListener("submit", (e) => e.preventDefault()); conto();

const ore = (h) => { const m = Math.round(h * 60), o = Math.floor(m / 60), r = m % 60; return o ? `${o} h${r ? " " + r : ""}` : `${r} min`; };
const senza = $("#senza"), oggi = $("#oggi");
function guida(ev) {
  let s = Number(senza.value), g = Number(oggi.value); if (g < s) { if (ev?.target === oggi) { s = g; senza.value = Math.min(4.5, s); s = Number(senza.value); } else { g = s; oggi.value = g; } }
  const pausa = 4.5 - s, normale = 9 - g, lunga = 10 - g, primo = Math.max(0, Math.min(pausa, normale > 0 ? normale : lunga));
  $("#senzaT").textContent = ore(s); $("#oggiT").textContent = ore(g); $("#resta").textContent = ore(primo);
  $("#restaT").textContent = primo <= 0 ? (lunga <= 0 ? "per oggi basta" : "ora fermati") : pausa <= (normale > 0 ? normale : lunga) ? "prima della pausa" : "poi finisci la giornata";
  const o = $("#orologio"); o.style.setProperty("--p", String(100 - (primo / 4.5) * 100)); o.classList.toggle("stop", primo <= 0);
  $("#dice").textContent = lunga <= 0 ? "Sei a 10 ore: è il massimo, e solo due volte a settimana. Adesso riposo." : normale <= 0 ? `Le 9 ore sono finite. Puoi arrivare a 10 solo se questa settimana non l’hai già fatto due volte: ti restano ${ore(lunga)}.` : pausa <= 0 ? `Fermati 45 minuti. Dopo, oggi puoi guidare ancora ${ore(normale)}.` : `Oggi puoi guidare ancora ${ore(normale)}, ${pausa <= normale ? `con 45 minuti di pausa entro ${ore(pausa)}` : "senza altre pause obbligatorie"}.`;
}
senza.addEventListener("input", guida); oggi.addEventListener("input", guida); guida();

const tela = $("#tela"), c = tela.getContext("2d"), ok = $("#conferma"), timbro = $("#timbro"); let giu = false, segni = 0, prima = null, fatta = false;
c.lineCap = c.lineJoin = "round"; c.strokeStyle = "#0b0d10"; c.lineWidth = 5;
const punto = (e) => { const r = tela.getBoundingClientRect(); return [((e.clientX - r.left) * tela.width) / r.width, ((e.clientY - r.top) * tela.height) / r.height]; };
tela.addEventListener("pointerdown", (e) => { if (fatta) return; giu = true; prima = punto(e); tela.setPointerCapture(e.pointerId); c.beginPath(); c.arc(prima[0], prima[1], 2.4, 0, 7); c.fill(); });
tela.addEventListener("pointermove", (e) => { if (!giu) return; const p = punto(e); c.beginPath(); c.moveTo(...prima); c.lineTo(...p); c.stroke(); segni += Math.hypot(p[0] - prima[0], p[1] - prima[1]); prima = p; ok.disabled = segni < 60; });
for (const t of ["pointerup", "pointercancel"]) tela.addEventListener(t, () => { giu = false; });
$("#cancella").addEventListener("click", () => { c.clearRect(0, 0, tela.width, tela.height); segni = 0; fatta = false; ok.disabled = true; timbro.hidden = true; });
ok.addEventListener("click", () => { fatta = true; ok.disabled = true; timbro.textContent = "Consegnata alle " + new Date().toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }); timbro.hidden = false; });
