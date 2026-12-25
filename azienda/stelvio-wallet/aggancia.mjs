/* Aggancia il Wallet a Stelvio. Uso, dalla cartella app-stelvio:  node <questa cartella>/aggancia.mjs
   Copia i file nuovi e mette le righe che servono in index.html, server.ts, sw.js, cassetta.js, attrezzi.js e pop.css.
   Si può rilanciare: salta quello che c'è già. Se un punto non si trova più si ferma, dice quale e non scrive niente. */
import { readFileSync, writeFileSync, existsSync, copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path"; import { fileURLToPath } from "node:url";
const QUI = dirname(fileURLToPath(import.meta.url)), APP = process.cwd(), F = new Map(), no = [], fatte = [];
if (!existsSync(join(APP, "server.ts")) || !existsSync(join(APP, "public/cassetta.js"))) { console.error("Lanciami dalla cartella app-stelvio"); process.exit(1); }
const leggi = (f) => { if (!F.has(f)) F.set(f, readFileSync(join(APP, f), "utf8")); return F.get(f); };
/** prova = già fatto; altrimenti cambia `da` (deve esserci una volta sola) in `a` */
function metti(f, cosa, prova, da, a) {
  const t = leggi(f); if (prova.test(t)) return fatte.push("già a posto: " + cosa);
  const n = typeof da === "string" ? t.split(da).length - 1 : (t.match(new RegExp(da, da.flags.replace("g", "") + "g")) || []).length;
  if (n !== 1) return no.push(`${f}: ${cosa} (trovato ${n} volte)`); F.set(f, t.replace(da, typeof a === "string" ? () => a : a)); fatte.push(cosa);
}
/* ---- index.html ---- */
metti("index.html", "script carte.js", /public\/carte\.js/, `<script src="/public/social.js?v=__VERSION__"></script>`, `<script src="/public/social.js?v=__VERSION__"></script>\n<script src="/public/carte.js?v=__VERSION__"></script>`);
metti("index.html", "pagina sotto Altro", /const ALTRO=\[[^\]]*"wallet"/, /(const ALTRO=\[[^\]]*)\]/, (_, a) => a + `,"wallet"]`);
metti("index.html", "pagina fissa", /elWallet=/, `append(elSocial)}},elSocial=document.createElement("dama-social");`, `append(elSocial)},wallet:()=>{const q=$("#wallet");if(q&&!q.firstChild)q.append(elWallet)}},elSocial=document.createElement("dama-social"),elWallet=document.createElement("dama-wallet");`);
metti("index.html", "avvio del Wallet", /DamaCarte\.avvia\(/, /\nconst rotta=\(\)=>\{/, () => `
DamaCarte.avvia({chi:()=>TOKEN?S.stato?.utente?.archivio||S.utente||"":"",cassetta:()=>window.StelvioAttrezzi,avviso:(t,male)=>toast(t,Math.max(2600,t.length*65)),suono:k=>blip(k==="fatto"?"ok":"tap"),chiuso:()=>{if(location.hash.startsWith("#wallet/"))history.replaceState(null,"","#wallet")},
 agenda:{metti:async(kind,id,data)=>{const j=await dati("/api/salva",{kind,id:id&&S.items.has(id)?id:undefined,data});applica(j.items);return j.items?.[0]?.id||id||""},togli:async id=>{if(!S.items.has(id))return;const j=await dati("/api/elimina",{id});applica(j.items)}},
 chiedi:async(metodo,via,corpo)=>{const h={Authorization:"Bearer "+TOKEN};if(metodo==="POST")h["X-Stelvio"]="1";const b=corpo instanceof Uint8Array;if(corpo!=null)h["Content-Type"]=b?"application/octet-stream":"application/json";const r=await fetch("/api/carte"+via,{method:metodo,headers:h,body:corpo==null?undefined:b?corpo:JSON.stringify(corpo),signal:AbortSignal.timeout?.(b||/foto/.test(via)?60000:20000)});if(r.status===401&&TOKEN)esci(true);return r}});
const rotta=()=>{`);
metti("index.html", "indirizzo di una carta", /r==="wallet"&&x/, `if(r==="social"&&x)DamaSocial.apri(x);`, `if(r==="social"&&x)DamaSocial.apri(x);if(r==="wallet"&&x)DamaCarte.apri(x);`);
metti("index.html", "vista", /wallet:\(\)=>`\$\{back\(\)\}/, `<div id="social"></div>\`,`, `<div id="social"></div>\`,wallet:()=>\`\${back()}<div class="head"><h1 class="h1">Wallet</h1><button class="btn sm" data-wallet>+ Aggiungi</button></div><div id="wallet"></div>\`,`);
metti("index.html", "riga in Oggi", /data-to="wallet"/, `<div class="row tap" data-act="go" data-to="social"><div class="ico i-ev">📣</div>`, `<div class="row tap" data-act="go" data-to="wallet"><div class="ico i-sc">💳</div><div class="rt"><div class="t1">Wallet</div><div class="t2">\${esc(DamaCarte.riassunto())}</div></div>\${IC.chev}</div><div class="row tap" data-act="go" data-to="social"><div class="ico i-ev">📣</div>`);
metti("index.html", "riga in Altro", /r\("wallet"/, `<div class="card">\${r("social","📣"`, `<div class="card">\${r("wallet","💳","i-sc","Wallet","Carte, documenti e biglietti")}\${r("social","📣"`);
metti("index.html", "comando in chat", /DamaCarte\.chiedi\(/, / if\(!testo&&!img\)return;\n/, (x) => x + ` if(!img){const w=DamaCarte.chiedi(testo);if(w){if(ta){ta.value="";autoGrow(ta)}location.hash="#wallet"+(w.id?"/"+w.id:"");return toast(w.testo)}}\n`);
metti("index.html", "aggiornamento in attesa", /DamaCarte\.aperto\(\)/, `||DamaSocial.aperto()`, `||DamaSocial.aperto()||DamaCarte.aperto()`);
/* ---- server.ts ---- */
metti("server.ts", "import", /from "\.\/carte\.ts"/, /\nimport \{ cassetta \}[^\n]*\n/, (x) => x + `import { carte } from "./carte.ts";\n`);
metti("server.ts", "attrezzo personale «carte» e cassaforte", /"whatsapp", "carte"\]/, /("whatsapp")(\]\.map\(\(k\) => \[k, "p" as const\]\)\)\);\n)/, (_, a, b) => `${a}, "carte"${b}const CARTE = carte({ db, cartella: DATA }); // Wallet: cassaforte e foto chiuse\n`);
metti("server.ts", "copia di ogni notte", /CARTE\.esporta\(\)/, `social: SOCIAL.esporta() }`, `social: SOCIAL.esporta(), carte: CARTE.esporta() }`);
metti("server.ts", "utente eliminato", /CARTE\.dimentica\(/, /(function eliminaUtente\(uid: string\) \{\n[^\n]*SOCIAL\.dimentica\(uid\);)/, (_, a) => a + ` CARTE.dimentica(uid);`);
metti("server.ts", "indirizzi /api/carte", /\/api\/carte/, `  if (p.startsWith("/api/strade/")) {\n`, `  if (p === "/api/carte" || p.startsWith("/api/carte/")) {
    const s = sessione(req); if (!s) return json({ error: "Sessione scaduta: entri di nuovo" }, 401); const via = p.slice(11), foto = /^foto\\/[^/]+$/.test(via);
    if (Number(req.headers.get("content-length") || 0) > (foto ? 950_000 : 20_000)) return json({ error: "Troppi dati insieme" }, 413);
    try {
      const r = CARTE.api(s.uid, via, m, m === "POST" ? (foto ? new Uint8Array(await req.arrayBuffer()) : await req.json().catch(() => ({}))) : null);
      return r instanceof Uint8Array ? new Response(r, { headers: { ...SEC, "Content-Type": "application/octet-stream", "Cache-Control": "private, no-store" } }) : json(r);
    } catch (e: any) { if (!e.stato) throw e; return json({ error: e.message, ...(e.altro || {}) }, e.stato); }
  }
  if (p.startsWith("/api/strade/")) {
`);
/* ---- altri file ---- */
metti("sw.js", "file da tenere anche senza rete", /public\/carte\.js/, `"/public/social.js", `, `"/public/social.js", "/public/carte.js", `);
metti("public/cassetta.js", "salvataggio da fuori", /metti: \(r\) =>/, `return { apri, avvisi, sincronizza, di: ctx.di };`, `return { apri, avvisi, sincronizza, di: (x) => { carica(); return ctx.di(x); }, metti: (r) => { carica(); metti(r); return sincronizza(); } };`);
metti("public/attrezzi.js", "aggiornamento a ogni giro", /DamaCarte\.aggiorna/, `conto: () => DamaRubrica.aggiorna(), chiuso`, `conto: () => { DamaRubrica.aggiorna(); DamaCarte.aggiorna(); }, chiuso`);
metti("public/pop.css", "colori del Wallet", /dama-wallet/, /(html:not\(#_\) dama-social\{)/, (x) => `html:not(#_) dama-wallet{margin:2px 0 34px}\n${x}`);
if (no.length) { console.error("Non ho scritto niente. Punti da sistemare a mano:\n- " + no.join("\n- ")); process.exit(1); }
for (const [f, t] of F) writeFileSync(join(APP, f), t);
mkdirSync(join(APP, "prove"), { recursive: true });
for (const f of ["carte.ts", "public/carte.js", "public/codici.js", "public/codici.wasm", "public/codici-LICENZA.txt", "prove/carte.mjs"]) if (existsSync(join(QUI, f))) copyFileSync(join(QUI, f), join(APP, f));
console.log(fatte.join("\n"));
