/* App collegate: che cosa succede nelle altre app Dama e i comandi permessi. La vede solo chi gestisce Stelvio.
   I permessi si danno e si cambiano dentro ogni app, dal profilo e con il PIN. Quello che arriva resta in memoria: sul telefono non si salva niente. */
(()=>{
const admin=()=>!!(S.stato&&S.stato.utente&&S.stato.utente.admin),app=id=>S.lg&&S.lg.app.find(a=>a.id===id),mie=()=>admin()&&S.lg?S.lg.app.filter(a=>a.collegata):[];
const aperte=new Set();let letta=0,giro=0;/* le voci aperte, e quando si è letto l'ultima volta */
document.head.append(Object.assign(document.createElement("style"),{textContent:`.lg-f{display:block;margin-top:4px}.lg-cod{font:700 34px/1 ui-monospace,Menlo,monospace;letter-spacing:.1em;text-align:center;padding:18px 8px;margin:14px 0;border:3px dashed var(--k,currentColor);border-radius:16px;background:#fff;color:#0b1020;user-select:all;-webkit-user-select:all}
.lg-ol{margin:12px 0 0;padding-left:22px;line-height:1.5}.lg-ol li{margin:4px 0}.lg-n{display:flex;flex-wrap:wrap;gap:6px 16px;padding:10px 0;border-bottom:1px solid var(--line2);font-size:15px}.lg-n b{font-size:17px}
.lg-t{display:flex;align-items:center;gap:12px;margin-bottom:4px}.lg-t .ico{width:46px;height:46px;font-size:24px}.lg-t .h2{margin:0}.row.lg-v>svg{transition:transform .15s}.row.lg-v.su>svg{transform:rotate(90deg)}.lg-r{padding-left:8px}.lg-r .row:last-child{border-bottom:1px solid var(--line2)}.lg-r .dayh{padding:12px 0 2px}
.lg-b{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}.lg-b .btn{flex:1 1 auto}.row .btn.sm{flex:none}.row.lg-si .t2{font-weight:600}`}));

window.caricaLegami=async(subito)=>{
 if(!TOKEN||!admin()||(giro&&!subito))return;const io=++giro;
 try{const v=await api("/api/legami?se="+(S.lg&&!subito?S.lg.segno:""));letta=Date.now();if(io!==giro||!TOKEN||v.uguale)return;metti(v)}catch(e){if(!S.lg&&S.route==="collegate")toast(e.message)}finally{if(io===giro)giro=0}};
function metti(v){const prima=S.lg;S.lg=v;
 if(prima)for(const a of v.app)if(a.collegata&&prima.app.find(x=>x.id===a.id)?.attesa){toast(a.nome+" è collegata ✓",3500);try{blip("ok")}catch(e){}closeSheet()}
 if(["oggi","agenda","altro","collegate"].includes(S.route))render()}
const manda=async(via,b)=>{const j=await api("/api/legami/"+via,b);giro=0;metti(j);return j};
setInterval(()=>{if(!TOKEN||document.hidden||!navigator.onLine||!admin())return;const aspetta=S.route==="collegate"&&S.lg?.app.some(a=>a.attesa&&a.attesa!=="male");
 if(aspetta||(["oggi","agenda","collegate"].includes(S.route)&&Date.now()-letta>(S.route==="collegate"?15000:45000)))caricaLegami()},2500);

const ogg=()=>S.lg?.oggi||today(),righeDi=(a,g)=>Object.values(a.viste||{}).flatMap(v=>v.righe.filter(r=>r.giorno===g)).sort((x,y)=>(x.ora||"").localeCompare(y.ora||""));
const comando=(a,r)=>{const k=r.tasto;if(!k)return"";const d=`data-app="${esc(a.id)}" data-r="${esc(r.id)}"`;return typeof k.si==="boolean"?`<label class="sw" aria-label="${esc(r.t)}"><input type="checkbox" data-lgk ${d}${k.si?" checked":""}><span></span></label>`:`<button class="btn sm" data-lg="tasto" ${d}>${esc(k.t||"Vai")}</button>`};
const riga=(a,r,conGiorno)=>`<div class="row${r.tasto?.si?" lg-si":""}">${r.ora&&!conGiorno?`<div class="tm">${esc(r.ora)}${r.fine?`<small class="lg-f">${esc(r.fine)}</small>`:""}</div>`:`<div class="ico">${esc(r.ic||a.icona)}</div>`}<div class="rt"><div class="t1">${esc(r.t)}</div>${r.s||conGiorno?`<div class="t2">${esc([conGiorno&&r.giorno?quando(r.giorno,r.ora):"",r.s].filter(Boolean).join(" · "))}</div>`:""}</div>${comando(a,r)}</div>`;

/* Oggi: una riga per app. Agenda: quello che c'è quel giorno, e il puntino nel calendario */
window.oggiLegami=()=>{const l=mie();return l.length?sec("Dalle tue app",`<a data-act="go" data-to="collegate">tutte</a>`)+`<div class="card">${l.map(a=>`<div class="row tap" data-lg="vai" data-app="${esc(a.id)}" role="button" tabindex="0"><div class="ico">${a.icona}</div><div class="rt"><div class="t1">${esc(a.nome)}</div><div class="t2">${esc(a.stato==="ok"?a.breve||"Niente di nuovo":stato(a))}</div></div>${a.fare?`<span class="bdgs yel">${a.fare}</span>`:""}${IC.chev}</div>`).join("")}</div>`:""};
window.giornoLegami=g=>{const t=mie().map(a=>righeDi(a,g).map(r=>riga(a,{...r,s:[r.s,a.nome].filter(Boolean).join(" · "),tasto:null})).join("")).join("");return t?sec("Dalle tue app",quando(g))+`<div class="card">${t}</div>`:""};
window.puntoLegami=g=>mie().some(a=>Object.values(a.viste||{}).some(v=>v.righe.some(r=>r.giorno===g)));
window.fraseLegami=()=>{const n=mie().length;return n?(n===1?"1 app collegata":n+" app collegate"):"Dama Zampa, Dama Work, Dama Home e Alfanauti"};

const stato=a=>a.stato==="caduta"?"Non riconosce più il collegamento: ricontrollo tra poco":a.stato==="guasta"?"Adesso non risponde":a.stato==="attesa"?"Sto leggendo…":a.vecchia?"Dati di "+daQuanto(a.quando).replace("adesso","poco fa"):"Aggiornata "+daQuanto(a.quando);
function voce(a,k,v){const id=a.id+":"+k,su=aperte.has(id),n=v.righe.length+v.numeri.length;let g="";
 return`<div class="row${n?" tap lg-v":""}${su&&n?" su":""}"${n?` data-lg="apri" data-id="${esc(id)}" role="button" tabindex="0" aria-expanded="${su}"`:""}><div class="rt"><div class="t1">${esc(v.nome)}</div><div class="t2">${v.errore?"Adesso non riesco a leggere":esc(v.frase||(v.righe.some(r=>r.tasto)?"Tocca per accendere, spegnere e avviare":"Niente di nuovo"))}</div></div>${v.fare?`<span class="bdgs yel">${v.fare}</span>`:""}${n?IC.chev:""}</div>${su&&n?`<div class="lg-r">${v.numeri.length?`<div class="lg-n">${v.numeri.map(([t,x])=>`<span>${esc(t)} <b>${esc(x)}</b></span>`).join("")}</div>`:""}${v.righe.map(r=>(r.giorno&&r.giorno!==g?`<div class="dayh">${esc(quando(g=r.giorno))}</div>`:"")+riga(a,r)).join("")}</div>`:""}`}
const link=(a,x="")=>`${esc(a.url.replace(/\/$/,""))}/${x}`;
function carta(a){const V=Object.entries(a.viste),ore=V.some(([,v])=>v.conta?.length);
 return`<div class="card pad" id="lg-${esc(a.id)}"><div class="lg-t"><div class="ico">${a.icona}</div><div class="rt"><h2 class="h2">${esc(a.nome)}</h2><div class="t2">${esc(stato(a))}</div></div></div>
 ${V.map(([k,v])=>voce(a,k,v)).join("")}
 ${a.azioni.length?`<div class="lg-b">${a.azioni.map(z=>`<button class="btn sm" data-lg="modulo" data-app="${esc(a.id)}" data-a="${esc(z.id)}">${esc(z.ic)} ${esc(z.t)}</button>`).join("")}</div>`:""}
 ${ore?`<div class="swr" style="margin-top:8px"><div><div class="t1">Avvisami mezz’ora prima</div><div class="t2">Notifica prima di ogni cosa con un orario</div></div><label class="sw" aria-label="Avvisami mezz’ora prima"><input type="checkbox" data-lgavv="${esc(a.id)}"${a.avvisi?" checked":""}><span></span></label></div>`:""}
 <div class="lg-b"><a class="btn sm sec" href="${link(a)}" target="_blank" rel="noopener">Apri</a><button class="btn sm sec" data-lg="permessi" data-app="${esc(a.id)}">Permessi</button><button class="btn sm sec" data-lg="togli" data-app="${esc(a.id)}">Scollega</button></div></div>`}
function attesa(a){
 if(a.attesa==="controllo")return`<div class="card pad gold"><div class="t1">${a.icona} Sto controllando ${esc(a.nome)}…</div><div class="t2" style="margin-top:4px">Ci vuole qualche secondo.</div></div>`;
 if(a.attesa==="male")return`<div class="card pad an an-attenzione"><div class="t1">${esc(a.nome)} non ha confermato</div><p class="an-x">Il codice era giusto, ma l’app non ha risposto. Riprova con un codice nuovo.</p><div class="btns"><button class="btn sm" data-lg="inizia" data-app="${esc(a.id)}">Nuovo codice</button><button class="btn sm sec" data-lg="annulla" data-app="${esc(a.id)}">Lascia stare</button></div></div>`;
 return`<div class="card pad gold"><div class="t1">${a.icona} Codice per ${esc(a.nome)}</div><div class="lg-cod">${esc(a.codice)}</div><ol class="lg-ol"><li>Apri ${esc(a.nome)}</li><li>Tocca la tua foto, poi «App collegate»</li><li>Scrivi il codice e scegli i permessi</li></ol><p class="t2" style="margin:10px 0 0">Vale una volta sola, fino alle ${new Date(a.scade).toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"})}. Poi torna qui: si collega da sola.</p><div class="lg-b"><a class="btn sm" href="${link(a,"#collega="+a.codice)}" target="_blank" rel="noopener">Apri ${esc(a.nome)}</a><button class="btn sm sec" data-lg="copia" data-app="${esc(a.id)}">Copia il codice</button><button class="btn sm sec" data-lg="annulla" data-app="${esc(a.id)}">Annulla</button></div></div>`}
window.vCollegate=()=>{const head=`${back()}<div class="head"><h1 class="h1">App collegate</h1></div>`;
 if(!admin())return head+'<div class="card"><div class="empty">Questa pagina la vede solo chi gestisce Stelvio.</div></div>';
 if(!S.lg)return head+(navigator.onLine?spinner:'<div class="card"><div class="empty">Serve la rete per leggere le altre app.</div></div>');
 const l=S.lg.app,si=l.filter(a=>a.collegata),in_=l.filter(a=>!a.collegata&&a.attesa),da=l.filter(a=>!a.collegata&&!a.attesa&&a.pronta),no=l.filter(a=>!a.collegata&&!a.attesa&&!a.pronta);
 return head+`${in_.map(attesa).join("")}${si.length?"":`<div class="card pad gold"><div class="t1">${T("Stelvio lavora con le sue app","Stelvio lavora con le tue app")}</div><div class="t2" style="margin-top:4px">${T("Vede e fa solo quello che gli permette lei. I permessi si danno dentro ogni app, dal suo profilo e con il suo PIN, e si tolgono quando vuole.","Vede e fa solo quello che gli permetti tu. I permessi si danno dentro ogni app, dal tuo profilo e con il tuo PIN, e si tolgono quando vuoi.")}</div></div>`}
 ${si.map(carta).join("")}
 ${da.length?sec("Da collegare",da.length)+`<div class="card">${da.map(a=>`<div class="row"><div class="ico">${a.icona}</div><div class="rt"><div class="t1">${esc(a.nome)}</div><div class="t2">Pronta</div></div><button class="btn sm" data-lg="inizia" data-app="${esc(a.id)}">Collega</button></div>`).join("")}</div>`:""}
 ${no.length?sec("In arrivo")+`<div class="card">${no.map(a=>`<div class="row"><div class="ico">${a.icona}</div><div class="rt"><div class="t1">${esc(a.nome)}</div><div class="t2">Non si può ancora collegare</div></div></div>`).join("")}</div>`:""}
 ${si.length?`<p class="note">${T("Può chiederlo anche in chat o a Siri:","Puoi chiederlo anche in chat o a Siri:")} ${esc(esempi(si))}. All’intelligenza artificiale esterna, se la usi, arrivano solo i totali, mai i nomi.</p>`:""}`};
const ESEMPI={zampa:"«cosa c’è domani al salone?»",ore:"«chi lavora oggi?»",home:"«spegni la luce della cucina»",alfanauti:"«quando è la prossima tappa?»"},esempi=l=>l.map(a=>ESEMPI[a.id]).filter(Boolean).slice(0,3).join(", ");

const campo=f=>{const n=`name="${esc(f.k)}"${f.forse?"":" required"}`,e=f.forse?` <small>(se vuoi)</small>`:"";
 if(f.tipo==="scelta")return`<label class="f"><span>${esc(f.t)}${e}</span><select ${n}>${f.forse?'<option value=""></option>':""}${f.voci.map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join("")}</select></label>`;
 if(f.tipo==="si")return`<div class="swr"><span>${esc(f.t)}</span><label class="sw"><input type="checkbox" name="${esc(f.k)}"><span></span></label></div>`;
 return`<label class="f"><span>${esc(f.t)}${e}</span><input ${n} ${f.tipo==="data"?`type="date" min="${ogg()}" value="${f.forse?"":ogg()}"`:f.tipo==="ora"?`type="time" value="${f.forse?"":pad(Math.min(23,new Date().getHours()+1))+":00"}"`:f.tipo==="numero"?'type="text" inputmode="decimal"':`type="text" maxlength="${f.max||120}" autocomplete="off"`}></label>`};
function modulo(a,z){openSheet(`${shHead(esc(z.t))}<form data-lgf data-app="${esc(a.id)}" data-a="${esc(z.id)}"><p class="t2" style="margin:0 0 12px">${a.icona} ${esc(a.nome)}</p>${z.campi.map(campo).join("")}<button class="btn block" style="margin-top:14px">Fatto</button></form>`)}
const fai=async(b,el)=>{if(el)el.disabled=true;try{const j=await manda("fai",b);toast(j.detto,3200);try{blip("ok")}catch(e){}return true}catch(e){toast(e.message,4000);return false}finally{if(el)el.disabled=false}};
const rigaDa=el=>{const a=app(el.dataset.app);return Object.values(a?.viste||{}).flatMap(v=>v.righe).find(r=>r.id===el.dataset.r)};

const FAI={
 vai:id=>{go("collegate");requestAnimationFrame(()=>document.getElementById("lg-"+id)?.scrollIntoView({block:"start"}))},
 apri:(_,el)=>{const id=el.dataset.id;aperte.has(id)?aperte.delete(id):aperte.add(id);render(true)},
 inizia:async(id,el)=>{el.disabled=true;await manda("inizia",{app:id});scrollTo(0,0)},
 annulla:async id=>{await manda("annulla",{app:id})},
 copia:id=>copia(app(id).codice),
 modulo:(id,el)=>{const a=app(id),z=a.azioni.find(x=>x.id===el.dataset.a);if(z)modulo(a,z)},
 tasto:async(id,el)=>{const r=rigaDa(el);if(r)await fai({app:id,azione:r.tasto.a,valori:r.tasto.v},el)},
 permessi:id=>{const a=app(id);openSheet(`${shHead("Permessi")}<p class="t2">In ${esc(a.nome)} Stelvio può vedere o fare:</p><div class="chips" style="flex-wrap:wrap;padding:6px 0">${Object.values(a.viste).map(v=>`<span class="chip">${esc(v.nome)}</span>`).join("")}${a.azioni.map(z=>`<span class="chip">${esc(z.t)}</span>`).join("")}</div><p style="line-height:1.5">Per cambiarli apri ${esc(a.nome)}, tocca la tua foto e poi «App collegate». Serve il tuo ${id==="home"||id==="alfanauti"?"accesso, con la password":"PIN"}.</p><a class="btn block" href="${link(a)}" target="_blank" rel="noopener">Apri ${esc(a.nome)}</a>`)},
 togli:id=>{const a=app(id);openSheet(`${shHead("Scollegare "+esc(a.nome)+"?")}<p style="line-height:1.5">Stelvio non vedrà più niente di ${esc(a.nome)} e non potrà fare niente. I dati dell’app non cambiano. Per ricollegarla serve un codice nuovo.</p><button class="btn block danger" data-lg="via" data-app="${esc(id)}">Scollega</button><button class="btn block sec" style="margin-top:10px" data-act="close">Lascia così</button>`)},
 via:async(id,el)=>{el.disabled=true;await manda("scollega",{app:id});closeSheet();toast(app(id).nome+" è scollegata")},
};
document.addEventListener("click",e=>{const el=e.target.closest("[data-lg]");if(!el)return;e.preventDefault();const f=FAI[el.dataset.lg];if(f)Promise.resolve().then(()=>f(el.dataset.app,el)).catch(x=>{el.disabled=false;toast(x.message,4000)})});
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches?.("[data-lg][role=button]")){e.preventDefault();e.target.click()}});
document.addEventListener("change",async e=>{const t=e.target;
 if(t.matches?.("[data-lgk]")){const r=rigaDa(t);if(r&&!(await fai({app:t.dataset.app,azione:r.tasto.a,valori:r.tasto.v},t)))t.checked=!t.checked}
 if(t.matches?.("[data-lgavv]")){try{await manda("avvisi",{app:t.dataset.lgavv,si:t.checked})}catch(x){t.checked=!t.checked;toast(x.message)}}});
document.addEventListener("submit",async e=>{const f=e.target.closest("form[data-lgf]");if(!f)return;e.preventDefault();const a=app(f.dataset.app),z=a.azioni.find(x=>x.id===f.dataset.a),v={};for(const c of z.campi){const i=f.elements[c.k];v[c.k]=c.tipo==="si"?i.checked:i.value.trim()}if(await fai({app:a.id,azione:z.id,valori:v},f.querySelector("button")))closeSheet()});
})();
