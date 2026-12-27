/* Il prezzo: razza o taglia, pelo e pack. Le cifre sono quelle della locandina. */
const $ = (s) => document.querySelector(s), L = JSON.parse($("#listino").textContent), F = $("#conto"), v = (n) => Number(F.elements[n].value);
const semplice = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f’']/g, "").trim();
const RAZZE = L.taglie.flatMap((t, i) => t.razze.map((r) => [semplice(r), i, r]));
/** come le chiama la gente */
const ALTRI = { barboncino: "barbone nano", pitbull: "american pit bull terrier", "pit bull": "american pit bull terrier", amstaff: "american staffordshire terrier", husky: "siberian husky", bassotto: "bassotto standard", chiwawa: "chihuahua", westie: "west highland white terrier", corgi: "welsh corgi pembroke", lupo: "pastore tedesco", maltesino: "maltese" };
let razza = "";
function conta() {
  const t = v("taglia"), p = v("pelo"), k = v("pack"), resto = `, pelo ${L.peli[p].toLowerCase()}, Pack ${L.pack[k]}`, che = (razza || L.taglie[t].nome) + resto;
  $("#dice").textContent = che; $("#tot").textContent = 10 * (t + 1) + 10 * p + 10 * k + " €";
  const c = $("#cane"); if (c && !c.dataset.mio) c.value = che;
}
function trova(q) {
  const s = semplice(q); if (s.length < 3) return null; const u = ALTRI[s] || s;
  return RAZZE.find(([r]) => r === u) || RAZZE.find(([r]) => r.startsWith(u)) || RAZZE.find(([r]) => r.includes(u)) || null;
}
$("#razza").addEventListener("input", (e) => { const t = trova(e.target.value); razza = t ? t[2] : ""; if (t) F.elements.taglia.value = String(t[1]); conta(); });
F.addEventListener("change", (e) => { if (e.target.name === "taglia") { razza = ""; $("#razza").value = ""; } conta(); });
F.addEventListener("submit", (e) => e.preventDefault());
$("#cane")?.addEventListener("input", (e) => { e.target.dataset.mio = "1"; });
conta();
