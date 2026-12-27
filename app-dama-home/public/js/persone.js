// Dama Home · famiglia, chat, profilo e altre famiglie
import { S, $, e, ic, api, ava, persona, avviso, mem, coda, scrivi, prepara, grezzo, fa, ora, giorno, dataB, sincronizza, vibra, visibili } from "./base.js?v=__BUILD__";
import { Gruppo } from "./societa.js?v=__BUILD__";
import { testa, vuoto, osp, capo } from "./viste.js?v=__BUILD__";
import * as G from "./foglio.js?v=__BUILD__";
export const RUOLI = { capo: "Capofamiglia", famiglia: "Famiglia", ospite: "Ospite" };
export const TINTE = ["#FFD23F", "#2EC4F1", "#FF7A93", "#3DDC84", "#B394FF", "#FF8A3D", "#FFB3D1", "#7FE0FF"];
const altri = () => (S.stato.famiglia || []).filter((p) => p.attivo && p.ruolo !== "ospite" && p.id !== S.stato.io.id);
export const daLeggere = () => Object.values(S.stato?.chat || {}).reduce((a, x) => a + x.nuovi, 0);
const insegnaCasa = (cl) => { const c = S.stato.casa; return ava({ nome: c.nome, foto: c.foto, colore: "#FF4D6D" }, cl); };

/* ================= chat di famiglia ================= */
export const P = { a: "", l: null, letto: 0, altri: false, carico: false };
const dove = (a) => (a === "tutti" ? { nome: S.stato.casa.nome || "La famiglia", sotto: `${altri().length + 1} persone` } : persona(a));
export function vistaMessaggi(a) {
  if (osp()) return testa("Chat", "casa") + vuoto("lock", "Riservata alla famiglia", "Gli ospiti possono usare i dispositivi e le scene.");
  const c = S.stato.chat || {}, l = altri(), bl = Gruppo.bloccati(), senza = (x) => Gruppo.pulito(x || "");
  if (!a) {
    const riga = (h, av, t, x, d) => (bl.includes(x?.da) && (x = null), `<a href="#messaggi/${h}">${av}<span class="sp"><b>${e(t)}</b><small>${x?.testo ? e((x.da === S.stato.io.id ? "Tu: " : h === "tutti" && persona(x.da) ? persona(x.da).nome.split(" ")[0] + ": " : "") + (x.da === S.stato.io.id ? x.testo : senza(x.testo))) : d}</small></span><span style="display:grid;justify-items:end;gap:4px">${x?.ts ? `<small style="margin:0">${giorno(x.ts) === giorno() ? ora(x.ts) : dataB(giorno(x.ts), 1)}</small>` : ""}${x?.nuovi ? `<span class="bollo li">${x.nuovi > 99 ? "99+" : x.nuovi}</span>` : ""}</span></a>`);
    return testa("Chat", "", `<a class="tondo" href="#famiglia" aria-label="Famiglia">${ic("users")}</a>`) + `<div class="lista">${riga("tutti", insegnaCasa(), "Tutta la famiglia", c.tutti, "Un posto solo per tutti")}${l.sort((x, y) => (c[y.id]?.ts || 0) - (c[x.id]?.ts || 0)).map((p) => riga(p.id, ava(p), p.nome, c[p.id], bl.includes(p.id) ? "Hai bloccato questa persona" : "Scrivi solo a " + e(p.nome.split(" ")[0]))).join("")}</div>
    <div class="lista"><a href="#chat"><span class="icona">${ic("bot")}</span><span class="sp"><b>La casa</b><small>Parla con l'assistente: comanda, chiede, ricorda</small></span>${ic("chevron-right", "fr")}</a></div>
    ${l.length ? "" : `<div class="fumetto" style="margin-top:30px"><b>Per ora ci sei solo tu.</b> Invita la famiglia: ognuno ha il suo profilo e la sua chat.${capo() ? `<button class="bot pieno largo" style="margin-top:12px" data-a="invita" data-r="famiglia">${ic("plus")}Invita qualcuno</button>` : ""}</div>`}`;
  }
  const p = dove(a); if (!p) return testa("Chat", "messaggi") + vuoto("user", "Questa persona non c'è più", "Torna alle altre chat.");
  const io = S.stato.io.id, m = P.a === a && P.l ? P.l : mem.leggi("posta_" + a, []), attesa = coda().filter((q) => q.via === "messaggio" && q.corpo.a === a), righe = []; let g = "", prec = "";
  for (const x of m) {
    if (bl.includes(x.da)) continue; // bloccata: i suoi messaggi non si vedono
    const gg = giorno(x.ts); if (gg !== g) { g = gg; prec = ""; righe.push(`<span class="giornata">${dataB(gg)}</span>`); }
    const mio = x.da === io, chi = persona(x.da) || { nome: "Uscito", colore: "#ccc" }, dice = mio ? x.testo : senza(x.testo), fotoDelle = `Foto delle ${ora(x.ts)}`,
      corpo = x.via ? "Messaggio eliminato" : `${x.foto ? `<img src="/api/media/${e(x.foto)}" alt="Foto" loading="lazy" data-a="foto-grande" data-f="${e(x.foto)}"${mio ? "" : ` data-chi="${e(x.da)}" data-nome="${e(chi.nome)}" data-quando="${fotoDelle}"${a === "tutti" ? ` data-id="${x.id}"` : ""}`}>` : ""}<span>${e(dice)}</span>`,
      tocca = x.via ? "" : `role="button" tabindex="0" data-gruppo="messaggio" data-chi="${e(x.da)}" data-nome="${e(chi.nome)}" data-cosa="${e(x.testo || fotoDelle)}"${a === "tutti" ? ` data-id="${x.id}"` : ""}${x.testo ? "" : " data-vocale"}`, q = `<span class="quando">${ora(x.ts)}${mio && a !== "tutti" && P.letto >= x.id ? " · letto" : ""}</span>`;
    if (mio) righe.push(`<div class="fumo io_ ${x.via ? "tolto" : ""}" ${x.via ? "" : `data-a="messaggio-mio" data-id="${x.id}"`}>${corpo}${q}</div>`);
    else if (a === "tutti") righe.push(`<div class="par">${prec === x.da ? '<i style="width:34px;flex:none"></i>' : ava(chi, "s")}<div class="fumo casa_ ${x.via ? "tolto" : ""}" ${tocca}>${prec === x.da ? "" : `<span class="chi">${e(chi.nome.split(" ")[0])}</span>`}${corpo}${q}</div></div>`);
    else righe.push(`<div class="fumo casa_ ${x.via ? "tolto" : ""}" ${tocca}>${corpo}${q}</div>`);
    prec = x.da;
  }
  for (const q of attesa) righe.push(`<div class="fumo io_" style="opacity:.75"><span>${e(q.corpo.testo)}</span><span class="quando">parte appena torna la rete</span></div>`);
  return `<header class="testa"><a class="tondo" href="#messaggi" aria-label="Indietro">${ic("chevron-left")}</a>${a === "tutti" ? insegnaCasa() : ava(p)}<div class="sp"><h1 style="font-size:1.6rem">${e(a === "tutti" ? "Tutta la famiglia" : p.nome)}</h1><p class="tenue piccolo">${a === "tutti" ? p.sotto : "visto " + fa(p.visto)}</p></div></header>
  <div class="chat" id="posta">${bl.includes(a) ? `<div class="nota"><b>Hai bloccato ${e(p.nome)}.</b> Non vedi i messaggi che ti manda e non ricevi i suoi avvisi.<button type="button" class="bot min" style="display:flex;margin-top:10px" data-gruppo="messaggio" data-chi="${e(a)}" data-nome="${e(p.nome)}">Cambia</button></div>` : ""}${P.altri && P.a === a ? `<button class="bot min" style="align-self:center" data-a="posta-prima">Messaggi di prima</button>` : ""}${righe.join("") || (P.carico ? "" : `<div class="fumo casa_">${a === "tutti" ? "Qui scrivete tutti insieme. Chi inizia?" : `Scrivi a ${e(p.nome.split(" ")[0])}: lo leggete solo voi due.`}</div>`)}</div>`;
}
export const scriviPosta = (a) => `<div class="scrivi"><form data-f="posta" data-a-chi="${e(a)}"><label class="foto_" aria-label="Manda una foto">${ic("image-plus")}<input class="nasc" type="file" accept="image/*" data-c="posta-foto"></label><label class="sp"><span class="nasc">Scrivi un messaggio</span><input name="t" placeholder="Scrivi qui" autocomplete="off" enterkeyhint="send" maxlength="3000"></label><button class="inv" aria-label="Invia">${ic("send")}</button></form></div>`;
export async function caricaPosta(a, prima) {
  if (P.a !== a) { P.a = a; P.l = mem.leggi("posta_" + a, null); P.letto = 0; P.altri = false; } P.carico = !P.l;
  try {
    const r = await api(`messaggi?a=${encodeURIComponent(a)}${prima ? "&prima=" + prima : ""}`); if (P.a !== a) return;
    if (prima) P.l = [...r.messaggi, ...P.l]; else { const min = r.messaggi[0]?.id || 0, vecchi = (P.l || []).filter((x) => x.id < min); P.l = vecchi.length && r.altri ? [...vecchi, ...r.messaggi] : r.messaggi; mem.scrivi("posta_" + a, r.messaggi.slice(-60)); }
    if (prima || P.l.length === r.messaggi.length) P.altri = r.altri; P.letto = r.letto; P.carico = false; const u = P.l.at(-1);
    if (u && S.stato.chat?.[a]?.nuovi && document.visibilityState === "visible") { S.stato.chat[a].nuovi = 0; api("letto", { a, fino: u.id }).catch(() => {}); }
  } catch (x) { P.carico = false; if (x.codice) avviso(x.message, "no"); }
}
export async function mandaPosta(a, testo, file) {
  testo = (testo || "").trim(); let foto; if (file) { avviso("Mando la foto"); foto = (await grezzo("carica", await prepara(file))).foto; } if (!testo && !foto) return;
  vibra(); const tmp = { id: 1e14, da: S.io.id, ts: Date.now(), testo, foto: foto || "", via: false }; if (P.a === a) { P.l ||= []; P.l.push(tmp); }
  dispatchEvent(new Event("posta")); let r; try { r = await scrivi("messaggio", { a, testo, ...(foto ? { foto } : {}) }); } finally { if (P.l) P.l = P.l.filter((x) => x !== tmp); }
  if (!r.coda) await caricaPosta(a);
}

/* ================= famiglia ================= */
export function vistaFamiglia() {
  const s = S.stato, f = s.famiglia.filter((p) => p.attivo), fuori = s.famiglia.filter((p) => !p.attivo), miei = visibili().filter((d) => d.di === s.io.id).length, qui = s.fam || "casa", case_ = mem.leggi("case", []).filter((x) => x.id !== qui);
  return testa("Famiglia", "altro") + `<section class="insegna">${s.casa.foto ? `<img src="/api/media/${e(s.casa.foto)}" alt="">` : ""}${capo() ? `<label class="tondo" aria-label="Cambia la foto di famiglia">${ic("camera")}<input class="nasc" type="file" accept="image/*" data-c="foto-famiglia"></label>` : ""}<h2>${e(s.casa.nome)}</h2><p>${f.length} ${f.length === 1 ? "persona" : "persone"} su ${s.maxPersone}</p></section>
  <div class="box"><div class="persone" style="padding-top:8px">${[...f].map((p) => `<button class="persona" data-a="persona" data-id="${e(p.id)}">${p.ruolo === "capo" ? ic("crown", "corona") : ""}${ava(p, "g")}${s.chat?.[p.id]?.nuovi ? `<span class="bollo">${s.chat[p.id].nuovi}</span>` : ""}<b>${e(p.nome)}</b><small>${p.id === s.io.id ? "tu" : p.ruolo === "ospite" ? "ospite" : fa(p.visto)}</small></button>`).join("")}${capo() && f.length < s.maxPersone ? `<button class="persona" data-a="invita-chi"><span class="ava g" style="background:var(--carta);border-style:dashed;color:var(--testo)">${ic("plus")}</span><b>Invita</b><small>ne restano ${s.maxPersone - f.length}</small></button>` : ""}</div></div>
  <div class="lista"><a href="#messaggi/tutti"><span class="icona">${ic("messages-square")}</span><span class="sp"><b>Chat di famiglia</b><small>${s.chat?.tutti?.testo ? e(s.chat.tutti.testo) : "Scrivete tutti insieme"}</small></span>${s.chat?.tutti?.nuovi ? `<span class="bollo li">${s.chat.tutti.nuovi}</span>` : ic("chevron-right", "fr")}</a><a href="#account"><span class="icona">${ic("plug")}</span><span class="sp"><b>I miei dispositivi</b><small>${miei ? `${miei} ${miei === 1 ? "collegato" : "collegati"} da te` : "Collega i tuoi: li vedi solo tu, o tutti"}</small></span>${ic("chevron-right", "fr")}</a><a href="#profilo"><span class="icona">${ic("user-pen")}</span><span class="sp"><b>Il mio profilo</b><small>Foto, nome e colore</small></span>${ic("chevron-right", "fr")}</a></div>
  ${s.gestore || case_.length ? `<div class="titoletto"><h2>Altre famiglie</h2></div><div class="lista">${case_.map((x) => `<button data-a="casa-vai" data-id="${e(x.id)}"><span class="icona">${ic("house")}</span><span class="sp"><b>${e(x.nome)}</b><small>Passa a questa casa</small></span>${ic("arrow-left-right", "fr")}</button>`).join("")}${s.gestore ? `<a href="#famiglie"><span class="icona">${ic("house-plus")}</span><span class="sp"><b>Crea un'altra famiglia</b><small>Genitori, fratelli, amici: ognuno con la sua casa</small></span>${ic("chevron-right", "fr")}</a>` : ""}</div>` : ""}
  ${fuori.length && capo() ? `<div class="titoletto"><h2>Senza accesso</h2></div><div class="lista">${fuori.map((p) => `<button data-a="persona" data-id="${e(p.id)}">${ava(p)}<span class="sp"><b>${e(p.nome)}</b><small>accesso tolto</small></span></button>`).join("")}</div>` : ""}`;
}
export function apriPersona(id) {
  const p = persona(id), io = S.stato.io; if (!p) return; if (p.id === io.id) return (location.hash = "profilo");
  const suoi = visibili().filter((d) => d.di === p.id).length;
  G.apri(e(p.nome), `<div style="display:grid;justify-items:center;gap:8px;text-align:center">${ava(p, "xl")}<p class="tenue">${RUOLI[p.ruolo]}, ${p.attivo ? "visto " + fa(p.visto) : "accesso tolto"}${suoi ? ` · condivide ${suoi} ${suoi === 1 ? "dispositivo" : "dispositivi"}` : ""}</p></div>
  ${p.attivo && p.ruolo !== "ospite" ? `<a class="bot pieno largo" style="margin-top:16px" href="#messaggi/${e(p.id)}">${ic("message-circle")}Scrivi a ${e(p.nome.split(" ")[0])}</a><button type="button" class="bot largo" style="margin-top:10px" data-gruppo="messaggio" data-chi="${e(p.id)}" data-nome="${e(p.nome)}">${ic("info")}${Gruppo.bloccati().includes(p.id) ? "Segnala o sblocca" : "Segnala o blocca"}</button>` : ""}
  ${capo() ? `<div class="blocco"><h3>Che cosa può fare</h3><div class="scelte">${Object.entries(RUOLI).map(([k, t]) => `<button data-a="ruolo" data-id="${e(p.id)}" data-r="${k}" aria-pressed="${p.ruolo === k}">${t}</button>`).join("")}</div></div><button class="bot largo ${p.attivo ? "rosso" : "pieno"}" style="margin-top:22px" data-a="persona-attiva" data-id="${e(p.id)}" data-v="${p.attivo ? 0 : 1}">${p.attivo ? "Togli l'accesso" : "Ridai l'accesso"}</button>` : ""}`, { tipo: "persona", id });
}
export const invitoPronto = (r, t) => G.apri(t, `<p>Manda questo codice. Vale 7 giorni e si usa una volta sola.</p><div class="passaparola">${e(r.codice)}</div><button class="bot pieno largo" data-a="manda-invito" data-l="${e(r.link)}" data-c="${e(r.codice)}">${ic("share")}Manda l'invito</button>`);

/* ================= profilo ================= */
export function vistaProfilo() {
  const u = S.stato.io;
  return testa("Il mio profilo", osp() ? "altro" : "famiglia") + `<div class="box" style="display:grid;justify-items:center;gap:16px;padding-top:24px">${ava(u, "xl")}<div class="pulsanti" style="width:100%"><label class="bot pieno" style="cursor:pointer">${ic("camera")}${u.foto ? "Cambia foto" : "Metti una foto"}<input class="nasc" type="file" accept="image/*" data-c="avatar"></label>${u.foto ? `<button class="bot" data-a="avatar-via">${ic("trash-2")}Togli</button>` : ""}</div></div>
  <div class="box"><form data-f="profilo"><label class="campo" style="margin-top:0">Come ti chiami<input name="nome" value="${e(u.nome)}" maxlength="40" required></label><button class="bot largo" style="margin-top:14px">Salva il nome</button></form><div class="campo" style="margin-top:20px">Il tuo colore<div class="tinte">${TINTE.map((c) => `<label><input type="radio" name="tinta" data-c="tinta" value="${c}" ${u.colore === c ? "checked" : ""} aria-label="Colore ${c}"><span style="background:${c}"></span></label>`).join("")}</div></div></div>
  <div class="lista"><a href="#account"><span class="icona">${ic("plug")}</span><span class="sp"><b>I miei dispositivi</b><small>Collega account solo tuoi</small></span>${ic("chevron-right", "fr")}</a><a href="#impostazioni"><span class="icona">${ic("settings")}</span><span class="sp"><b>Notifiche, password e aspetto</b></span>${ic("chevron-right", "fr")}</a></div>`;
}
/** Ritaglio della foto: si sposta col dito e si ingrandisce col cursore. */
export async function ritaglia(file, { titolo = "La tua foto", salva = (foto) => api("avatar", { foto }), ok = "Che bella foto", lato = 640 } = {}) {
  let img; try { const b = await prepara(file, 1400, 0.92); img = new Image(); img.src = URL.createObjectURL(b); await img.decode(); } catch (x) { return avviso(x.message, "no"); }
  G.apri(e(titolo), `<p class="centro tenue">Spostala con il dito</p><canvas id="rit" width="${lato}" height="${lato}" style="display:block;width:min(78vw,330px);height:auto;aspect-ratio:1;margin:12px auto;border-radius:50%;border:4px solid var(--ink);box-shadow:var(--ombra);touch-action:none;background:#fff"></canvas><input type="range" id="rit-z" min="100" max="400" value="100" style="--p:0" aria-label="Ingrandisci"><button class="bot pieno largo" style="margin-top:16px" id="rit-ok">${ic("check")}Usa questa foto</button>`, { tipo: "ritaglio" });
  const c = $("#rit"), x = c.getContext("2d"), base = lato / Math.min(img.naturalWidth, img.naturalHeight), meta = lato / 2; let z = 1, cx = img.naturalWidth / 2, cy = img.naturalHeight / 2, t = null;
  const dis = () => { const k = base * z, m = meta / k; cx = Math.max(m, Math.min(img.naturalWidth - m, cx)); cy = Math.max(m, Math.min(img.naturalHeight - m, cy)); x.fillStyle = "#fff"; x.fillRect(0, 0, lato, lato); x.drawImage(img, meta - cx * k, meta - cy * k, img.naturalWidth * k, img.naturalHeight * k); }; dis();
  c.onpointerdown = (v) => { c.setPointerCapture(v.pointerId); t = [v.clientX, v.clientY]; }; c.onpointerup = c.onpointercancel = () => { t = null; };
  c.onpointermove = (v) => { if (!t) return; const k = base * z * (c.clientWidth / lato); cx -= (v.clientX - t[0]) / k; cy -= (v.clientY - t[1]) / k; t = [v.clientX, v.clientY]; dis(); };
  $("#rit-z").oninput = (v) => { z = v.target.value / 100; v.target.style.setProperty("--p", (v.target.value - 100) / 3); dis(); };
  $("#rit-ok").onclick = async (v) => { const b = v.currentTarget; b.disabled = true; try { const f = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.88)); const { foto } = await grezzo("carica", f); await salva(foto); await sincronizza(true); G.chiudi(); avviso(ok); } catch (y) { avviso(y.message, "no"); b.disabled = false; } };
}

/* ================= altre famiglie ================= */
export const FM = { d: null };
export function vistaFamiglie() {
  const d = FM.d; if (!S.stato.gestore) return testa("Altre famiglie", "famiglia") + vuoto("lock", "Riservata", "Le altre famiglie le crea chi gestisce Dama Home.");
  return testa("Altre famiglie", "famiglia") + `<div class="fumetto" style="margin-top:14px">Ogni famiglia ha la sua casa separata: persone, chat, dispositivi e note. Una famiglia non vede niente dell'altra, e nemmeno tu.</div>
  <div class="box"><form data-f="nuova-famiglia"><label class="campo" style="margin-top:0">Nome della famiglia<input name="nome" maxlength="40" placeholder="Casa di mamma e papà" autocomplete="off" required></label><button class="bot pieno largo" style="margin-top:14px">${ic("house-plus")}Crea la famiglia</button></form></div>
  ${!d ? `<div class="vuoto">${ic("refresh-cw", "gira")}</div>` : d.famiglie.length ? `<div class="titoletto"><h2>${d.famiglie.length} su ${d.max}</h2></div><div class="lista">${d.famiglie.map((f) => `<div><span class="icona">${ic("house")}</span><span class="sp"><b>${e(f.nome)}</b><small>${f.ferma ? "Chiusa: i dati restano salvati" : f.attesa ? "Aspetta il capofamiglia" : f.accesa ? "Attiva" : "Si sta accendendo"}</small></span>${f.ferma ? `<button class="bot min" data-a="famiglia-az" data-z="riapri" data-id="${e(f.id)}">Riapri</button>` : f.attesa ? `<button class="bot min pieno" data-a="famiglia-az" data-z="codice" data-id="${e(f.id)}">Codice</button>` : `<button class="bot min" data-a="famiglia-az" data-z="ferma" data-id="${e(f.id)}" data-n="${e(f.nome)}">Chiudi</button>`}</div>`).join("")}</div>` : ""}`;
}
