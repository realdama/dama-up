/* App collegate: la finestra dove chi gestisce l'app dà o toglie i permessi a Stelvio, l'assistente. Lo stesso file in tutte le app Dama.
   Va caricato dopo colori.js, di cui usa la finestra, e prima della pagina: il link che arriva da Stelvio (#collega=CODICE) si legge subito e si toglie dall'indirizzo.
   L'app chiama Legame.prepara({ nome, segreto, api, dice }) una volta, Legame.entrato() quando sa chi è entrato, e mette Legame.righe() nella finestra Profilo. */
(() => {
  const e = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const MEMO = "legame.codice", VALE = 10 * 6e4; let C = null, S = null, W = null, vista = "", codice = "", chi = 0, letto = 0;
  const memo = (v) => { try { if (v === undefined) { const x = JSON.parse(sessionStorage.getItem(MEMO)); return x?.t > Date.now() - VALE ? x.c : ""; } v ? sessionStorage.setItem(MEMO, JSON.stringify({ c: v, t: Date.now() })) : sessionStorage.removeItem(MEMO); } catch {} return ""; };
  /** il codice arrivato con il link: resta da parte finché non si sa chi è entrato */
  function prendi() { const m = /^#\/?collega=([a-z0-9]{4})-?([a-z0-9]{4})$/i.exec(location.hash); if (!m) return false; codice = `${m[1]}-${m[2]}`.toUpperCase(); memo(codice); history.replaceState(history.state, "", location.pathname + location.search); return true; }
  if (!prendi()) codice = memo();
  addEventListener("hashchange", () => { if (prendi() && C && chi) entra(); });

  const pw = () => C.segreto === "password";
  const quando = (t) => { const g = (x) => new Date(x).setHours(0, 0, 0, 0), n = Math.round((g(Date.now()) - g(t)) / 864e5), h = new Date(t).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }); return Date.now() - t < 18e4 ? "adesso" : !n ? "oggi alle " + h : n === 1 ? "ieri alle " + h : new Date(t).toLocaleDateString("it-IT", { day: "numeric", month: "long" }) + " alle " + h; };
  const STILE = `p{margin:0 0 12px;line-height:1.45}.t2{color:var(--x-testo2)}form{display:block;margin:0}
.b{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:48px;padding:9px 16px;border:3px solid var(--k);border-radius:14px;background:#fff;color:#0b1020;font-weight:700;line-height:1.15;text-align:center;box-shadow:3px 4px 0 var(--k);touch-action:manipulation;cursor:pointer}.b.p{background:var(--x-main);color:var(--x-su-main);width:100%;min-height:54px;font-size:18px}.b.r{background:#b3142f;color:#fff}.b.w{width:100%}.b:disabled{opacity:.55}.b[hidden]{display:none}.fila{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0 0}.fila .b{flex:1 1 140px}
.k{display:block;margin:20px 0 14px;font-weight:700}.k[hidden]{display:none}.k input{display:block;width:100%;margin-top:6px;min-height:54px;border:3px solid var(--k);border-radius:14px;background:#fff;color:#0b1020;font-size:18px;font-weight:600;padding:8px 14px;appearance:none;-webkit-appearance:none}.k input.cod{font:700 25px/1 ui-monospace,Menlo,monospace;letter-spacing:.12em;text-transform:uppercase;text-align:center}
input.i{appearance:none;-webkit-appearance:none;flex:none;width:62px;height:36px;border:3px solid var(--k);border-radius:99px;background:#fff;margin:0;position:relative;cursor:pointer;transition:background .15s}input.i::before{content:"";position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#0b1020;transition:transform .15s}input.i:checked{background:#3ddc84}input.i:checked::before{transform:translateX(26px)}
.q{border:3px solid var(--k);border-radius:18px;background:var(--x-piano);box-shadow:4px 5px 0 var(--k);padding:14px;margin:0 0 16px}.q strong{font-size:19px}.q p{margin:3px 0 0}
ol,ul{margin:0;padding:0;list-style:none;counter-reset:n;display:grid;gap:10px}li{border:3px solid var(--k);border-radius:16px;background:var(--x-piano);box-shadow:3px 4px 0 var(--k);padding:10px 14px;line-height:1.4;overflow-wrap:anywhere}ol li{display:flex;gap:12px;align-items:center;counter-increment:n}ol li::before{content:counter(n);flex:none;display:grid;place-items:center;width:32px;height:32px;border:3px solid var(--k);border-radius:50%;background:var(--x-sole);color:var(--x-su-sole);font-weight:800}li small{display:block;color:var(--x-testo2);font-size:14px}
.er{min-height:1.4em;margin:10px 0 0;font-weight:700;color:var(--x-rosso);text-align:center}.er:empty{min-height:0;margin:0}`;
  const $ = (s) => W.R.querySelector(s), segreto = (nascosto) => `<label class="k" data-segreto${nascosto ? " hidden" : ""}>${pw() ? "La tua password" : "Il tuo PIN"}<input name="segreto" type="password" autocomplete="current-password" ${pw() ? 'maxlength="200"' : 'inputmode="numeric" pattern="[0-9]{6}" maxlength="6"'}></label>`;
  const scelte = (si) => [["vedi", "Può vedere"], ["fai", "Può fare"]].map(([k, t]) => { const l = S.permessi.filter((p) => p.tipo === k); return l.length ? `<h3>${t}</h3><div class="l">${l.map((p) => `<label><span>${e(p.nome)}${p.spiega ? `<small>${e(p.spiega)}</small>` : ""}</span><input class="i" type="checkbox" role="switch" name="p" value="${e(p.id)}"${si(p) ? " checked" : ""}></label>`).join("")}</div>` : ""; }).join("");
  const VISTE = {
    collega: () => ["Collega Stelvio", `<p>Stelvio è il tuo assistente. Ti dice che cosa succede in ${e(C.nome)} e, se vuoi, fa qualcosa al posto tuo. Decidi tu.</p>${codice ? "" : `<ol><li><span>Apri Stelvio, poi Altro e App collegate</span></li><li><span>Tocca «Collega» vicino a ${e(C.nome)}</span></li><li><span>Scrivi qui il codice che ti dà</span></li></ol>`}
<form data-f="collega" autocomplete="off" novalidate><label class="k">Codice di Stelvio<input name="codice" class="cod" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="9" placeholder="ABCD-EFGH" required value="${e(codice)}"></label>${scelte((p) => p.tipo === "vedi")}${segreto()}<button class="b p">Collega Stelvio</button><p class="er" role="alert"></p></form><p class="t2" style="margin-top:14px">Lo puoi scollegare quando vuoi, da qui o da Stelvio.</p>`],
    collegato() {
      const L = S.collegata; if (!L.mia) return ["App collegate", `<div class="q"><strong>Stelvio è collegato</strong><p>L’ha collegato ${e(L.nome)}: solo dal suo profilo si cambiano i permessi.</p></div>`];
      return ["App collegate", `<div class="q"><strong>Stelvio è collegato</strong><p class="t2">${L.visto ? "Ultima visita: " + quando(L.visto) : "Collegato " + quando(L.creato)}</p></div><form data-f="permessi" autocomplete="off" novalidate>${scelte((p) => L.permessi.includes(p.id))}${segreto(true)}<button class="b p" data-salva hidden style="margin-top:18px">Salva</button><p class="er" role="alert"></p></form>
<div class="fila"><button type="button" class="b w" data-z="togli">Scollega Stelvio</button></div>${S.diario?.length ? `<h3>Che cosa è successo</h3><ul>${S.diario.map((d) => `<li>${e(d.cosa)}<small>${quando(d.quando)}</small></li>`).join("")}</ul>` : ""}`];
    },
    togli: () => ["Scollega Stelvio", `<p>Stelvio non vedrà più niente di ${e(C.nome)} e non potrà fare niente. Per collegarlo di nuovo serve un codice nuovo.</p><div class="fila"><button type="button" class="b r" data-z="via">Scollega</button><button type="button" class="b" data-z="resta">Lascia così</button></div><p class="er" role="alert"></p>`],
  };
  function mostra(v, piano) {
    if (!W) { W = window.Colori.finestra("legame-dama", "App collegate", STILE); W.R.addEventListener("click", tocca); W.R.addEventListener("submit", manda); W.R.addEventListener("change", cambiato); W.D.addEventListener("close", () => { codice = ""; memo(""); C.chiuso?.(); }); }
    vista = v; const [t, corpo] = VISTE[v](); $("h2").textContent = t; W.D.setAttribute("aria-label", t); const y = W.main.scrollTop; W.main.innerHTML = corpo; if (piano && W.D.open) W.main.scrollTop = y; else W.apri();
  }
  const segnati = () => [...W.R.querySelectorAll('[name="p"]:checked')].map((x) => x.value), dentro = () => S?.collegata?.permessi || [];
  /** solo se si aggiunge un permesso serve il PIN; per toglierlo basta salvare */
  function cambiato() { if (vista !== "collegato") return; const ora = segnati(), nuovi = ora.some((k) => !dentro().includes(k)), tolti = dentro().some((k) => !ora.includes(k)); $("[data-segreto]").hidden = !nuovi; $("[data-salva]").hidden = !nuovi && !tolti; }
  async function prova(b, f) { const er = $(".er"); er.textContent = ""; b.disabled = true; try { await f(); } catch (x) { if ($(".er")) $(".er").textContent = x.message || "Non riuscito: riprova"; } finally { b.disabled = false; } }
  function tocca(x) {
    const b = x.target.closest("[data-z]"); if (!b) return; const z = b.dataset.z; if (z === "togli") return mostra("togli"); if (z === "resta") return mostra("collegato");
    prova(b, async () => { S = await C.api("POST", "/api/legame/scollega", {}); W.chiudi(); C.dice?.("Stelvio è scollegato"); });
  }
  function manda(x) {
    x.preventDefault(); const f = x.target, b = f.querySelector(".b.p"), v = { permessi: segnati(), segreto: f.elements.segreto.value };
    prova(b, async () => {
      if (!v.permessi.length) throw Error(vista === "collega" ? "Scegli almeno una cosa" : "Se non vuoi dargli niente, tocca «Scollega Stelvio»"); if (!f.elements.segreto.closest("label").hidden && !(pw() ? v.segreto : /^\d{6}$/.test(v.segreto))) throw Error(pw() ? "Scrivi la password" : "Scrivi il PIN: sono 6 numeri");
      S = await C.api("POST", "/api/legame/" + f.dataset.f, { ...v, ...(vista === "collega" && { codice: f.elements.codice.value }) }); if (vista === "collega") { codice = ""; memo(""); C.dice?.("Stelvio è collegato"); } mostra("collegato", vista === "collegato");
    });
  }
  async function aggiorna() { const io = chi; letto = Date.now(); try { const r = await C.api("GET", "/api/legame"); if (io === chi) S = r; } catch {} return S; }
  async function entra() {
    await aggiorna(); if (!codice || !S) return; if (!S.puo) { codice = ""; memo(""); return C.dice?.(`Può collegare Stelvio solo chi gestisce ${C.nome}`); }
    if (S.collegata && !S.collegata.mia) return mostra("collegato"); mostra("collega");
  }
  window.Legame = {
    prepara(c) { C = c; return this; },
    /** chi è entrato è cambiato: si rilegge che cosa può fare; con il link di Stelvio la finestra si apre da sola */
    entrato(si = true) { chi = si ? Date.now() + Math.random() : 0; S = null; if (W?.D.open) W.chiudi(); if (si) entra(); return this; },
    /** la riga da mettere nella finestra Profilo: la vede solo chi gestisce l'app */
    righe: () => (chi && Date.now() - letto > 6e4 && aggiorna(), S?.puo ? [{ ic: "chiave", t: "App collegate", s: S.collegata ? `Stelvio · ${dentro().length === 1 ? "1 permesso" : dentro().length + " permessi"}` : "Stelvio non è collegato", fai: () => window.Legame.apri() }] : []),
    async apri() { await aggiorna(); if (S?.puo) mostra(S.collegata ? "collegato" : "collega"); },
    aperta: () => !!W?.D.open, get stato() { return S; },
  };
})();
