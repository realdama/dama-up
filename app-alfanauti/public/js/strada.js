// La strada: ogni riga è un tornante, il biscione la percorre.
const R = 44, META = 14; // raggio della curva e mezza larghezza dell'asfalto
const cubica = (p, t) => { const u = 1 - t; return u * u * u * p[0] + 3 * u * u * t * p[1] + 3 * u * t * t * p[2] + t * t * t * p[3]; };

export function strada(box, { segui = "scorri", arrivo = null, alPasso = null, da = null } = {}) {
  const righe = [...box.querySelectorAll(".tornante")], fermo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!righe.length) return () => {};
  const tela = document.createElement("canvas"); tela.className = "biscione"; tela.setAttribute("aria-hidden", "true"); tela.dataset.mio = ""; box.querySelectorAll(":scope > .biscione").forEach((x) => x.remove()); box.prepend(tela);
  const c = tela.getContext("2d");
  let W = 0, P = [], tot = 0, inizi = [], testa = da, meta = 0, vivo = true, top0 = -1, H = 0, dpr = 1, raf = 0, ultimo = 0, rigaOra = -1;

  function posa() {
    W = box.clientWidth; const cima = box.getBoundingClientRect().top, L = 22, D = W - 22; P = []; tot = 0; inizi = [];
    const metti = (x, y) => { const u = P[P.length - 1]; if (u) tot += Math.hypot(x - u[0], y - u[1]); P.push([x, y, tot]); };
    righe.forEach((r, i) => {
      const q = r.getBoundingClientRect(), y = q.top - cima, h = q.height, dx = r.classList.contains("dx"), a = i ? (dx ? L + R : D - R) : dx ? -20 : W + 20, b = dx ? D - R : L + R, v = b + (dx ? 1 : -1) * R * (4 / 3);
      const d = `M${a} 0H${b}C${v} 0 ${v} ${h} ${b} ${h}${i === righe.length - 1 ? `H${dx ? L + R : D - R}` : ""}`;
      let s = r.querySelector(":scope > .asfalto"); if (!s) { r.insertAdjacentHTML("afterbegin", '<svg class="asfalto" data-mio aria-hidden="true"><path class="bordo"/><path class="nero"/><path class="mezzeria"/></svg>'); s = r.firstElementChild; }
      s.setAttribute("width", W); s.setAttribute("height", h); for (const p of s.children) p.setAttribute("d", d);
      inizi.push(tot); const n = Math.max(2, Math.ceil(Math.abs(b - a) / 8)); for (let k = P.length ? 1 : 0; k <= n; k++) metti(a + ((b - a) * k) / n, y);
      const m = Math.max(10, Math.ceil(h / 7)); for (let k = 1; k <= m; k++) metti(cubica([b, v, v, b], k / m), y + cubica([0, 0, h, h], k / m));
    });
    const u = P[P.length - 1], dx = righe.at(-1).classList.contains("dx"), fine = dx ? L + R : D - R; for (let k = 1; k <= 30; k++) metti(u[0] + ((fine - u[0]) * k) / 30, u[1]);
    top0 = -1;
  }
  const dove = (s) => { s = Math.max(0, Math.min(tot, s)); let a = 0, b = P.length - 1; while (b - a > 1) { const m = (a + b) >> 1; P[m][2] < s ? (a = m) : (b = m); } const p = P[a], q = P[b], t = q[2] > p[2] ? (s - p[2]) / (q[2] - p[2]) : 0; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
  function bersaglio() {
    if (segui !== "scorri") { const r = righe.indexOf(arrivo); return r < 0 ? 150 : inizi[r] + (righe[r + 1] ? inizi[r + 1] - inizi[r] : tot - inizi[r]) * 0.62; }
    const y = -box.getBoundingClientRect().top + innerHeight * 0.52; if (y <= 0) return 60; let a = 0, b = P.length - 1; while (b - a > 1) { const m = (a + b) >> 1; P[m][1] < y ? (a = m) : (b = m); } return Math.max(60, P[b][2]);
  }
  function tieniTela() {
    const su = -box.getBoundingClientRect().top, alta = Math.min(box.offsetHeight, innerHeight + 800), passo = 300, t = Math.max(0, Math.min(box.offsetHeight - alta, Math.floor((su - 250) / passo) * passo));
    const d = Math.min(2, devicePixelRatio || 1);
    if (t === top0 && alta === H && tela.width === Math.round(W * d)) return; top0 = t; H = alta; dpr = d; tela.style.top = t + "px"; tela.style.height = alta + "px"; tela.style.width = W + "px"; tela.width = Math.round(W * d); tela.height = Math.round(alta * d);
  }
  function disegna(ms) {
    tieniTela(); c.setTransform(dpr, 0, 0, dpr, 0, -top0 * dpr); c.clearRect(0, top0, W, H);
    const LU = Math.min(430, 130 + testa), N = 62, q = [];
    for (let k = 0; k <= N; k++) { const s = testa - (LU * k) / N; if (s < 0) break; const [x, y] = dove(s), [x2, y2] = dove(s + 3), l = Math.hypot(x2 - x, y2 - y) || 1, u = k / N, nx = -(y2 - y) / l, ny = (x2 - x) / l, o = fermo ? 0 : Math.sin(k * 0.34 - ms / 260) * 3.4 * Math.min(1, u * 3), w = u < 0.06 ? 6.5 + u * 40 : u < 0.42 ? 8.9 + (u - 0.06) * 5 : 10.7 * Math.pow(1 - (u - 0.42) / 0.58, 0.72) + 0.4; q.push([x + nx * o, y + ny * o, w, nx, ny]); }
    if (q.length < 3) return; c.lineCap = "round"; c.lineJoin = "round";
    const linea = (col, f) => { c.strokeStyle = col; for (let k = q.length - 1; k > 0; k--) { c.lineWidth = f(q[k][2]); c.beginPath(); c.moveTo(q[k][0], q[k][1]); c.lineTo(q[k - 1][0], q[k - 1][1]); c.stroke(); } };
    linea("rgba(0,0,0,.45)", (w) => w * 2 + 6); linea("#70070f", (w) => w * 2 + 2); linea("#d8121f", (w) => w * 2 - 1);
    c.lineWidth = 1.300; c.strokeStyle = "rgba(96,2,10,.75)"; c.beginPath(); for (let k = 2; k < q.length - 3; k++) { const [x, y, w, nx, ny] = q[k], z = q[k - 1]; c.moveTo(x + nx * w * 0.9, y + ny * w * 0.9); c.quadraticCurveTo(z[0], z[1], x - nx * w * 0.9, y - ny * w * 0.9); } c.stroke();
    c.strokeStyle = "rgba(255,150,150,.6)"; c.lineWidth = 2; c.beginPath(); for (let k = 1; k < q.length * 0.8; k++) { const [x, y, w, nx, ny] = q[k]; const sg = ny > 0 ? -1 : 1; c[k === 1 ? "moveTo" : "lineTo"](x + nx * w * 0.42 * sg, y + ny * w * 0.42 * sg); } c.stroke();
    const [hx, hy] = q[0], an = Math.atan2(q[0][1] - q[2][1], q[0][0] - q[2][0]); c.save(); c.translate(hx, hy); c.rotate(an);
    const g = fermo ? 1 : (ms / 1000) % 2.6 < 0.5 ? 1 : 0; if (g) { c.strokeStyle = "#ff3b46"; c.lineWidth = 1.700; c.beginPath(); c.moveTo(19, 0); c.lineTo(28, 0); c.lineTo(34, -4); c.moveTo(28, 0); c.lineTo(34, 4); c.stroke(); }
    c.fillStyle = "#70070f"; c.beginPath(); c.moveTo(-11, -8); c.bezierCurveTo(-4, -14, 9, -12, 18, -5.5); c.bezierCurveTo(22, -2, 22, 2, 18, 5.5); c.bezierCurveTo(9, 12, -4, 14, -11, 8); c.closePath(); c.fill();
    const gr = c.createLinearGradient(0, -11, 0, 11); gr.addColorStop(0, "#ff4a52"); gr.addColorStop(0.5, "#e0141f"); gr.addColorStop(1, "#ad0812"); c.fillStyle = gr; c.beginPath(); c.moveTo(-11, -6.5); c.bezierCurveTo(-4, -12, 8, -10.5, 16.5, -4.7); c.bezierCurveTo(20, -1.8, 20, 1.8, 16.5, 4.7); c.bezierCurveTo(8, 10.5, -4, 12, -11, 6.5); c.closePath(); c.fill();
    for (const s of [-1, 1]) { c.fillStyle = "#fff6e0"; c.beginPath(); c.ellipse(5.5, 6.2 * s, 3.3, 2.5, 0.3 * s, 0, 7); c.fill(); c.fillStyle = "#14060a"; c.beginPath(); c.ellipse(6, 6.2 * s, 0.9, 2.2, 0.3 * s, 0, 7); c.fill(); }
    c.restore();
  }
  function passo(ms) {
    if (!vivo) return; raf = requestAnimationFrame(passo); if (document.hidden) return;
    const b = box.getBoundingClientRect(); if (b.bottom < -300 || b.top > innerHeight + 300) return;
    meta = bersaglio(); if (testa === null) testa = fermo || segui === "scorri" ? meta : 60; if (segui === "scorri" && Math.abs(meta - testa) > 2600) testa = meta - Math.sign(meta - testa) * 1500; const d = meta - testa, mosso = Math.abs(d) > 0.4;
    testa += fermo ? d : Math.sign(d) * Math.min(Math.abs(d), Math.max(0.6, Math.min(Math.abs(d) * 0.085, 70)));
    if (alPasso) { let r = 0; while (r + 1 < inizi.length && inizi[r + 1] <= testa) r++; if (r !== rigaOra) { rigaOra = r; alPasso(righe[r], r); } }
    if (mosso || (!fermo && ms - ultimo > 40) || top0 < 0) { ultimo = ms; disegna(ms); } else tieniTela();
  }
  posa(); const oss = new ResizeObserver(() => { const w = box.clientWidth, prima = tot; posa(); if (prima && testa) testa = (testa / prima) * tot; if (!w) ferma(); }); oss.observe(box);
  raf = requestAnimationFrame(passo);
  function ferma() { vivo = false; cancelAnimationFrame(raf); oss.disconnect(); }
  ferma.testa = () => testa;
  return ferma;
}
