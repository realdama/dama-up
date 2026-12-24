/* Anomalie: che cosa non va nelle app Dama, con parole semplici. La vede solo chi gestisce Stelvio. */
(()=>{
const LIV={grave:["red","grave","🔴"],attenzione:["yel","da guardare","🟡"],nota:["cy","nota","🔵"]};
const admin=()=>!!(S.stato&&S.stato.utente&&S.stato.utente.admin);
window.caricaAnomalie=async()=>{if(S.load.an||!admin())return;S.load.an=1;try{S.anomalie=await api("/api/anomalie");if(S.route==="anomalie")render()}catch(e){if(!S.anomalie)toast(e.message)}finally{S.load.an=0}};
setInterval(()=>{if(TOKEN&&S.route==="anomalie"&&!document.hidden&&navigator.onLine)caricaAnomalie()},10000);
const perClaude=(a,app)=>`Anomalia nell'app ${app?app.nome:a.app}${app&&app.versione?" (versione "+app.versione+")":""}\n${a.titolo}: ${a.testo}\nDal ${new Date(a.dal).toLocaleString("it-IT",{timeZone:"Europe/Rome",dateStyle:"short",timeStyle:"short"})}.${app&&app.url?"\nIndirizzo: "+app.url:""}\nTrova la causa, correggi e controlla che non torni. Non cancellare dati.`;
window.faiAnomalia=async el=>{const z=el.dataset.z,id=el.dataset.id,A=S.anomalie,a=A&&A.aperte.find(x=>x.id===id),app=a&&A.app.find(x=>x.id===a.app);
 if(z==="claude")return copia(perClaude(a,app));
 el.disabled=true;
 try{
  if(z==="copia"){S.centrale=await api("/api/centrale-app",{azione:"copia",id:a.app});S.anomalie=await api("/api/anomalie",{azione:"controlla"});toast("Copia fatta")}
  else{S.anomalie=await api("/api/anomalie",{azione:z,id:id||""});toast(z==="controlla"?"Controllate tutte":"Segnata come vista")}
  if(S.stato)S.stato.anomalie=conto();
 }catch(e){toast(e.message)}
 render()};
const conto=()=>{const l=S.anomalie.aperte,n=v=>l.filter(a=>a.livello===v).length;return{gravi:n("grave"),attenzione:n("attenzione"),note:n("nota"),nuove:l.filter(a=>!a.letta&&a.livello!=="nota").length}};
/* quante ce ne sono: pillola in Oggi, segno in Altro, riga in Centrale */
window.pillolaAnomalie=()=>{const c=S.stato&&S.stato.anomalie;if(!c||!c.nuove)return"";const n=c.nuove;return`<button class="pill ${c.gravi?"b":"w"}" data-act="go" data-to="anomalie"><i></i>${n} ${n===1?"anomalia":"anomalie"}</button>`};
window.segnoAnomalie=()=>{const c=S.stato&&S.stato.anomalie,n=c?c.gravi+c.attenzione:0;return n?`<span class="bdgs ${c.gravi?"red":"yel"}">${n}</span>`:'<span class="bdgs grn">ok</span>'};
window.vAnomalie=()=>{
 const A=S.anomalie,head=`${back()}<div class="head"><h1 class="h1">Anomalie</h1>${A?'<button class="btn sm" data-act="an" data-z="controlla">Controlla ora</button>':""}</div>`;
 if(!admin())return head+'<div class="card"><div class="empty">Questa pagina la vede solo chi gestisce Stelvio.</div></div>';
 if(!A)return head+spinner;
 const c=conto(),serie=c.gravi+c.attenzione,nome=id=>(A.app.find(x=>x.id===id)||{}).nome||(id==="shield"?"Dama Shield":id);
 const carta=a=>{const app=A.app.find(x=>x.id===a.app),[cl,et]=LIV[a.livello]||LIV.nota;
  return`<div class="card pad an an-${a.livello}"><div class="an-t"><span class="ico">${app?app.icona:"🛡️"}</span><div class="rt"><div class="t1">${esc(a.titolo)}</div><div class="t2">${esc(nome(a.app))} · da ${daQuanto(a.dal).replace(" fa","").replace("adesso","poco")}</div></div><span class="bdgs ${cl}">${et}</span></div>
  <p class="an-x">${esc(a.testo)}</p>${a.fare?`<p class="an-f"><b>Cosa fare</b> ${esc(a.fare)}</p>`:""}
  <div class="btns">${a.copia?`<button class="btn sm" data-act="an" data-z="copia" data-id="${esc(a.id)}">Fai una copia</button>`:""}${a.livello==="nota"&&!/Claude/.test(a.fare)?"":`<button class="btn sm sec" data-act="an" data-z="claude" data-id="${esc(a.id)}">Copia per Claude</button>`}${/:(giu|lenta|instabile)$/.test(a.id)?'<button class="btn sm sec" data-act="go" data-to="centrale">Centrale</button>':""}${a.letta?'<span class="an-v">✓ vista</span>':`<button class="btn sm sec" data-act="an" data-z="letta" data-id="${esc(a.id)}">Ho visto</button>`}</div></div>`};
 const righe=A.app.map(x=>{const l=A.aperte.filter(a=>a.app===x.id),g=l.some(a=>a.livello==="grave"),s=l.filter(a=>a.livello!=="nota").length;
  return`<div class="row"><div class="ico">${x.icona}</div><div class="rt"><div class="t1">${esc(x.nome)}</div><div class="t2">${x.ok?(x.legge?"Accesa · controllo errori, copie e dati":x.aggiunta?"Accesa":"Accesa · non manda ancora i suoi numeri"):"Non risponde adesso"}</div></div><span class="bdgs ${g?"red":s?"yel":x.ok?"grn":"yel"}">${g?"grave":s?s+(s===1?" cosa":" cose"):x.ok?"ok":"attendi"}</span></div>`}).join("");
 return head+`<div class="card pad gold"><div class="t1">${serie?(serie===1?"C’è una cosa da sistemare":`Ci sono ${serie} cose da sistemare`):"Tutte le app sono a posto"}</div><div class="t2" style="margin-top:4px">${A.ts?`Ultimo controllo: ${daQuanto(A.ts)}. `:"Primo controllo in corso. "}Guardo ogni minuto se le app rispondono, e poi errori, copie di sicurezza, spazio, aggiornamenti e pagine rotte. Se c’è qualcosa di grave ti arriva subito una notifica, anche con l’app chiusa.</div></div>
 ${A.aperte.map(carta).join("")}
 ${sec("App controllate",A.app.length)}<div class="card">${righe}</div>
 ${A.risolte.length?sec("Risolte di recente")+`<div class="card">${A.risolte.map(r=>`<div class="row"><div class="ico">✅</div><div class="rt"><div class="t1">${esc(r.titolo)}</div><div class="t2">${esc(nome(r.app))} · risolta ${daQuanto(r.fine)}</div></div></div>`).join("")}</div>`:""}
 <p class="note">Se si ferma Stelvio non può avvisarti da solo: per questo c’è anche il controllo di Claude, ogni tre ore.</p>`};
})();
