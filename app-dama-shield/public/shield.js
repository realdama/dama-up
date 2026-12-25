/* Dama Shield per le app di Dama Group: una riga e l'app è protetta.
     <script src="__SHIELD__/shield.js" data-app="Dama Zampa" defer></script>
   - Prima di aprire un link verso un altro sito lo controlla e, se è sospetto, avvisa con una finestra (data-link="no" la spegne).
     Nelle app che hanno già insieme.js (che chiede conferma per i link esterni) i link li lascia a insieme.js, salvo data-link="si".
   - Manda a Dama Shield gli errori della pagina (al massimo 5) e i link pericolosi fermati: solo tipo e dettagli tecnici, mai dati personali.
   - window.DamaShield: controlla(testo), link(url), segnala({tipo, testo, link, contatto}), anomalia(tipo, dettagli, livello), apri(url)
   La pagina che lo usa deve permettere __SHIELD__ in script-src e connect-src della sua Content-Security-Policy. */
(() => {
  if (window.DamaShield) return;
  const S = "__SHIELD__", me = document.currentScript, APP = (me && me.dataset.app) || location.hostname;
  const manda = (via, corpo) => fetch(S + via, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo), keepalive: true, mode: "cors", credentials: "omit" }).then((r) => r.json()).catch(() => null);
  const DS = {
    versione: "1.0.1",
    controlla: (testo) => manda("/api/shield/controlla", { testo: String(testo || "").slice(0, 6000) }),
    link: (u) => fetch(S + "/api/shield/link?u=" + encodeURIComponent(String(u).slice(0, 2000)), { mode: "cors", credentials: "omit" }).then((r) => r.json()),
    segnala: (o = {}) => manda("/api/shield/segnala", { tipo: o.tipo || "app-dama", testo: o.testo || "", link: o.link || "", contatto: o.contatto || "", app: APP }),
    anomalia: (tipo, dettagli, livello = "attenzione") => manda("/api/shield/anomalia", { app: APP, tipo: String(tipo).slice(0, 60), dettagli: String(dettagli || "").slice(0, 400), livello }),
    apri: (u) => controllaEApri(u),
  };
  window.DamaShield = DS;

  /* errori della pagina: pochi, ripuliti (niente indirizzi con dati, niente testi scritti dalla persona) */
  let errori = 0; const pulito = (s) => String(s || "").replace(/https?:\/\/\S+/g, "[link]").replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]").replace(/\d{6,}/g, "[numero]").slice(0, 300);
  addEventListener("error", (x) => { if (errori++ < 5 && x.message) DS.anomalia("errore-pagina", `${pulito(x.message)} · ${String(x.filename || "").split("/").pop().split("?")[0]}:${x.lineno || 0}`, "info"); });
  addEventListener("unhandledrejection", (x) => { if (errori++ < 5) DS.anomalia("errore-pagina", pulito(x.reason && (x.reason.message || x.reason)), "info"); });

  /* la finestra di avviso, chiusa agli stili della pagina */
  const ESC = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  function finestra(r, url) {
    return new Promise((fatto) => {
      const host = document.createElement("div"), R = host.attachShadow({ mode: "open" }), col = r.livello === "pericolo" ? "#ff3b5c" : "#ff9f1c";
      R.innerHTML = `<style>:host{all:initial}*{box-sizing:border-box}.f{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:#050714b3;padding:16px;font:500 16px/1.4 system-ui,-apple-system,sans-serif}
.c{width:100%;max-width:460px;background:#fff;color:#0b1020;border:3px solid #0b1020;border-radius:20px;box-shadow:6px 7px 0 #0b1020;overflow:hidden}.t{background:repeating-linear-gradient(-45deg,#ffffff22 0 10px,transparent 10px 20px),${col};padding:14px 16px;border-bottom:3px solid #0b1020;color:${r.livello === "pericolo" ? "#fff" : "#0b1020"}}
.t b{display:block;font:900 24px/1.1 system-ui,sans-serif;letter-spacing:.01em}.t span{font-weight:700;font-size:14px}.d{padding:14px 16px}.d code{display:block;word-break:break-all;background:#eef3ff;border:2px solid #0b1020;border-radius:10px;padding:8px;font-size:13px;margin:0 0 10px}
ul{margin:0 0 12px;padding-left:18px}li{margin:4px 0}.r{display:flex;gap:10px;flex-wrap:wrap}button{flex:1;min-height:48px;border:3px solid #0b1020;border-radius:14px;font:800 16px/1.1 system-ui,sans-serif;cursor:pointer;box-shadow:3px 4px 0 #0b1020;background:#fff;color:#0b1020}
button.p{background:#2350ff;color:#fff}button:active{transform:translate(2px,3px);box-shadow:none}small{display:block;margin-top:10px;color:#3b4466;font-size:12px}</style>
<div class="f" role="alertdialog" aria-modal="true" aria-label="Dama Shield"><div class="c"><div class="t"><b>${r.livello === "pericolo" ? "Fermo! Link pericoloso" : "Attenzione a questo link"}</b><span>Controllato da Dama Shield</span></div>
<div class="d"><code>${ESC(String(url).slice(0, 300))}</code><ul>${(r.motivi || []).slice(0, 3).map((m) => `<li>${ESC(m)}</li>`).join("")}</ul><div class="r"><button class="p" data-no>Torna indietro</button><button data-si>Apri comunque</button></div><small>Dama Shield · protezione di Dama Group</small></div></div></div>`;
      const via = (si) => { host.remove(); fatto(si); }; R.querySelector("[data-no]").onclick = () => via(false); R.querySelector("[data-si]").onclick = () => via(true);
      R.addEventListener("keydown", (x) => { if (x.key === "Escape") via(false); }); document.body.append(host); R.querySelector("[data-no]").focus();
    });
  }
  async function controllaEApri(url, dove = "_blank") {
    let r = null; try { r = await Promise.race([DS.link(url), new Promise((_, no) => setTimeout(no, 2500))]); } catch {}
    if (r && r.livello && r.livello !== "sicuro") { if (r.livello === "pericolo") DS.anomalia("link-fermato", `Link pericoloso aperto da ${APP}: ${r.host || ""}`, "attenzione"); if (!(await finestra(r, url))) return false; }
    const w = window.open(url, dove, "noopener,noreferrer"); if (!w && dove === "_blank") location.href = url; return true;
  }
  const vuole = me && me.dataset.link, attivo = vuole === "si" || (vuole !== "no" && !window.Insieme);
  if (attivo) addEventListener("click", (x) => {
    const a = x.composedPath ? x.composedPath().find((n) => n && n.tagName === "A" && n.href) : x.target.closest && x.target.closest("a[href]");
    if (!a || x.defaultPrevented || x.button > 0 || x.metaKey || x.ctrlKey || a.hasAttribute("download") || "sicuro" in a.dataset) return;
    let u; try { u = new URL(a.href, location.href); } catch { return; } if (!/^https?:$/.test(u.protocol) || u.host === location.host) return;
    x.preventDefault(); x.stopPropagation(); controllaEApri(u.href, a.target === "_self" ? "_self" : "_blank");
  }, true);
})();
