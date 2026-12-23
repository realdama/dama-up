/* Stelvio — sigla, musica, suoni dei tasti e voce. Usa le funzioni della pagina (S, LS, api, toast…) quando servono. */
"use strict";
const DEF_SUONI={sigla:true,tasti:true,voce:"vocali",musica:true,timbro:"stelvio"}; // accesi da soli, finché non li spegni tu
const audioKey=()=> "suoni54_"+(S.utente||"io");
const pendingSuoni=()=>LS.get(audioKey()+"_invio",null);
const pref=()=>Object.assign({},DEF_SUONI,LS.get(audioKey(),{}),S.stato?.impostazioni?.suoni||{},pendingSuoni()||{});
function salvaPref(){const s=S.stato?.impostazioni?.suoni;if(s&&!pendingSuoni())LS.set(audioKey(),s);accordaMusica()}
// la musica spenta o accesa su un altro telefono vale anche qui
let musicaVoluta=null;
function accordaMusica(){const si=!!pref().musica;if(si===musicaVoluta)return;musicaVoluta=si;if(sbloccato&&TOKEN&&!S.rec&&si!==MUS.on)si?musicaOn():musicaOff();segnaSuoni()}
/** il pulsante in alto e gli interruttori delle Impostazioni dicono sempre la stessa cosa */
function segnaSuoni(){const p=pref();document.querySelectorAll("input[type=checkbox][data-suono]").forEach(i=>{i.checked=!!p[i.name]});window.Insieme?.disegna?.()}
let syncSuoni=false;
async function inviaSuoni(){
 if(syncSuoni||!navigator.onLine||!TOKEN)return;
 syncSuoni=true;const key=audioKey(),session=TOKEN;
 try{
  while(session===TOKEN&&key===audioKey()&&pendingSuoni()){
   const ultimo=pendingSuoni();
   const j=await api("/api/impostazioni",{suoni:ultimo});
   if(session!==TOKEN||key!==audioKey())break;
   if(JSON.stringify(ultimo)===JSON.stringify(pendingSuoni())){
    LS.del(key+"_invio");if(j.stato?.impostazioni&&S.stato)S.stato.impostazioni=j.stato.impostazioni;salvaPref();break
   }
  }
 }catch(e){if(!e.rete&&e.status!==401)toast(e.message)}finally{syncSuoni=false}
}
function salvaSuoni(p){
 const nuovo=Object.assign(pref(),p);LS.set(audioKey(),nuovo);LS.set(audioKey()+"_invio",nuovo);
 if(S.stato?.impostazioni)S.stato.impostazioni.suoni=nuovo;
 if("musica"in p){musicaVoluta=!!p.musica;if(p.musica&&!MUS.on)musicaOn();else if(!p.musica&&MUS.on)musicaOff()}
 segnaSuoni();
 return inviaSuoni()
}
/* ---------- audio di base ---------- */
let AC=null;
function ac(){try{if(!AC){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;AC=new C({latencyHint:"interactive"})}if(AC.state!=="running"&&AC.state!=="closed")AC.resume().catch(()=>{});return AC}catch(e){return null}}
const decodifica=(c,b)=>new Promise((res,rej)=>{try{const p=c.decodeAudioData(b,res,rej);if(p&&p.then)p.then(res,rej)}catch(e){rej(e)}});
// da sola la musica rispetta il tasto del silenzioso e quello che stai già ascoltando; la voce, e la musica che chiedi tu, si sentono sempre
let voluta=false;
const sessione=t=>{try{if(navigator.audioSession&&navigator.audioSession.type!==t)navigator.audioSession.type=t}catch{}};
function preparaAudio(daSola){
 sessione(daSola&&!voluta?"ambient":"playback");
 const c=ac();if(!c)return;
 try{const a=c.createBufferSource();a.buffer=c.createBuffer(1,1,c.sampleRate);a.connect(c.destination);a.start()}catch{}
}
let sbloccato=false;
// iPhone: l'audio parte solo dopo un tocco; al primo tocco si sblocca tutto
function sblocca(e){if(AC&&AC.state!=="running")AC.resume().catch(()=>{});if(sbloccato)return;sbloccato=true;preparaAudio(true);caricaSuoni();
 const q=s=>e&&e.target&&e.target.closest&&e.target.closest(s);
 if(TOKEN&&!q('[data-act="musica"],[data-insieme="audio"]')){if(pref().musica&&!MUS.on)musicaOn();else if(!q('[data-act="rec"],[data-act="parla"],[data-act="test-audio"],[data-act="timbro"],[data-act="voce-prova"]'))suonaSigla()}}
for(const t of["pointerdown","touchend","click","keydown"])document.addEventListener(t,sblocca,{capture:true,passive:true});

/* ---------- file audio: sigla, sottofondo e suoni dei tasti ---------- */
const FA={},VA=()=>"?v="+APP_VERSION;
function audio(nome){const c=ac();if(!c)return Promise.reject(new Error("audio"));return FA[nome]=FA[nome]||fetch("/public/"+nome+VA()).then(r=>{if(!r.ok)throw new Error("audio");return r.arrayBuffer()}).then(b=>decodifica(c,b)).catch(e=>{delete FA[nome];throw e})}
let SPR=null;
function caricaSuoni(){audio("st-tasti.wav").then(b=>{SPR=b}).catch(()=>{});if(pref().sigla)audio("st-sigla.m4a").catch(()=>{})}
// posizione (s) e durata di ogni suono dentro st-tasti.wav
const TASTI={tap:[0,.12,.26],nav:[.25,.22,.3],ok:[.6,.85,.62],err:[1.55,.55,.75],rec:[2.2,.45,.75],stop:[2.75,.45,.75],msg:[3.3,1,.7],via:[4.4,.8,.8]};
function blip(tipo,forza){if(!forza&&!pref().tasti)return;const c=AC,t=TASTI[tipo];if(!c||c.state!=="running"||!SPR||!t)return;
 try{const s=c.createBufferSource(),g=c.createGain();s.buffer=SPR;g.gain.value=t[2];s.connect(g);g.connect(c.destination);s.start(0,t[0]+.018,t[1])}catch{}}
let inizioRock=null;
async function suonaSigla(){
 if(!pref().sigla||MUS.on||inizioRock||S.rec)return;
 const segno=inizioRock={stop(){}};
 try{const b=await audio("st-sigla.m4a"),c=ac();if(inizioRock!==segno||S.rec||!c)return;const s=c.createBufferSource(),g=c.createGain();g.gain.value=.62;s.buffer=b;s.connect(g);g.connect(c.destination);
  inizioRock={stop(){try{const n=c.currentTime;g.gain.setValueAtTime(g.gain.value,n);g.gain.linearRampToValueAtTime(0,n+.12);s.stop(n+.14)}catch{}}};const io=inizioRock;s.onended=()=>{if(inizioRock===io)inizioRock=null};s.start()}
 catch{if(inizioRock===segno)inizioRock=null}
}
function fermaSigla(){const x=inizioRock;inizioRock=null;if(x)x.stop()}
// sottofondo: otto battute a 128 bpm
const MUS={on:false,src:null,g:null},MUSV=.17,GIRO=[0,15];
async function musicaOn(){const c=ac();if(!c)return;MUS.on=true;aggMus();fermaSigla();
 let b;try{b=await audio("st-sottofondo.m4a")}catch(e){MUS.on=false;aggMus();return toast("Musica non disponibile adesso")}
 if(!MUS.on||MUS.src)return;
 const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.loop=true;s.loopStart=GIRO[0];s.loopEnd=GIRO[1];g.gain.setValueAtTime(0,c.currentTime);g.gain.linearRampToValueAtTime(S.rec?0:MUSV,c.currentTime+1.2);s.connect(g);g.connect(c.destination);s.start(0,GIRO[0]);MUS.src=s;MUS.g=g}
function musicaOff(){MUS.on=false;aggMus();const c=AC,s=MUS.src,g=MUS.g;MUS.src=null;MUS.g=null;if(!c||!s)return;try{g.gain.cancelScheduledValues(c.currentTime);g.gain.setValueAtTime(g.gain.value,c.currentTime);g.gain.linearRampToValueAtTime(0,c.currentTime+.6);s.stop(c.currentTime+.7)}catch(e){}}
function musicaVol(v,d){const c=AC,g=MUS.g;if(!c||!g)return;try{g.gain.cancelScheduledValues(c.currentTime);g.gain.setValueAtTime(g.gain.value,c.currentTime);g.gain.linearRampToValueAtTime(v,c.currentTime+(d||.4))}catch(e){}}
function musicaPausa(si){if(MUS.on)musicaVol(si?0:MUSV,si?.25:.8)}
const musBtn=()=>`<button class="hud-mus${MUS.on?" on":""}" data-act="musica" aria-label="Musica di sottofondo" aria-pressed="${MUS.on}"><i></i><i></i><i></i> ${MUS.on?"ON":"OFF"}</button>`;
function aggMus(){document.querySelectorAll(".hud-mus").forEach(b=>{b.classList.toggle("on",MUS.on);b.setAttribute("aria-pressed",MUS.on);b.lastChild.textContent=" "+(MUS.on?"ON":"OFF")});window.Insieme?.disegna?.()}

/* ---------- voce ---------- */
const TIMBRI={stelvio:["Stelvio","Calda e sicura"],giulia:["Giulia","Chiara e gentile"],giovanni:["Giovanni","Italiana e colloquiale"],alba:["Alba","Luminosa e vivace"],leone:["Leone","Piena e posata"],elena:["Elena","Morbida e distesa"]};
const assetKey=id=>"voce54_"+(S.utente||"io")+"_"+id;
function assettoVoce(id){
 const a=LS.get(assetKey(id),{})||{};
 return {velocita: Math.max(.85,Math.min(1.15,+a.velocita||1)),tono:Math.max(-2,Math.min(2,+a.tono||0)),effetto:["naturale","profonda","sala"].includes(a.effetto)?a.effetto:id==="stelvio"?"profonda":"naturale"}
}
function regolaVoce(id){
 const v=assettoVoce(id);
 return `<div class="st-mix"><div class="kv"><strong>${TIMBRI[id][0]}</strong><button class="lnk" data-act="voce-reset" type="button">Ripristina</button></div>
 <label>Velocità <output>${Math.round(v.velocita*100)}%</output><input type="range" min="85" max="115" value="${Math.round(v.velocita*100)}" data-mix="velocita" data-id="${id}"></label>
 <label>Tono <output>${v.tono}</output><input type="range" min="-2" max="2" step=".25" value="${v.tono}" data-mix="tono" data-id="${id}"></label>
 <label>Suono<select data-mix="effetto" data-id="${id}">${Object.entries({naturale:"Naturale",profonda:"Profondo",sala:"Ambiente"}).map(([v1,n])=>`<option value="${v1}" ${v.effetto===v1?"selected":""}>${n}</option>`).join("")}</select></label>
 <button type="button" class="btn sm sec block" data-act="voce-prova" data-t="${id}">Ascolta ${TIMBRI[id][0]}</button><div class="t2">Regolazioni salvate su questo dispositivo</div></div>`
}
document.addEventListener("input",e=>{
 const el=e.target,k=el.dataset?.mix;if(!k)return;
 const id=el.dataset.id,v=assettoVoce(id);
 v[k]=k==="velocita"?+el.value/100:k==="tono"?+el.value:el.value;
 LS.set(assetKey(id),v);const o=el.parentElement.querySelector("output");if(o)o.textContent=el.value+(k==="velocita"?"%":"")
});
document.addEventListener("keydown",e=>{if(e.target.matches?.(".timbro")&&["Enter"," "].includes(e.key)){e.preventDefault();e.target.click()}});

const timbro=()=>TIMBRI[pref().timbro]?pref().timbro:"stelvio";
let VS=null,vsT=0;
async function aggiornaVoce(){const t=++vsT;try{const s=await Voce.stato(Object.keys(TIMBRI));if(t===vsT)VS=s}catch{}document.querySelectorAll("[data-voce]").forEach(el=>{el.innerHTML=pannelloVoce(el.dataset.voce)});return VS}
const haVoce=t=>!!(VS&&VS.installate.includes(t||timbro()));
const mb=b=>Math.round(b/1e6)+" MB";
/** Il riquadro della voce: scaricamento, scelta e prova. */
function pannelloVoce(dove){
 const q=Voce.quota(),st=VS,tutte=st&&Object.keys(TIMBRI).every(t=>st.installate.includes(t));
 if(!st)return'<div class="t2">Controllo la voce…</div>';
 let h="";
 if(q!==null)h=`<div class="vprog"><div class="vbar"><i style="width:${(q*100).toFixed(1)}%"></i></div><div class="kv" style="border:0;padding:8px 0 0"><span>Scarico le voci · ${Math.round(q*100)}%</span><button class="lnk" style="padding:0" data-act="voce-stop">Ferma</button></div></div>`;
 else if(!st.possibile)h='<div class="t2">Le sei voci sono disponibili online. Qui il download offline non è supportato.</div>';
 else if(!navigator.onLine&&!tutte)h='<p class="t2">Senza rete puoi usare le voci già sul telefono. Per scaricare le altre, torna online.</p>';
 else if(!st.totale)h='<div class="t2">Per scaricare le voci torna online.</div>';
 else if(!tutte)h=`<div class="t2" style="margin:2px 0 12px">${st.byte?`Scaricati ${mb(st.byte)} di ${mb(st.totale)}: riparte da qui.`:`Si scaricano una volta sola (${mb(st.totale)}, meglio con il Wi-Fi), poi parlano dal telefono anche senza rete.`}</div><button class="btn ${dove==="foglio"?"":"sm "}block" data-act="voce-scarica">${st.byte?"Riprendi":"Scarica le voci"}</button>`;
 else if(dove!=="foglio")h=`<div class="t2 ok">✓ Sul telefono · funzionano senza rete</div>`;
 if(q===null&&!tutte&&st.possibile){
   if(st.memoria)h+='<p role="status" class="t2" style="color:var(--sole-t,#ffdc99)">Memoria del browser insufficiente. Libera spazio sul dispositivo o apri Stelvio in Safari. Puoi usare le sei voci online e la voce di sistema senza rete.</p>';
   if(st.byte&&!st.installate.length)h+='<button type="button" class="lnk" data-act="voce-incompleta">Libera lo spazio del download incompleto</button>';
 }
 const s=timbro();
 return h+`<div class="timbri" role="radiogroup" aria-label="Voce di Stelvio">${Object.entries(TIMBRI).map(([id,[n,d]])=>`<div class="timbro${id===s?" on":""}" data-act="timbro" data-t="${id}" role="radio" aria-checked="${id===s}" tabindex="0"><span class="vto">${n[0]}</span><div class="rt"><div class="t1">${n}</div><div class="t2">${d} · ${haVoce(id)?"Sul telefono":navigator.onLine?"Online":"Da scaricare"}</div></div><button class="cbtn" data-act="voce-prova" data-t="${id}" aria-label="Ascolta ${n}">▶</button></div>`).join("")}</div>${regolaVoce(s)}`+(dove==="foglio"?`<div class="stato-voce t2" role="status" style="text-align:center;min-height:20px;margin-top:10px"></div><button class="btn ${tutte?"":"sec "}block" style="margin-top:12px" data-act="voce-dopo">${tutte?"Perfetto":"Più tardi"}</button>`:"");
}
async function scaricaVoce(){
 aggiornaVoce();const t=setInterval(()=>document.querySelectorAll("[data-voce]").forEach(el=>{const b=el.querySelector(".vbar i"),q=Voce.quota();if(b&&q!==null){b.style.width=(q*100).toFixed(1)+"%";const s=el.querySelector(".kv span");if(s)s.textContent=`Scarico le voci · ${Math.round(q*100)}%`}else if(!b&&q!==null)el.innerHTML=pannelloVoce(el.dataset.voce)}),250);
 try{await Voce.scarica(Object.keys(TIMBRI));await aggiornaVoce();blip("ok");toast("Voci pronte ✓ Parlano anche senza rete",3800);presentaVoce()}
 catch(e){if(e.name!=="AbortError")toast(e.message||"Scaricamento non riuscito",4500)}
 finally{clearInterval(t);aggiornaVoce()}
}
function presentaVoce(){const n=imp().nome;parla(T(`Buongiorno${n?" "+n:""}. Sono ${TIMBRI[timbro()][0]}. Da adesso parlo direttamente dal suo telefono, anche quando manca la rete.`,`Ciao${n?" "+n:""}. Sono ${TIMBRI[timbro()][0]}. Da adesso parlo direttamente dal tuo telefono, anche quando manca la rete.`))}
const FRASI={stelvio:()=>S.utente==="dama"?"Eccomi, Boss. Ho l’agenda sotto mano. Da dove cominciamo?":"Eccomi. Ho l’agenda sotto mano. Da dove cominciamo?",giulia:()=>"Ciao, sono Giulia. Facciamo il punto sulla giornata?",giovanni:()=>"Buongiorno. Partiamo dagli appuntamenti o dalle cose da fare?",alba:()=>"Eccomi, sono Alba. Prendiamoci un minuto per organizzare la giornata.",leone:()=>"Ci sono. Procediamo con calma, una cosa alla volta.",elena:()=>"Ciao, sono Elena. Vuoi che ti legga i prossimi impegni?"};

/** Scalda il motore quando si apre la chat: così la prima risposta parte subito. */
let scaldaT=0;
function scaldaVoce(){clearTimeout(scaldaT);if(haVoce()&&Voce.ritmo()&&pref().voce!=="mai")scaldaT=setTimeout(()=>{if(!document.hidden&&!parlando()&&S.route==="stelvio")Voce.prepara(timbro()).catch(()=>{})},900)}

let SIST=null;
function scegliVoce(){if(!("speechSynthesis"in window))return null;const vs=speechSynthesis.getVoices().filter(v=>/^it([-_]|$)/i.test(v.lang));if(!vs.length)return null;
 for(const n of["Luca","Cosimo","Diego","Paolo","Riccardo","Giorgio","Google italiano","Alice","Federica","Emma"]){const v=vs.find(x=>x.name.includes(n)&&/premium|enhanced|miglior/i.test(x.name))||vs.find(x=>x.name.includes(n));if(v)return v}
 return vs.find(v=>v.localService)||vs[0]}
// finito di parlare, la musica torna discreta
const preparaAudioDopo=()=>{if(AC&&!voluta)sessione("ambient")};
let lettura=0,fraseInCorso=null,timerVoce=0,ultimoTesto="",vocale=false;
const parlando=()=>vocale||!!fraseInCorso;
function statoVoce(txt,on=false){
 vocale=on;document.body.classList.toggle("sta-parlando",on);
 document.querySelectorAll("#stato-voce,.stato-voce").forEach(el=>{el.textContent=txt});
 document.querySelectorAll('[data-act="test-audio"]').forEach(b=>b.lastChild.textContent=on?" Ferma":" "+TIMBRI[timbro()][0]);
}
// la voce muove il reattore e le barre
let ondaR=0;
function onda(an){cancelAnimationFrame(ondaR);const r=document.documentElement.style;if(!an){r.setProperty("--amp","0");return}
 const d=new Uint8Array(an.fftSize);let liv=0;const giro=()=>{an.getByteTimeDomainData(d);let q=0;for(let i=0;i<d.length;i+=2){const x=(d[i]-128)/128;q+=x*x}const v=Math.min(1,Math.sqrt(q/(d.length/2))*4.2);liv+=(v>liv?.5:.14)*(v-liv);r.setProperty("--amp",liv.toFixed(3));ondaR=requestAnimationFrame(giro)};giro()}
function fermaVoce(){
 lettura++;clearTimeout(timerVoce);
 try{Voce.ferma()}catch{}
 if(fraseInCorso){fraseInCorso.onend=fraseInCorso.onerror=fraseInCorso.onstart=null;fraseInCorso=null}
 try{speechSynthesis.cancel()}catch{}
 onda(null);musicaPausa(false);statoVoce("");if(!S.rec)preparaAudioDopo()
}
/** Legge un testo: prima la voce sul telefono, poi quella del server, infine quella di iOS. */
async function parla(t,o={}){
 const x=String(t||"").trim();if(!x||S.rec)return;
 fermaVoce();fermaSigla();ultimoTesto=x;preparaAudio();
 const id=lettura,vivo=()=>id===lettura,tm=o.timbro||timbro(),nome=TIMBRI[tm][0];
 const fine=()=>{if(!vivo())return;clearTimeout(timerVoce);fraseInCorso=null;onda(null);musicaPausa(false);statoVoce("");preparaAudioDopo()};
 const via=an=>{musicaVol(.02,.12);statoVoce(nome+" sta parlando",true);onda(an)};
 statoVoce(haVoce(tm)&&!Voce.ritmo()?"Preparo la voce su questo telefono, solo la prima volta…":"Un attimo…",true);
 const c=ac();if(c&&c.state!=="running")await Promise.race([c.resume().catch(()=>{}),new Promise(ok=>setTimeout(ok,700))]);
 if(!vivo())return;
 if(!VS)await aggiornaVoce();if(!vivo())return;
 if(c&&o.prova&&!navigator.onLine&&!haVoce(tm)){try{await Voce.anteprima({...assettoVoce(tm),voce:tm,ctx:c,suInizio:via});return fine()}catch(e){if(!vivo())return}}
 if(c&&haVoce(tm)){try{await Voce.parla(x,{...assettoVoce(tm),voce:tm,ctx:c,suInizio:via});return fine()}catch(e){if(!vivo())return;console.warn("voce sul telefono",e)}}
 if(c&&navigator.onLine&&TOKEN){try{await Voce.daServer(x,{...assettoVoce(tm),voce:tm,ctx:c,suInizio:via});return fine()}catch(e){if(!vivo())return}}
 if(c&&o.prova&&navigator.onLine){try{await Voce.anteprima({...assettoVoce(tm),voce:tm,ctx:c,suInizio:via});return fine()}catch(e){if(!vivo())return}}
 voceSistema(x,fine,vivo)
}
function voceSistema(x,fine,vivo){
 if(!("speechSynthesis"in window)){fine();return toast("Audio non disponibile: scarica la voce da Impostazioni")}
 try{const u=fraseInCorso=new SpeechSynthesisUtterance(Voce.pronuncia(x));u.lang="it-IT";SIST=scegliVoce();if(SIST)u.voice=SIST;const p=assettoVoce(timbro());u.rate=p.velocita;u.pitch=2**(p.tono/12);
  u.onstart=()=>{if(!vivo())return;musicaVol(.02,.1);statoVoce("Voce del telefono",true);timerVoce=setTimeout(()=>{if(vivo())fermaVoce()},Math.max(12000,x.length*175))};
  u.onerror=u.onend=()=>{if(vivo())fine()};if(speechSynthesis.paused)speechSynthesis.resume();speechSynthesis.speak(u)}catch{fine()}
}

/* ---------- suoneria per l'iPhone ---------- */
let SUON=null,suonaSuon=null;
const fileSuoneria=()=>SUON=SUON||fetch("/public/stelvio-suoneria.m4a"+VA()).then(r=>{if(!r.ok)throw new Error("Suoneria non disponibile");return r.blob()}).then(b=>new File([b],"Stelvio rock.m4a",{type:"audio/mp4"})).catch(e=>{SUON=null;throw e});
async function condividiSuoneria(){try{const f=await fileSuoneria();if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return}
  const a=document.createElement("a");a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);toast("Salvata: aprila dall'app File → Condividi → Usa come suoneria",4500)}
 catch(e){if(e.name==="NotAllowedError")toast("Pronta: tocca di nuovo");else if(e.name!=="AbortError")toast(e.message||"Non riuscito")}}
async function ascoltaSuoneria(el){if(suonaSuon){suonaSuon();return}const c=ac();if(!c)return;fermaVoce();fermaSigla();musicaPausa(true);
 try{el.textContent="Un attimo…";const b=await audio("stelvio-suoneria.m4a"),s=c.createBufferSource(),g=c.createGain();g.gain.value=.6;s.buffer=b;s.connect(g);g.connect(c.destination);s.start();el.textContent="Ferma";
  suonaSuon=()=>{suonaSuon=null;s.onended=null;try{s.stop()}catch{}el.textContent="Ascolta";musicaPausa(false)};s.onended=()=>suonaSuon&&suonaSuon()}catch{el.textContent="Ascolta";toast("Suoneria non disponibile adesso")}}
