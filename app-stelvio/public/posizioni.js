/* Posizioni: dove ho lasciato l'auto e le altre cose. Un tocco salva il punto, anche senza rete; poi si torna lì con le mappe del telefono.
   Le voci sono un attrezzo personale (cassetta.js), quindi si ritrovano su ogni dispositivo. Dov'è di Apple si apre da qui: le altre app non lo possono leggere. */
const Posizioni=(()=>{
const TIPI={auto:["🚗","Auto"],moto:["🏍️","Moto"],bici:["🚲","Bici"],borsa:["🧳","Borsa o valigia"],chiavi:["🔑","Chiavi"],posto:["📌","Un posto"],altro:["📍","Altro"]};
const SETTE=7*864e5,LINK=/^https:\/\/(?:[a-z0-9-]+\.)*(?:icloud\.com|apple\.com)\/\S*$/i,R5=x=>Math.round(x*1e5)/1e5;
let el=null,map=null,mio=null,segni=[],cerco=false,occupato=0,aperta=false;
const piega=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\s+/g," ").trim();
/** le voci, la più recente per prima; con lo stesso nome vale l'ultima */
const tutte=()=>{const v=new Set();return(window.StelvioAttrezzi?.di("posizioni")||[]).filter(r=>r.nome).sort((a,b)=>(b.quando||0)-(a.quando||0)).filter(r=>{const k=(r.link?"l:":"p:")+piega(r.nome);if(v.has(k))return false;v.add(k);return true})};
const principale=()=>tutte().find(r=>!r.link&&r.tipo==="auto"&&r.la!=null)||null;
const pulisci=({id,...d})=>Object.fromEntries(Object.entries(d).filter(([,x])=>x!=null&&x!==""));
const metti=(id,dati)=>window.StelvioAttrezzi.metti({id:id||"pos-"+crypto.randomUUID().slice(0,18),tool:"posizioni",dati:pulisci(dati)});
/* ---------- dove sono ---------- */
const guasto=e=>e.code===1?"Il telefono non mi dà la posizione. Apri Impostazioni, Privacy e sicurezza, Localizzazione e permetti a Stelvio (o a Safari) di usarla.":"Non trovo la posizione: riprova all’aperto.";
const gps=(svelta)=>new Promise((ok,no)=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>{mio={la:R5(p.coords.latitude),lo:R5(p.coords.longitude),acc:Math.round(p.coords.accuracy||0),ts:Date.now()};LS.set("strade_gps",1);ok(mio)},e=>{if(e.code===1)LS.del("strade_gps");no(new Error(guasto(e)))},{enableHighAccuracy:!svelta,timeout:20000,maximumAge:svelta?12e4:0}):no(new Error("Questo telefono non dà la posizione")));
/** il nome della via, quando c'è rete: OpenStreetMap riceve solo il punto */
async function nomeVia(r){if(!navigator.onLine||r.la==null)return;try{const v=(await api(`/api/strade/indirizzo?la=${r.la}&lo=${r.lo}`)).via;const ora=tutte().find(x=>x.id===r.id);if(v&&ora&&ora.la===r.la&&ora.lo===r.lo&&ora.via!==v)await metti(ora.id,{...ora,via:v})}catch{}}
async function segna(nome,tipo,nota){
 if(cerco)return null;cerco=true;disegna();
 try{const q=await gps(),v=tutte().find(r=>!r.link&&piega(r.nome)===piega(nome)),id=(v&&v.id)||"pos-"+crypto.randomUUID().slice(0,18),d={nome:v?v.nome:nome,tipo:v?v.tipo:tipo,la:q.la,lo:q.lo,acc:q.acc,quando:Date.now(),nota:nota||""};
  await metti(id,d);cerco=false;disegna();blip("ok");toast(`${d.nome}: posizione salvata${q.acc>60?`. È precisa a circa ${q.acc} metri: se puoi, rifallo all’aperto`:""}`,q.acc>60?5200:2800);nomeVia({id,...d}).then(disegna);return{id,...d}}
 catch(e){cerco=false;disegna();toast(e.message,5600);return null}}
/* ---------- parole e collegamenti ---------- */
const lontano=r=>mio&&r.la!=null?Strade._.dist(mio.la,mio.lo,r.la,r.lo):null,dist=m=>m<30?"sei arrivato":"a "+Strade._.lontano(m)+" da te";
const ora=t=>{const d=dayOf(t),n=dayNum(d)-dayNum(today());return(n===0?"oggi":n===-1?"ieri":new Date(t).toLocaleDateString("it-IT",{day:"numeric",month:"long"}))+" alle "+hmOf(t)};
const strada=r=>`https://maps.apple.com/?daddr=${r.la},${r.lo}&dirflg=${["auto","moto","bici"].includes(r.tipo)||(lontano(r)??0)<3000?"w":"d"}`;
const pubblico=(r,n)=>`https://maps.apple.com/?ll=${r.la},${r.lo}&q=${encodeURIComponent(n)}`;
const ic=r=>r.link?"📡":(TIPI[r.tipo]||TIPI.altro)[0];
const scaduto=r=>r.link&&Date.now()-(r.quando||0)>SETTE;
const sotto=r=>r.link?scaduto(r)?"Link di Dov’è scaduto: rifallo da Dov’è":`Link di Dov’è, vale fino a ${new Date((r.quando||0)+SETTE).toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long"})}`:[r.via||"Punto salvato",ora(r.quando||0)].join(", ");
async function invia(testo,url){try{if(navigator.share)await navigator.share({text:testo,url});else copia(testo+" "+url)}catch(e){if(e.name!=="AbortError")copia(testo+" "+url)}}
/* ---------- mappa ---------- */
const spillo=r=>L.divIcon({className:"",html:`<div class="po-s">${ic(r)}</div>`,iconSize:[46,56],iconAnchor:[23,54]});
async function mappa(){
 const box=el&&el.querySelector(".po-m"),l=tutte().filter(r=>r.la!=null&&!r.link);if(!box)return map=null;if(!navigator.onLine&&!window.L){box.innerHTML='<p class="st-v">La mappa torna con internet. Il punto è salvato.</p>';return}
 try{await Strade.leaflet()}catch(e){box.innerHTML=`<p class="st-v">${esc(e.message)}</p>`;return}
 if(!el.contains(box))return;if(!map||map.getContainer()!==box){box.innerHTML="";map=L.map(box,{zoomControl:false,attributionControl:false,scrollWheelZoom:false,maxZoom:19});L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,crossOrigin:"anonymous",referrerPolicy:"strict-origin-when-cross-origin"}).addTo(map);L.control.attribution({prefix:false,position:"bottomleft"}).addAttribution('© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>').addTo(map);segni=[]}
 segni.forEach(s=>s.remove());segni=l.map(r=>L.marker([r.la,r.lo],{icon:spillo(r),title:r.nome}).on("click",()=>foglio(r.id)).addTo(map));
 const p=principale()||l[0],vicino=p&&mio&&lontano(p)<4e4;if(mio)segni.push(L.marker([mio.la,mio.lo],{icon:L.divIcon({className:"",html:'<div class="st-io"><i></i></div>',iconSize:[30,30],iconAnchor:[15,15]}),interactive:false}).addTo(map));
 if(p){if(vicino&&lontano(p)>40)map.fitBounds(L.latLngBounds([[p.la,p.lo],[mio.la,mio.lo]]).pad(.35),{maxZoom:17,animate:false});else map.setView([p.la,p.lo],17,{animate:false})}setTimeout(()=>map&&map.invalidateSize(),80)}
/* ---------- fogli ---------- */
const chiudiE=()=>{closeSheet();disegna()};
function foglio(id){const r=tutte().find(x=>x.id===id);if(!r)return;const m=lontano(r);
 openSheet(shHead(`${ic(r)} ${esc(r.nome)}`)+`<p class="t2" style="margin:0 0 14px">${esc(sotto(r))}${m!=null?`<br>${maiusc(dist(m))}`:""}${r.nota?`<br>${esc(r.nota)}`:""}</p>
 ${r.link?`<a class="btn block${scaduto(r)?" sec":""}" href="${esc(r.link)}" target="_blank" rel="noopener">Vedi dov’è adesso</a><button class="btn block sec" data-po="link" data-id="${esc(id)}">Cambia il link</button>`:`<a class="btn block" href="${esc(strada(r))}" target="_blank" rel="noopener">Portami lì</a><button class="btn block sec" data-po="rifai" data-id="${esc(id)}">È qui adesso: aggiorna</button><button class="btn block sec" data-po="invia" data-id="${esc(id)}">Invia la posizione</button>`}
 <label class="f"><span>Nota</span><input id="po-nota" value="${esc(r.nota||"")}" maxlength="120" autocomplete="off" placeholder="${r.tipo==="auto"?"Es. piano meno due, posto 214":"Es. nello zaino blu"}"></label>
 <div class="btns"><button class="btn sm" data-po="nota" data-id="${esc(id)}">Salva la nota</button><button class="btn sm danger" data-po="togli" data-id="${esc(id)}">Togli</button></div>`)}
function nuova(){
 openSheet(shHead("Salva dove sei")+`<form data-po-nuova><label class="f"><span>Che cosa lasci qui?</span><input name="nome" required maxlength="40" autocomplete="off" placeholder="Es. Motorino, ombrellone, valigia"></label>
 <div class="f"><span>Tipo</span><div class="po-t">${Object.entries(TIPI).map(([k,[i,n]],j)=>`<label><input type="radio" name="tipo" value="${k}"${j===0?" checked":""}><span>${i} ${n}</span></label>`).join("")}</div></div>
 <label class="f"><span>Nota, se serve</span><input name="nota" maxlength="120" autocomplete="off" placeholder="Es. vicino all’ingresso B"></label><button class="btn block">Salva questo punto</button></form>`)}
function link(id){const r=id?tutte().find(x=>x.id===id):null;
 openSheet(shHead(r?"Cambia il link":"Link di Dov’è")+`<ol class="t2 po-ol"><li>Apri <b>Dov’è</b> e tocca <b>Oggetti</b>.</li><li>Scegli l’AirTag o l’oggetto e tocca <b>Condividi la posizione dell’oggetto</b>.</li><li>Copia il link e incollalo qui.</li></ol>
 <form data-po-link data-id="${esc(id||"")}"><label class="f"><span>Che cos’è</span><input name="nome" required maxlength="40" value="${esc(r?r.nome:"")}" autocomplete="off" placeholder="Es. AirTag dell’auto"></label><label class="f"><span>Link</span><input name="link" type="url" required inputmode="url" autocomplete="off" placeholder="https://"></label><button class="btn block">Salva</button></form>
 <p class="note" style="margin-inline:0">Apple fa scadere il link dopo sette giorni, o appena ritrovi l’oggetto.</p>`)}
/* ---------- pagina ---------- */
const riga=r=>`<div class="row tap" data-po="apri" data-id="${esc(r.id)}" role="button" tabindex="0"><div class="ico">${ic(r)}</div><div class="rt"><div class="t1">${esc(r.nome)}</div><div class="t2">${esc(sotto(r))}${r.nota?"<br>"+esc(r.nota):""}</div></div>${scaduto(r)?'<span class="bdgs red">scaduto</span>':""}${IC.chev}</div>`;
function disegna(){
 if(!el)return;const l=tutte(),p=principale(),altre=l.filter(r=>!p||r.id!==p.id),m=p?lontano(p):null,U=S.imp&&S.imp.siriUrl,qui=`<button class="btn block${p?" sec":" po-q"}" data-po="auto"${cerco?" disabled":""}>${cerco?"Cerco il punto…":p?"Ho parcheggiato di nuovo":"Ho parcheggiato qui"}</button>`;
 const nuovo=`${p?`<div class="card po-c"><div class="po-m"></div><div class="po-b"><div class="t1">${esc(p.nome)}</div><p>${esc(p.via||"Punto salvato")}</p><span class="t2">${maiusc(ora(p.quando||0))}${m!=null?", "+dist(m):""}${p.nota?"<br>"+esc(p.nota):""}</span>
 <div class="btns"><a class="btn sm" href="${esc(strada(p))}" target="_blank" rel="noopener">Portami lì</a><button class="btn sm sec" data-po="apri" data-id="${esc(p.id)}">Nota e altro</button></div></div></div>${"<div class=\"po-solo\">"+qui+"</div>"}`
 :`<div class="card pad gold"><div class="t1">Dove hai lasciato l’auto?</div><p class="t2">Quando parcheggi tocca il pulsante: tengo il punto esatto e ti ci riporto a piedi. Funziona anche senza rete.</p>${qui}</div>`}
 ${altre.length?sec("Le altre posizioni")+`<div class="card">${altre.map(riga).join("")}</div>`:""}
 <div class="card pad"><div class="t1">Salva un altro punto</div><p class="t2">La bici, il posto in spiaggia, l’armadietto: qualunque cosa tu voglia ritrovare.</p><div class="btns"><button class="btn sm" data-po="nuova">Salva dove sei</button><button class="btn sm sec" data-po="mia">Invia dove sei</button></div></div>
 <div class="card pad"><div class="t1">Dov’è di Apple</div><p class="t2">Mostra iPhone, AirTag e persone in tempo reale. Apple non lo lascia leggere alle altre app: da qui lo apri, e tieni i link degli oggetti che scegli di condividere, per esempio l’AirTag dell’auto.</p><div class="btns"><a class="btn sm" href="${isIOS?"findmy://":"https://www.icloud.com/find"}"${isIOS?"":' target="_blank" rel="noopener"'}>Apri Dov’è</a><button class="btn sm sec" data-po="link">Aggiungi un link</button></div>${isIOS?'<p class="t2" style="margin:14px 0 0">Oppure dal sito <a href="https://www.icloud.com/find" target="_blank" rel="noopener">icloud.com/find</a></p>':""}</div>
 <details class="card pad po-k"${aperta?" open":""}><summary><span class="t1">Fallo fare all’iPhone</span><span class="t2">Il punto si salva da solo quando scendi dall’auto</span></summary>
 ${U?`<ol class="t2 po-ol"><li>Copia il link per questo comando. È privato: tienilo per te.<div class="code"><input type="password" readonly aria-label="Link privato per il parcheggio" value="${esc(U)}&t=parcheggio&la="><button class="btn sm" data-act="copia" data-v="${esc(U)}&t=parcheggio&la=">Copia</button></div></li>
 <li>Apri <b>Comandi Rapidi</b>, poi <b>Automazione</b> e <b>+</b>. Scegli <b>CarPlay</b>, oppure <b>Bluetooth</b> con la tua auto, e il momento in cui si scollega. Scegli che parta subito, senza chiedere conferma.</li>
 <li>Crea un comando vuoto e aggiungi l’azione che prende la <b>posizione attuale</b>.</li>
 <li>Aggiungi <b>Ottieni contenuti dell’URL</b> e incolla il link. In fondo inserisci la variabile della posizione, toccala e scegli <b>Latitudine</b>. Poi scrivi <b>&amp;lo=</b> e inseriscila di nuovo scegliendo <b>Longitudine</b>.</li>
 <li>Provalo una volta: qui sopra deve comparire l’auto.</li></ol>${isIOS?'<a class="btn block" href="shortcuts://">Apri Comandi Rapidi</a>':""}`:navigator.onLine?spinner:'<p class="t2">Per vedere il link serve internet.</p>'}</details>
 <p class="note">Le posizioni le vedi solo tu. Il punto resta quello che hai salvato: se l’auto si sposta, Stelvio non lo sa. Per seguirla mentre si muove serve un AirTag o l’app della tua auto.</p>`;
 if(el._h===nuovo){mappa();return}const vecchia=el.querySelector(".po-m");el._h=nuovo;el.innerHTML=nuovo;const box=el.querySelector(".po-m");if(box&&vecchia&&map&&map.getContainer()===vecchia)box.replaceWith(vecchia);else map=null;mappa()}
const maiusc=s=>s.charAt(0).toUpperCase()+s.slice(1);
const FA={
 auto:()=>{const p=principale();segna(p?p.nome:"Auto","auto")},apri:b=>foglio(b.dataset.id),nuova,link:b=>link(b.dataset.id),
 rifai:async b=>{const r=tutte().find(x=>x.id===b.dataset.id);closeSheet();if(r)segna(r.nome,r.tipo,"")},
 invia:b=>{const r=tutte().find(x=>x.id===b.dataset.id);if(r)invia(`${r.nome}${r.via?": "+r.via:""}`,pubblico(r,r.nome))},
 mia:async b=>{b.disabled=true;try{const q=await gps();disegna();await invia("Sono qui",pubblico(q,"Sono qui"))}catch(e){toast(e.message,5200)}b.disabled=false},
 nota:async b=>{const r=tutte().find(x=>x.id===b.dataset.id),v=$("#po-nota")?.value.trim()||"";if(r){await metti(r.id,{...r,nota:v});toast("Nota salvata")}chiudiE()},
 togli:async b=>{const r=tutte().find(x=>x.id===b.dataset.id);if(!r||!confirm(`Tolgo «${r.nome}» dalle posizioni?`))return;for(const x of window.StelvioAttrezzi.di("posizioni").filter(x=>x.id===r.id||!!x.link===!!r.link&&piega(x.nome)===piega(r.nome)))await window.StelvioAttrezzi.metti({id:x.id,tool:"posizioni",dati:{},del:true});toast("Tolta");chiudiE()}};
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-po]");if(!b||b.disabled)return;FA[b.dataset.po]?.(b)});
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches?.('[data-po][role="button"]')){e.preventDefault();e.target.click()}});
document.addEventListener("toggle",e=>{if(e.target.classList?.contains("po-k"))aperta=e.target.open},true);
document.addEventListener("submit",async e=>{const f=e.target;
 if(f.matches("[data-po-nuova]")){e.preventDefault();const nome=f.nome.value.trim(),tipo=f.tipo.value,nota=f.nota.value.trim();if(!nome)return;closeSheet();segna(nome,tipo,nota)}
 else if(f.matches("[data-po-link]")){e.preventDefault();const u=f.link.value.trim(),nome=f.nome.value.trim();if(!LINK.test(u))return toast("Questo non sembra un link di Dov’è: deve cominciare con https e contenere icloud.com o apple.com",5200);await metti(f.dataset.id,{nome,tipo:"altro",link:u,quando:Date.now()});toast("Link salvato");chiudiE()}});
return{
 vista:()=>`${back()}<div class="head"><h1 class="h1">Posizioni</h1></div><div id="posizioni"></div>`,
 monta(){const q=$("#posizioni");if(!q)return;if(!el){el=document.createElement("div");el.className="posizioni"}if(q.firstChild!==el){q.append(el);el._h="";
  if(LS.get("strade_gps",0)&&(!mio||Date.now()-mio.ts>12e4))gps(true).then(disegna,()=>{});for(const r of tutte())if(!r.link&&!r.via)nomeVia(r);
  if(!(S.imp&&S.imp.siriUrl)&&navigator.onLine)caricaImp()}disegna()},
 esci(){if(map){map.remove();map=null}el=null;mio=null;segni=[]},
 aggiorna(){if(S.route==="posizioni"&&el)disegna()},segna,
 /** «ho parcheggiato qui» scritto in chat: lo fa il telefono, che sa dove si trova */
 chiedi(t){const p=piega(t).replace(/[’`]/g,"'").replace(/^(?:ehi |ciao |ok )?stelvio[,:!]?\s*/,"").replace(/[?!.]+$/,"");
  if(!/^(?:ho (?:appena )?(?:parcheggiato|posteggiato)(?: (?:qui|adesso|ora|l'auto|la macchina|la moto|il motorino|la bici)){0,2}|(?:salva|segna|ricorda|memorizza)(?:ti|mi)? (?:il |questo )?(?:parcheggio|posto auto|posto macchina)|(?:salva|segna|memorizza)(?:ti|mi)? dove (?:ho (?:parcheggiato|lasciato (?:l'auto|la macchina|la moto|la bici))|sono))$/.test(p))return false;
  const[n,k]=/\bmoto\b/.test(p)?["Moto","moto"]:/motorino/.test(p)?["Scooter","moto"]:/\bbici\b/.test(p)?["Bici","bici"]:["Auto","auto"];segna(n,k);return true},
 /** la riga in Oggi */
 oggi(){const p=principale(),l=tutte();return`<div class="row tap" data-act="go" data-to="posizioni" role="button" tabindex="0"><div class="ico i-med">📍</div><div class="rt"><div class="t1">Posizioni</div><div class="t2">${esc(p?`${p.nome}: ${p.via||"punto salvato"}, ${ora(p.quando||0)}`:l.length?`${l[0].nome}: ${sotto(l[0])}`:"Segna dove lasci l’auto e apri Dov’è")}</div></div>${IC.chev}</div>`}};
})();
