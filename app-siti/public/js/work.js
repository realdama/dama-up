/* Il cartellino che corre, la settimana e i messaggi che diventano ore. Tutto resta sulla pagina. */
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], due = (x) => String(x).padStart(2, "0");
const euro = (x) => x.toLocaleString("it-IT", { style: "currency", currency: "EUR" }), ora = (d) => `${due(d.getHours())}:${due(d.getMinutes())}`;

const C = $("#cartellino"), T = $("#timbra"); let inizio = 0, giro = 0;
const metti = (id, t) => { const x = $(id); x.textContent = t; x.classList.remove("timbro"); void x.offsetWidth; x.classList.add("timbro"); };
const corre = () => { const s = Math.floor((Date.now() - inizio) / 1000); $("#totale").textContent = `${Math.floor(s / 3600)}:${due(Math.floor(s / 60) % 60)}:${due(s % 60)}`; };
T.addEventListener("click", () => {
  if (!inizio) { inizio = Date.now(); $("#uscita").textContent = "--:--"; $("#uscita").classList.remove("timbro"); metti("#entrata", ora(new Date())); C.classList.add("dentro-turno"); T.textContent = "Esci"; corre(); giro = setInterval(corre, 1000); return; }
  clearInterval(giro); corre(); inizio = 0; metti("#uscita", ora(new Date())); C.classList.remove("dentro-turno"); T.textContent = "Rientra";
});

const scritte = (h) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)} h${m % 60 ? " " + due(m % 60) : ""}`; };
function settimana() {
  const tot = $$("#conto output").reduce((n, o) => n + Number(o.dataset.ore), 0), paga = Math.max(0, Number(String($("#paga").value).replace(",", ".")) || 0);
  $("#oreT").textContent = scritte(tot); $("#euroT").textContent = euro(tot * paga);
}
$("#conto").addEventListener("click", (e) => {
  const b = e.target.closest("[data-passo]"); if (!b) return; const li = b.closest("li"), o = li.querySelector("output"), v = Math.min(12, Math.max(0, Number(o.dataset.ore) + Number(b.dataset.passo)));
  o.dataset.ore = v; o.textContent = String(v).replace(".", ","); li.querySelector("i").style.setProperty("--h", v / 12); settimana();
});
for (const o of $$("#conto output")) o.textContent = o.dataset.ore.replace(".", ",");
$("#conto").addEventListener("submit", (e) => e.preventDefault()); $("#paga").addEventListener("input", settimana); settimana();

/** «Luca 8-12 13-17», «Marta 7:30/15», «Gianni 9-13 e 15-19.30», «Sara riposo» */
export function leggi(riga) {
  const m = riga.match(/^\s*([\p{L}][\p{L}'’ ]*?)\s*[:,-]?\s*(?=\d|riposo|ferie|malattia|libera|libero)(.*)$/iu); if (!m) return null;
  const resto = m[2], f = resto.match(/^(riposo|ferie|malattia|libera|libero)/i); if (f) return { chi: m[1].trim(), quando: f[1].toLowerCase(), min: 0 };
  let min = 0; const pezzi = [];
  for (const x of resto.matchAll(/(\d{1,2})(?:[:.,](\d{2}))?\s*(?:-|–|\/|alle|a)\s*(\d{1,2})(?:[:.,](\d{2}))?/gi)) {
    const a = +x[1] * 60 + +(x[2] || 0); let b = +x[3] * 60 + +(x[4] || 0); if (+x[1] > 24 || +x[3] > 24 || +(x[2] || 0) > 59 || +(x[4] || 0) > 59) continue; if (b <= a) b += 1440;
    min += b - a; pezzi.push(`${x[1]}:${x[2] || "00"}-${x[3]}:${x[4] || "00"}`);
  }
  return pezzi.length ? { chi: m[1].trim(), quando: pezzi.join(", "), min } : null;
}
const chat = $("#chat"), corpo = $("#letti tbody"), cella = (t, x) => { const n = document.createElement(t); n.textContent = x; return n; };
function orario(r) { const td = cella("td", ""); (r ? r.quando.split(", ") : ["non ho capito l’orario"]).forEach((x, i) => { if (i) td.append(", "); td.append(cella("span", x)); }); return td; }
function traduci() {
  const l = chat.value.split("\n").filter((x) => x.trim()).slice(0, 12).map((x) => [x, leggi(x)]);
  corpo.replaceChildren(...l.map(([x, r]) => { const tr = document.createElement("tr"), th = cella("th", r ? r.chi : x.trim().slice(0, 24)); th.scope = "row"; tr.append(th, orario(r), cella("td", r ? (r.min ? scritte(r.min / 60) : "0 h") : "?")); return tr; }));
}
chat.addEventListener("input", traduci); traduci();
