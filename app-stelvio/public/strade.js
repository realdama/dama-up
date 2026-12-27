/* Strade: la mappa con autovelox, tutor, semafori, ZTL, lavori e pericoli; il controllo di un viaggio; gli avvisi mentre si guida.
   I dati arrivano da OpenStreetMap attraverso il server di Stelvio e restano sul telefono: gli avvisi funzionano anche senza rete. */
const Strade=(()=>{
const T={a:["📷","Autovelox"],t:["🛣️","Tutor"],s:["🚦","Semaforo con telecamera"],z:["⛔","Varco ZTL"],l:["🚧","Lavori"],x:["🚫","Strada chiusa"],i:["💥","Incidente"],p:["⚠️","Pericolo"],g:["🌊","Guado"],r:["🚂","Passaggio a livello"],c:["🎥","Altro controllo"]};
const F=[["a","📷","Autovelox",["a"]],["t","🛣️","Tutor",["t"]],["s","🚦","Semafori",["s"]],["z","⛔","ZTL",["z"]],["l","🚧","Lavori e chiusure",["l","x","i"]],["p","⚠️","Pericoli",["p","g"]],["r","🚂","Passaggi a livello",["r"]],["c","🎥","Altri controlli",["c"]]];
const SEGN=[["a","📷","Autovelox"],["z","⛔","ZTL"],["l","🚧","Lavori"],["x","🚫","Chiusa"],["i","💥","Incidente"],["p","⚠️","Pericolo"]];
const RT=6371008,RAD=Math.PI/180,C=.05;
const dist=(a,b,c,d)=>{const x=Math.sin((c-a)*RAD/2),y=Math.sin((d-b)*RAD/2);return 2*RT*Math.asin(Math.min(1,Math.sqrt(x*x+Math.cos(a*RAD)*Math.cos(c*RAD)*y*y)))};
const verso=(a,b,c,d)=>{const y=Math.sin((d-b)*RAD)*Math.cos(c*RAD),x=Math.cos(a*RAD)*Math.sin(c*RAD)-Math.sin(a*RAD)*Math.cos(c*RAD)*Math.cos((d-b)*RAD);return(Math.atan2(y,x)/RAD+360)%360};
const lontano=m=>m<950?`${Math.max(10,Math.round(m/(m<200?10:50))*(m<200?10:50))} m`:`${(m/1000).toLocaleString("it-IT",{maximumFractionDigits:m<9950?1:0})} km`;
const dico=m=>m<950?`${Math.max(50,Math.round(m/50)*50)} metri`:m<1500?"un chilometro":`${Math.round(m/1000)} chilometri`;
let D=null,griglia=new Map(),celle=new Map(),mie=[],pos=null,map=null,strato=null,forme=null,io=null,rotta=null,el=null,filtri=new Set(),viaggio=null,giro=null,meteo=null,errGps="",caricati=0,sceltaS="a",attesaL=null;
const viste=()=>{const b=Gruppo.bloccati();return b.length?mie.filter(s=>!b.includes(s.chi)):mie};/* le segnalazioni delle persone bloccate non si vedono e non avvisano */
const vivo=t=>F.some(f=>filtri.has(f[0])&&f[3].includes(t));
const chiaro=()=>document.documentElement.dataset.aspetto==="chiaro";
/* ---------- dati ---------- */
const metti=j=>{D=j;griglia=new Map();j.punti.forEach((p,i)=>{const k=Math.floor(p[0]/C)+"_"+Math.floor(p[1]/C);(griglia.get(k)||griglia.set(k,[]).get(k)).push(i)})};
async function dati(){
 const K="/strade-dati",ca=window.caches?await caches.open("strade-stelvio-1").catch(()=>null):null,v=ca&&await ca.match(K);
 if(!D&&v)try{metti(await v.json());disegna();quanti()}catch{}
 if(!navigator.onLine||Date.now()-caricati<6e5&&D&&D.punti.length)return;
 try{const et=D&&v?v.headers.get("etag")||"":"",r=await fetch("/api/strade/punti",{headers:{Authorization:"Bearer "+TOKEN,...(et?{"If-None-Match":et}:{})},cache:"no-store"});
  if(r.status===200){const t=await r.text();metti(JSON.parse(t));if(ca)await ca.put(K,new Response(t,{headers:{"Content-Type":"application/json",etag:r.headers.get("etag")||""}})).catch(()=>{})}
  if(r.ok||r.status===304){caricati=Date.now();disegna();quanti()}}catch{}}
const chiave=(a,b)=>Math.floor(a*4)+"_"+Math.floor(b*4);
async function chiediCelle(ks){ks=ks.filter(k=>!celle.has(k)).slice(0,4);if(!navigator.onLine)return;ks.forEach(k=>celle.set(k,[]));
 try{const j=await api("/api/strade/vivo?c="+ks.join(","));mie=j.mie;for(const k of ks){if(j.celle[k])celle.set(k,j.celle[k]);else setTimeout(()=>celle.delete(k),6e4)}disegna();vicini()}catch{ks.forEach(k=>celle.delete(k))}}
const intorno=(la,lo,m)=>{const dy=m/111000,dx=dy/Math.cos(la*RAD),out=[];if(D)for(let y=Math.floor((la-dy)/C);y<=Math.floor((la+dy)/C);y++)for(let x=Math.floor((lo-dx)/C);x<=Math.floor((lo+dx)/C);x++)for(const i of griglia.get(y+"_"+x)||[])out.push(D.punti[i]);
 for(let y=Math.floor((la-dy)*4);y<=Math.floor((la+dy)*4);y++)for(let x=Math.floor((lo-dx)*4);x<=Math.floor((lo+dx)*4);x++)for(const p of celle.get(y+"_"+x)||[])out.push(p);
 for(const s of viste())out.push([s.la,s.lo,s.t,0,Gruppo.pulito(s.nota)||"Segnalato da "+s.da,"m"+s.id]);
 return out.map(p=>({p,m:dist(la,lo,p[0],p[1])})).filter(x=>x.m<=m&&vivo(x.p[2])).sort((a,b)=>a.m-b.m)};
const zoneVicine=(la,lo,m)=>filtri.has("z")&&D?D.zone.filter(z=>{const d=m/111000;return la>z.box[0]-d&&la<z.box[2]+d&&lo>z.box[1]-d*1.4&&lo<z.box[3]+d*1.4}).map(z=>{let q=1e9,dn=false;for(const f of z.forma)for(let i=0,j=f.length-1;i<f.length;j=i++){if(f[i][0]>la!==f[j][0]>la&&lo<(f[j][1]-f[i][1])*(la-f[i][0])/(f[j][0]-f[i][0])+f[i][1])dn=!dn;const c=Math.cos(la*RAD)*111195,ax=(f[j][1]-lo)*c,ay=(f[j][0]-la)*111195,bx=(f[i][1]-lo)*c-ax,by=(f[i][0]-la)*111195-ay,l=bx*bx+by*by,u=l?Math.max(0,Math.min(1,-(ax*bx+ay*by)/l)):0;q=Math.min(q,Math.hypot(ax+u*bx,ay+u*by))}return{z,m:dn?0:q}}).filter(x=>x.m<=m).sort((a,b)=>a.m-b.m):[];
/* ---------- mappa ---------- */
const segno=p=>{const t=p[2],v=p[3];return v&&(t==="a"||t==="t")?`<span class="stk-l">${v}</span>`:`<span class="stk-e">${(T[t]||T.p)[0]}</span>`};
const icona=p=>L.divIcon({className:"",html:`<div class="stk stk-${p[2]}">${segno(p)}</div>`,iconSize:[36,36],iconAnchor:[18,18]});
const nota=p=>{const s=mie.find(x=>"m"+x.id===p[5]),d=pos?dist(pos.la,pos.lo,p[0],p[1]):0;return`<b>${esc((T[p[2]]||T.p)[1])}</b>${p[3]?`<i>Limite ${p[3]} km/h</i>`:""}${p[4]?`<span>${esc(Gruppo.pulito(p[4]))}</span>`:""}${d?`<span>A ${lontano(d)} da te</span>`:""}${s?`<span>${esc(s.da)}, ${daQuanto(s.ts)}</span>${s.mia?`<button class="btn sm danger" data-st="togli" data-id="${s.id}">Togli</button>`:""}${s.chi?`<button class="btn sm sec" data-gruppo="messaggio" data-id="${s.id}" data-chi="${esc(s.chi)}" data-nome="${esc(s.da)}" data-cosa="${esc(`${(T[s.t]||T.p)[1]} sulla Mappa strade${s.nota?": "+s.nota:""}`)}">Segnala</button>`:""}`:""}`};
/* il riquadro è della mappa, non del segno: così resta aperto quando i segni si ridisegnano */
let riquadro=null;const apri=(h,q,o)=>{const k=L.latLng(q).toString();if(riquadro&&riquadro.k===k&&map.hasLayer(riquadro.p))return map.closePopup(riquadro.p);riquadro={k,p:L.popup({closeButton:false,...o}).setLatLng(q).setContent(h)};map.openPopup(riquadro.p)};/* un secondo tocco sullo stesso segno lo chiude */
const conNota=(m,p)=>m.on("preclick",L.DomEvent.stopPropagation).on("click keypress",e=>{const k=e.originalEvent&&e.originalEvent.key;if(!k||k==="Enter")apri(nota(p),[p[0],p[1]],{offset:[0,-12]})}).addTo(strato);
function disegna(){
 if(!map||!strato)return;const b=map.getBounds().pad(.15),z=map.getZoom();strato.clearLayers();forme.clearLayers();
 if(D&&filtri.has("z")&&z>=9)for(const q of D.zone)if(b.intersects([[q.box[0],q.box[1]],[q.box[2],q.box[3]]]))for(const f of q.forma)L.polygon(f,{color:q.tipo==="lez"?"#2BE8FF":"#FF3DB4",weight:3,fillOpacity:.2}).on("click",e=>apri(`<b>${esc(q.nome)}</b><i>${q.tipo==="lez"?"Limiti per le auto più inquinanti":"Zona a traffico limitato"}</i><span>${q.orari?"Orari: "+esc(q.orari):"Controlla gli orari sui cartelli"}</span>`,e.latlng)).addTo(forme);
 const l=[];if(D)for(const p of D.punti)if(vivo(p[2])&&b.contains([p[0],p[1]]))l.push(p);
 if(z>=10)for(const c of celle.values())for(const p of c)if(vivo(p[2])&&b.contains([p[0],p[1]]))l.push(p);
 for(const s of viste())if(vivo(s.t)&&b.contains([s.la,s.lo]))l.push([s.la,s.lo,s.t,0,s.nota,"m"+s.id]);
 if(z>=14||l.length<=40&&z>=11)return l.slice(0,400).forEach(p=>conNota(L.marker([p[0],p[1]],{icon:icona(p)}),p));
 const g=new Map();for(const p of l){const q=map.project([p[0],p[1]],z),k=Math.floor(q.x/62)+"_"+Math.floor(q.y/62),x=g.get(k)||g.set(k,{n:0,x:0,y:0,p}).get(k);x.n++;x.x+=q.x;x.y+=q.y}
 for(const x of g.values()){if(x.n===1){conNota(L.marker([x.p[0],x.p[1]],{icon:icona(x.p)}),x.p);continue}
  const c=map.unproject([x.x/x.n,x.y/x.n],z),d=x.n<10?34:x.n<100?42:52;L.marker(c,{icon:L.divIcon({className:"",html:`<div class="stk-g" style="width:${d}px;height:${d}px">${x.n}</div>`,iconSize:[d,d],iconAnchor:[d/2,d/2]})}).on("click",()=>map.setView(c,Math.min(16,z+(z<8?3:2)))).addTo(strato)}}
const carica=(t,a)=>new Promise((ok,no)=>{const e=document.createElement(t);Object.assign(e,a);e.onload=ok;e.onerror=()=>no(new Error("La mappa non si è caricata: controlla la rete"));document.head.append(e)});
const leaflet=()=>window.L?Promise.resolve():attesaL||(attesaL=Promise.all([carica("link",{rel:"stylesheet",href:"/public/leaflet.css"+VA()}),carica("script",{src:"/public/leaflet.js"+VA()})]).catch(e=>{attesaL=null;throw e}));
async function mappa(){
 if(map)return map.invalidateSize();const box=el.querySelector(".st-m");
 try{await leaflet()}catch(e){box.innerHTML=`<p class="st-v">${esc(e.message)}</p>`;return}if(map)return;box.innerHTML="";
 const u=LS.get("strade_vista",null)||[42.2,12.6,6];map=L.map(box,{zoomControl:false,attributionControl:false,maxBounds:[[33,3],[50,22]],minZoom:5,maxZoom:18,preferCanvas:true}).setView([u[0],u[1]],u[2]);
 L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,crossOrigin:"anonymous",referrerPolicy:"strict-origin-when-cross-origin"}).addTo(map);
 L.control.attribution({prefix:false,position:"bottomleft"}).addAttribution('© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>').addTo(map);
 forme=L.layerGroup().addTo(map);strato=L.layerGroup().addTo(map);let t=0;
 map.on("moveend",()=>{const c=map.getCenter(),z=map.getZoom();LS.set("strade_vista",[+c.lat.toFixed(4),+c.lng.toFixed(4),z]);disegna();clearTimeout(t);if(z>=11)t=setTimeout(()=>{const b=map.getBounds(),k=new Set();for(let y=Math.floor(b.getSouth()*4);y<=Math.floor(b.getNorth()*4);y++)for(let x=Math.floor(b.getWest()*4);x<=Math.floor(b.getEast()*4);x++)k.add(y+"_"+x);if(k.size<=6)chiediCelle([...k])},700)});
 map.on("dragstart",()=>{if(viaggio)viaggio.segui=false});disegna();if(pos)puntino()}
const puntino=()=>{if(!map||!pos)return;const h=`<div class="st-io"${pos.dir!=null?` style="--d:${Math.round(pos.dir)}deg"`:""}><i></i></div>`;if(!io)io=L.marker([pos.la,pos.lo],{icon:L.divIcon({className:"",html:h,iconSize:[30,30],iconAnchor:[15,15]}),interactive:false,zIndexOffset:900}).addTo(map);else{io.setLatLng([pos.la,pos.lo]);io.setIcon(L.divIcon({className:"",html:h,iconSize:[30,30],iconAnchor:[15,15]}))}};
/* ---------- posizione ---------- */
const mess=e=>e.code===1?"Il telefono non mi dà la posizione. Apri Impostazioni, Privacy, Localizzazione e permetti a Safari o a Stelvio di usarla.":"Non trovo la posizione: riprova all’aperto.";
const dove=()=>new Promise((ok,no)=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>{pos={la:p.coords.latitude,lo:p.coords.longitude,v:p.coords.speed,dir:null,ts:Date.now()};errGps="";LS.set("strade_gps",1);ok(pos)},e=>{errGps=mess(e);if(e.code===1)LS.del("strade_gps");no(new Error(errGps))},{enableHighAccuracy:true,timeout:15000,maximumAge:15000}):no(new Error("Questo telefono non dà la posizione")));
async function trovami(muto){try{await dove();puntino();if(map)map.setView([pos.la,pos.lo],Math.max(13,map.getZoom()));chiediCelle([chiave(pos.la,pos.lo)]);vicini();cielo()}catch(e){vicini();if(!muto)toast(e.message,5200)}}
async function cielo(){if(!pos||!navigator.onLine)return;try{meteo=(await api(`/api/strade/meteo?la=${pos.la.toFixed(1)}&lo=${pos.lo.toFixed(1)}`)).rischi;vicini()}catch{}}
/* ---------- pagina ---------- */
const METEO={neve:"❄️",ghiaccio:"🧊",nebbia:"🌫️",pioggia:"🌧️",vento:"💨"};
const riga=(ic,a,b,c,az="")=>`<div class="row${az?" tap":""}"${az}><div class="ico">${ic}</div><div class="rt"><div class="t1">${a}</div>${b?`<div class="t2">${b}</div>`:""}</div>${c||""}</div>`;
function vicini(){const q=el&&el.querySelector(".st-q");if(!q)return;
 if(!pos){q.innerHTML=`<div class="t1">Che cosa c’è vicino a te</div><p class="t2">${errGps||"Tocca «Dove sono»: ti dico gli autovelox, le ZTL e i pericoli più vicini."}</p><button class="btn block" data-st="dove">Dove sono</button>`;return}
 const l=intorno(pos.la,pos.lo,15000).slice(0,8),z=zoneVicine(pos.la,pos.lo,2500).slice(0,2);
 q.innerHTML=`<div class="t1">Vicino a te</div>${(meteo||[]).map(m=>riga(METEO[m.tipo]||"🌦️",esc(m.testo),`Oggi sulla strada, tra le ${m.da} e le ${m.a}`,'<span class="bdgs yel">meteo</span>')).join("")}${z.map(x=>riga("⛔",esc(x.z.nome),x.z.orari?"Orari: "+esc(x.z.orari):"Controlla gli orari sui cartelli",`<span class="bdgs ${x.m?"yel":"red"}">${x.m?lontano(x.m):"sei dentro"}</span>`,` data-st="vai" data-p="${x.z.box[0]},${x.z.box[1]}"`)).join("")}${l.map(x=>riga((T[x.p[2]]||T.p)[0],esc((T[x.p[2]]||T.p)[1]),esc([x.p[3]?"Limite "+x.p[3]:"",x.p[4]].filter(Boolean).join(" · ")),`<span class="bdgs cy">${lontano(x.m)}</span>`,` data-st="vai" data-p="${x.p[0]},${x.p[1]}"`)).join("")||(z.length?"":`<p class="t2">Niente da segnalare entro 15 chilometri.</p>`)}`}
function quanti(){if(!el)return;const n={};if(D)for(const p of D.punti)n[p[2]]=(n[p[2]]||0)+1;const zt=D?D.zone.length:0;
 el.querySelector(".chips").innerHTML=F.map(f=>{const c=f[3].reduce((s,t)=>s+(n[t]||0),0)+(f[0]==="z"?zt:0);return`<button class="chip${filtri.has(f[0])?" on":""}" data-st="filtro" data-f="${f[0]}" aria-pressed="${filtri.has(f[0])}">${f[1]} ${f[2]}${c?` <small>${c.toLocaleString("it-IT")}</small>`:""}</button>`}).join("");
 const s=el.querySelector(".st-n");s.textContent=D&&D.ts?`Dati aggiornati ${new Date(D.ts).toLocaleDateString("it-IT",{day:"numeric",month:"long"})}. `:D?"Sto scaricando i dati per la prima volta: torna tra qualche minuto. ":""}
function esito(){const q=el.querySelector(".st-r");if(!giro){q.innerHTML="";return}if(giro.attesa){q.innerHTML=spinner;return}if(giro.errore){q.innerHTML=`<p class="t2 st-e">${esc(giro.errore)}</p>`;return}
 const g=giro,l=g.trovati.filter(x=>vivo(x.t)),c={};l.forEach(x=>c[x.t]=(c[x.t]||0)+1);const h=Math.floor(g.minuti/60),NM={a:["autovelox","autovelox"],t:["punto tutor","punti tutor"],s:["semaforo con telecamera","semafori con telecamera"],z:["varco ZTL","varchi ZTL"],l:["cantiere","cantieri"],x:["strada chiusa","strade chiuse"],p:["pericolo","pericoli"],g:["guado","guadi"],r:["passaggio a livello","passaggi a livello"],c:["altro controllo","altri controlli"],i:["incidente","incidenti"]};
 q.innerHTML=`<div class="st-s"><b>${g.km.toLocaleString("it-IT")} km</b><b>${h?h+" h ":""}${g.minuti%60} min</b></div><p class="t2">${esc(g.da.nome.split(",")[0])} → ${esc(g.a.nome.split(",").slice(0,2).join(","))}. ${Object.keys(c).length?Object.entries(c).map(([t,n])=>`${n} ${(NM[t]||NM.p)[n===1?0:1]}`).join(", "):"Nessun controllo segnalato"} lungo la strada.</p>
 ${g.ztl.map(z=>riga("⛔",esc(z.nome),(z.arrivo?"L’arrivo è qui dentro. ":"Ci passi. ")+(z.orari?"Orari: "+esc(z.orari):"Controlla gli orari sui cartelli"),'<span class="bdgs red">ztl</span>')).join("")}${g.meteo.map(m=>riga(METEO[m.tipo]||"🌦️",esc(m.testo),`${m.dove==="arrivo"?"All’arrivo":m.dove==="partenza"?"Alla partenza":"A metà strada"}, tra le ${m.da} e le ${m.a}`,'<span class="bdgs yel">meteo</span>')).join("")}${l.slice(0,g.tutti?300:12).map(x=>riga((T[x.t]||T.p)[0],esc((T[x.t]||T.p)[1]),esc([x.v?"Limite "+x.v:"",x.n].filter(Boolean).join(" · ")),`<span class="bdgs cy">km ${x.km.toLocaleString("it-IT")}</span>`,` data-st="vai" data-p="${x.la},${x.lo}"`)).join("")}
 ${l.length>12&&!g.tutti?`<button class="btn block sec" data-st="tutti">Vedi tutti (${l.length})</button>`:""}${g.lavoriOk?"":'<p class="t2">I lavori e i pericoli non ho potuto controllarli: riprova tra qualche minuto.</p>'}
 <div class="btns"><button class="btn sm" data-st="via">Parti con gli avvisi</button><a class="btn sm sec" href="https://maps.apple.com/?daddr=${g.a.la},${g.a.lo}&dirflg=d" target="_blank" rel="noopener">Apri nel navigatore</a></div>`}
function pagina(){
 filtri=new Set(LS.get("strade_f",["a","t","s","z","l","p"]));el=document.createElement("div");el.className="strade";el.innerHTML=`<div class="chips"></div><div class="st-box"><div class="st-m"><div class="spin"></div></div><div class="st-tasti"><button data-st="dove" aria-label="Dove sono">📍</button><button data-st="piu" aria-label="Ingrandisci">+</button><button data-st="meno" aria-label="Riduci">−</button></div></div>
 <div class="card pad gold"><div class="t1">Modalità viaggio</div><p class="t2">Mentre guidi ti avviso a voce prima di autovelox, tutor, semafori, ZTL e pericoli. Tieni Stelvio aperto sullo schermo e il telefono nel supporto.</p><button class="btn block" data-st="via">Parti con gli avvisi</button></div>
 <div class="card pad st-q"></div>
 <form class="card pad st-f"><div class="t1">Controlla un viaggio</div><label class="f"><span>Da</span><input name="da" placeholder="Dove sono adesso" autocomplete="off" maxlength="100"></label><label class="f"><span>A</span><input name="a" placeholder="Es. Via Roma 10, Latina" required autocomplete="off" maxlength="100"></label><button class="btn block">Controlla la strada</button><div class="st-r"></div></form>
 <div class="card pad"><div class="t1">Segnala un problema</div><p class="t2">Lo vedono tutti quelli che usano questo Stelvio. Va nel punto in cui sei o, se non dai la posizione, al centro della mappa.</p><div class="st-sg">${SEGN.map(s=>`<button class="chip${s[0]===sceltaS?" on":""}" data-st="tipo" data-t="${s[0]}">${s[1]} ${s[2]}</button>`).join("")}</div><label class="f"><span>Nota, se serve</span><input class="st-no" maxlength="100" autocomplete="off" placeholder="Es. buca grande a destra"></label><button class="btn block sec" data-st="segnala">Segnala qui</button></div>
 <div class="card"><a class="row tap" href="https://www.poliziadistato.it/articolo/autovelox-e-tutor-dove-sono" target="_blank" rel="noopener"><div class="ico">👮</div><div class="rt"><div class="t1">Autovelox mobili della settimana</div><div class="t2">L’elenco ufficiale della Polizia Stradale, regione per regione</div></div>${IC.chev}</a><a class="row tap" href="https://velox.mit.gov.it/dispositivi" target="_blank" rel="noopener"><div class="ico">🏛️</div><div class="rt"><div class="t1">Autovelox registrati</div><div class="t2">L’elenco nazionale del Ministero dei Trasporti</div></div>${IC.chev}</a><a class="row tap" href="https://www.stradeanas.it/it/info-viabilit%C3%A0/vai" target="_blank" rel="noopener"><div class="ico">🚧</div><div class="rt"><div class="t1">Traffico e cantieri di oggi</div><div class="t2">Anas VAI, in tempo reale. Per telefono: 1518, gratis</div></div>${IC.chev}</a></div>
 <p class="note"><span class="st-n"></span>I punti fissi arrivano da OpenStreetMap, aggiornati ogni settimana: possono mancarne alcuni e gli orari delle ZTL vanno sempre controllati sui cartelli. Percorsi: OSRM. Meteo: Open-Meteo.</p>`;
 el.addEventListener("click",tocco);el.querySelector("form").addEventListener("submit",controlla)}
const rispetta=()=>{if(el&&map)setTimeout(()=>map.invalidateSize(),60)};
async function controlla(e){e.preventDefault();const f=e.target,da=f.elements.da.value.trim(),a=f.elements.a.value.trim();if(!a)return;document.activeElement&&document.activeElement.blur();giro={attesa:1};esito();
 try{if(!da&&!pos)await dove();const r=await api("/api/strade/percorso",{da:da||{la:pos.la,lo:pos.lo},a});giro=r;await mappa();if(map){if(rotta)rotta.remove();rotta=L.layerGroup([L.polyline(r.linea,{color:"#05020F",weight:11,opacity:.9}),L.polyline(r.linea,{color:"#2BE8FF",weight:6})]).addTo(map);map.fitBounds(L.latLngBounds(r.linea).pad(.12))}}
 catch(x){giro={errore:x.message}}esito()}
async function tocco(e){const b=e.target.closest("[data-st]");if(!b||b.disabled)return;const z=b.dataset.st;
 if(z==="filtro"){const f=b.dataset.f;filtri[filtri.has(f)?"delete":"add"](f);LS.set("strade_f",[...filtri]);const s=el.querySelector(".chips").scrollLeft;quanti();el.querySelector(".chips").scrollLeft=s;disegna();vicini();if(giro&&giro.trovati)esito()}
 else if(z==="dove"){b.disabled=true;await trovami();b.disabled=false}
 else if(z==="piu"||z==="meno")map&&map[z==="piu"?"zoomIn":"zoomOut"]();
 else if(z==="vai"){const[a,o]=b.dataset.p.split(",").map(Number);if(map){map.setView([a,o],16);el.querySelector(".st-box").scrollIntoView({behavior:"smooth",block:"center"})}}
 else if(z==="tutti"){giro.tutti=1;esito()}
 else if(z==="tipo"){sceltaS=b.dataset.t;el.querySelectorAll(".st-sg .chip").forEach(c=>c.classList.toggle("on",c===b))}
 else if(z==="segnala"){b.disabled=true;try{let q=null;try{q=await dove()}catch{const c=map&&map.getCenter();if(c)q={la:c.lat,lo:c.lng}}if(!q)throw new Error("Apri la mappa o dammi la posizione");const i=el.querySelector(".st-no");mie=(await api("/api/strade/segnala",{t:sceltaS,la:q.la,lo:q.lo,nota:i.value})).mie;i.value="";if(map)map.setView([q.la,q.lo],Math.max(15,map.getZoom()));disegna();vicini();toast("Segnalato. Grazie!")}catch(x){toast(x.message)}b.disabled=false}
 else if(z==="togli"){try{mie=(await api("/api/strade/togli",{id:+b.dataset.id})).mie;map.closePopup();disegna();vicini();toast("Tolta")}catch(x){toast(x.message)}}
 else if(z==="via")parti();else if(z==="ferma")ferma();else if(z==="segui"){viaggio.segui=true;segui()}else if(z==="muto"){viaggio.muto=!viaggio.muto;if(viaggio.muto&&typeof fermaVoce==="function")fermaVoce();cruscotto()}}
/* ---------- viaggio: avvisi mentre si guida ---------- */
let AU=null;const bip=(n=2,f=880)=>{try{AU=AU||new(window.AudioContext||window.webkitAudioContext)();AU.resume();for(let i=0;i<n;i++){const o=AU.createOscillator(),g=AU.createGain(),t=AU.currentTime+i*.2;o.type="triangle";o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.35,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+.16);o.connect(g).connect(AU.destination);o.start(t);o.stop(t+.18)}}catch{}};
const sveglio=async()=>{try{if(viaggio&&navigator.wakeLock&&!document.hidden)viaggio.luce=await navigator.wakeLock.request("screen")}catch{}};
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&viaggio)sveglio()});
async function parti(){if(viaggio)return;bip(1,660);
 try{await dove()}catch(e){return toast(e.message,5200)}
 viaggio={detti:new Map(),segui:true,muto:false,prossimo:null,ov:document.createElement("div")};const o=viaggio.ov;o.className="st-viaggio";o.innerHTML=`<div class="stv-m"></div><div class="stv-c"></div>`;o.addEventListener("click",tocco);document.body.append(o);
 await mappa();const box=el.querySelector(".st-box");viaggio.casa=el.querySelector(".chips");o.querySelector(".stv-m").append(box);if(map){map.invalidateSize();map.setView([pos.la,pos.lo],16)}
 sveglio();cruscotto();dico2("Avvisi attivi. Buon viaggio!");chiediCelle([chiave(pos.la,pos.lo)]);
 viaggio.w=navigator.geolocation.watchPosition(passo,e=>{viaggio&&(viaggio.gps=mess(e),cruscotto())},{enableHighAccuracy:true,maximumAge:1000,timeout:30000})}
function ferma(){if(!viaggio)return;const v=viaggio;viaggio=null;navigator.geolocation.clearWatch(v.w);try{v.luce&&v.luce.release()}catch{}v.casa.after(v.ov.querySelector(".st-box"));v.ov.remove();rispetta();vicini();toast("Avvisi spenti")}
const dico2=t=>{if(viaggio&&!viaggio.muto&&typeof parla==="function")parla(t)};
function passo(p){if(!viaggio)return;const c=p.coords,prima=pos,la=c.latitude,lo=c.longitude,ora=p.timestamp||Date.now();let v=c.speed,dir=c.heading;viaggio.gps="";
 if(prima&&prima.ts){const m=dist(prima.la,prima.lo,la,lo),s=(ora-prima.ts)/1000;if((v==null||v<0)&&s>.4)v=m/s<70?m/s:prima.v||0;if(dir==null||isNaN(dir))dir=m>8?verso(prima.la,prima.lo,la,lo):prima.dir;if(m<=3&&s<.4)return}
 pos={la,lo,v:v>0?v:0,dir:v>1.5||dir!=null?dir:prima&&prima.dir,ts:ora};chiediCelle([chiave(la,lo)]);
 const raggio=Math.min(1500,Math.max(300,pos.v*26)),davanti=x=>{if(pos.dir==null||x.m<45)return true;const d=Math.abs((verso(la,lo,x.p[0],x.p[1])-pos.dir+540)%360-180);return d<=(x.m<200?70:38)};
 const l=intorno(la,lo,2500).filter(davanti);viaggio.prossimi=l.slice(0,3);
 for(const x of l){if(x.m>raggio)break;const k=x.p[5],q=viaggio.detti.get(k);if(q&&ora-q<6e5)continue;viaggio.detti.set(k,ora);const km=Math.round(pos.v*3.6),forte=x.p[3]&&km>x.p[3]+2;bip(forte?4:2,forte?1180:880);
  const NV={a:"Autovelox",t:"Tutor",s:"Semaforo con telecamera",z:"Varco ZTL",l:"Lavori",x:"Strada chiusa",i:"Incidente",p:"Attenzione, "+(x.p[4]||"pericolo").toLowerCase(),g:"Guado",r:"Passaggio a livello",c:"Controllo"};
  dico2(`${NV[x.p[2]]||"Attenzione"} tra ${dico(x.m)}.${x.p[3]?` Limite ${x.p[3]}.`:""}${forte?" Rallenta.":""}`);break}
 for(const x of zoneVicine(la,lo,Math.max(200,raggio*.5))){const k=x.z.id,q=viaggio.detti.get(k);if(q&&ora-q<18e5)continue;viaggio.detti.set(k,ora);bip(3,740);dico2(x.m?`Zona a traffico limitato vicina, tra ${dico(x.m)}. Controlla gli orari.`:"Sei in una zona a traffico limitato. Controlla gli orari.");viaggio.zona={n:x.z.nome,ts:ora};break}
 puntino();segui();cruscotto()}
const segui=()=>{if(viaggio&&viaggio.segui&&map&&pos)map.setView([pos.la,pos.lo],Math.max(15,Math.min(17,map.getZoom())),{animate:true,duration:.5})};
function cruscotto(){if(!viaggio)return;const c=viaggio.ov.querySelector(".stv-c"),km=pos&&pos.v!=null?Math.round(pos.v*3.6):0,x=(viaggio.prossimi||[])[0],lim=x&&x.m<900?x.p[3]:0,su=lim&&km>lim+2;
 c.innerHTML=`<div class="stv-r"><div class="stv-v${su?" su":""}"><b>${km}</b><span>km/h</span></div><div class="stv-p${x&&x.p[3]?" con-l":""}">${x?`<div class="stv-t">${(T[x.p[2]]||T.p)[0]} ${esc((T[x.p[2]]||T.p)[1])}</div><div class="stv-d">${lontano(x.m)}</div>${x.p[3]?`<span class="stk-l grande">${x.p[3]}</span>`:""}${x.p[4]?`<div class="t2">${esc(x.p[4])}</div>`:""}`:`<div class="stv-t">✅ Via libera</div><div class="t2">Niente davanti a te per due chilometri e mezzo</div>`}</div></div>
 ${viaggio.gps?`<p class="t2 st-e">${esc(viaggio.gps)}</p>`:""}${viaggio.zona&&Date.now()-viaggio.zona.ts<9e4?`<div class="stv-z">⛔ ${esc(viaggio.zona.n)}: controlla gli orari</div>`:""}
 <div class="btns"><button class="btn sm sec" data-st="muto">${viaggio.muto?"🔇 Muto":"🔊 Voce"}</button>${viaggio.segui?"":'<button class="btn sm sec" data-st="segui">Centra</button>'}<button class="btn sm danger" data-st="ferma">Termina</button></div>`}
return{
 vista:()=>`${back()}<div class="head"><h1 class="h1">Mappa strade</h1></div><div id="strade"></div>`,
 monta(){const q=document.querySelector("#strade");if(!q)return;const nuova=!el;if(nuova)pagina();if(el.parentNode!==q&&!viaggio)q.append(el);if(nuova){quanti();vicini();esito()}mappa().then(()=>{rispetta();if(nuova&&LS.get("strade_gps"))trovami(true)});dati();if(nuova||Date.now()-(Strade.v||0)>6e4){Strade.v=Date.now();if(navigator.onLine)api("/api/strade/vivo").then(j=>{mie=j.mie;disegna()}).catch(()=>{})}},
 esci(){ferma();if(map){map.remove();map=null}io=rotta=strato=forme=null;el=null;D=null;pos=null;giro=null;mie=[];celle.clear()},
 /** chi ha segnalato qualcosa sulla mappa: serve all’elenco delle persone bloccate */
 persone:()=>mie.filter(s=>s.chi).map(s=>({id:s.chi,nome:s.da})),
 ricarica(){if(!el)return;map?.closePopup();disegna();vicini()},
 leaflet,inViaggio:()=>!!viaggio,_:{dist,verso,lontano,dico}};
})();
