import {S,io,tappe,passata} from "./base.js?v=__VERSIONE__"
;(()=>{

// I pannelli usano un dialogo isolato per non interferire con i moduli dell'app.
function install10(title,theme,launch){
 const esc10=x=>String(x??'').replace(/[<>"'&]/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[k])
 const heart=document.createElement("div"); document.body.append(heart)
 const shadow=heart.attachShadow({mode:'open'})
 shadow.innerHTML=`<style>
 :host{--accent:${theme};font:15px/1.45 system-ui,sans-serif;color-scheme:dark;font-variant-numeric:tabular-nums}
 *{box-sizing:border-box;min-width:0} dialog{border:0;color:#f5f6ff;background:#141724;width:min(670px,96vw);max-width:96vw;padding:0;border-radius:20px;max-height:91dvh;overscroll-behavior:contain;box-shadow:0 24px 75px #05051277}
 dialog::backdrop{background:#030410c9}dialog[open]{display:flex;flex-direction:column}main{overflow:auto;padding:16px 21px calc(22px + env(safe-area-inset-bottom,0px));overscroll-behavior:contain}
 header,nav,footer,.row{display:flex;align-items:center;gap:8px}header{justify-content:space-between;font-size:20px;padding:14px 20px 10px;letter-spacing:-.03em}
 nav{padding:0 20px 9px;overflow:auto;flex-shrink:0;border-bottom:1px solid #39394a;scrollbar-width:thin}nav button{white-space:nowrap;flex-shrink:0;background:transparent;color:#cacde0}
 h2{margin:21px 0 7px;font-size:17px}h2:first-child{margin-top:0}b{font-weight:680;overflow-wrap:anywhere}p{margin:8px 0 14px}small,p,label{color:#c1c6dc;font-size:14px;display:block}
 label{font-weight:550;margin:2px 0 9px}a{color:var(--accent)}input,select,textarea,button{font:inherit;font-weight:500;min-height:44px;border:0;border-radius:10px;padding:10px 12px;color:inherit;background:#292d41;max-width:100%}input,select,textarea{width:100%;margin-top:5px;border:1px solid #484e67;font-size:16px;background:#0d101d;color:white}button{cursor:pointer;font-size:14px;transition:transform 130ms ease-out}button:active{transform:scale(.97)}button.on,button.hi{font-weight:720;color:#100f18;background:var(--accent)}button:disabled{opacity:.5;cursor:default}
 .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:12px}.row{justify-content:space-between;border-bottom:1px solid #323548;padding:11px 0;overflow-wrap:anywhere}.row button{flex-shrink:0;max-width:55%}.row:last-child{border:0}
 strong{color:var(--accent);font-weight:700}.big{font-size:30px;letter-spacing:-.035em;font-weight:700}footer{flex-wrap:wrap;margin:13px 0 5px}label.check{display:flex;align-items:center;gap:10px;min-height:42px;font-size:16px;margin:0}label.check input{width:21px;min-height:21px;accent-color:var(--accent);margin:0;flex-shrink:0}
 .msg{color:var(--accent);padding:10px 20px;background:#25293e;font-size:14px;overflow-wrap:anywhere}.msg:empty{display:none}:focus-visible{outline:2px solid var(--accent);outline-offset:2px}progress{width:100%;accent-color:var(--accent)}
 @media(max-width:440px){header{font-size:18px}main{padding:14px 15px 25px}nav{padding-left:12px}.grid{column-gap:8px}input,select{padding:8px 6px}label{font-size:13px}}
 </style><dialog aria-label="${esc10(title)}"><header><b>${esc10(title)} <strong>10.0</strong></b><button data-x="close" aria-label="Chiudi">Chiudi</button></header><nav></nav><main></main><div class="msg" role="status"></div></dialog>`
 const $=s=>shadow.querySelector(s),dialog=$('dialog'),main=$('main'),nav=$('nav'),msg=t=>$('.msg').textContent=t
 const bt=(k,t,hot=false)=>`<button type="button" class="${hot?'hi':''}" data-x="${esc10(k)}">${esc10(t)}</button>`
 const field=(k,t,v,type='text',extra='')=>`<label>${esc10(t)}<input type="${type}" name="${k}" value="${esc10(v)}" ${extra}></label>`
 const select=(k,t,v,options)=>`<label>${esc10(t)}<select name="${k}">${options.map(([a,b])=>`<option value="${esc10(a)}"${String(a)===String(v)?' selected':''}>${esc10(b)}</option>`).join('')}</select></label>`
 const row=(t,d='',right='')=>`<div class="row"><div><b>${esc10(t)}</b><small>${esc10(d)}</small></div>${right}</div>`
 const euro=n=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR'}).format(n)
 const day=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Rome'})
 const dateAdd=(d,n)=>new Date(Date.parse(d+'T12:00Z')+n*86400000).toISOString().slice(0,10)
 const dd=s=>s?.split('-').reverse().join('/')||'Da fissare',mm=s=>+s.slice(0,2)*60 + +s.slice(3,5),hm=n=>String(Math.floor(n/60)%24).padStart(2,0)+':'+String(n%60).padStart(2,0)
 const dur=n=>(n<0?'−':'')+Math.floor(Math.abs(n)/60)+'h '+String(Math.abs(n)%60).padStart(2,'0')+'m'
 function intervals(entries,open,close,buffer=0){
  let last=open,gaps=[],overlaps=[],end=-1,who
  for(const a of entries.slice().sort((x,y)=>x.s-y.s)){
   if(a.s<end)overlaps.push([who,a])
   if(a.e+buffer>end){end=a.e+buffer;who=a}
   if(a.s>last&&last<close)gaps.push([last,Math.min(close,a.s)])
   last=Math.max(last,end)
  }
  if(last<close)gaps.push([last,close])
  return {gaps,overlaps,free:gaps.reduce((s,[x,y])=>s+y-x,0)}
 }
 function download(name,data,type){
  const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a')
  a.href=u;a.download=name;shadow.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)
 }
 function csv(name,rs){download(name+'.csv','\uFEFF'+rs.map(r=>r.map(v=>'"'+String(v??'').replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(';')).join('\r\n'),'text/csv;charset=utf-8')}
 function cal(name,events){
  if(!events.length)return msg('Nessuna data da esportare.')
  const stamp=new Date().toISOString().replace(/[-:]|\.\d{3}/g,''),lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//DAMA//10.0//IT']
  for(const [d,t,s,e,id] of events){
   const f=(dt,h)=>h?';TZID=Europe/Rome:'+dt.replaceAll('-','')+'T'+h.replace(':','')+'00':';VALUE=DATE:'+dt.replaceAll('-','')
   const text=String(t).replaceAll('\\','\\\\').replace(/\r?\n/g,'\\n').replace(/[,;]/g,'\\$&')
   lines.push('BEGIN:VEVENT','UID:'+encodeURIComponent([name,d,id||t,s].join('-'))+'@dama','DTSTAMP:'+stamp,'DTSTART'+f(d,s))
   if(e||!s)lines.push('DTEND'+f(!s||e<=s?dateAdd(d,1):d,e))
   lines.push('SUMMARY:'+text,'END:VEVENT')
  }
  download(name+'.ics',lines.concat('END:VCALENDAR','').join('\r\n'),'text/calendar;charset=utf-8')
 }
 async function copy(t){try{await navigator.clipboard.writeText(t);msg('Testo copiato.')}catch{let el=document.createElement('textarea');el.value=t;main.prepend(el);el.select();msg('Seleziona e copia il testo.')}}
 function read(key,def){try{return JSON.parse(localStorage.getItem('d10.'+key))??def}catch{return def}}
 function put(key,v){localStorage.setItem('d10.'+key,JSON.stringify(v))}
 const val=k=>$(`[name="${k}"]`)?.value??''
 const num=k=>{const el=$(`[name="${k}"]`);if(!el.checkValidity()||!el.value)throw Error('Controlla il valore di '+el.parentElement.textContent);return +el.value}
 let panel,t=0,tick
 function draw(top=false){
  if(!panel||!dialog.open)return
  let y=top?0:main.scrollTop
  nav.innerHTML=panel.tabs.map((x,i)=>`<button class="${t===i?'on':''}" aria-pressed="${t===i}" data-x="tab:${i}">${esc10(x)}</button>`).join('')
  nav.querySelector('.on')?.scrollIntoView({block:'nearest',inline:'nearest'})
  main.innerHTML=panel.render(t);main.scrollTop=y;panel.tick?.()
 }
 const close=()=>dialog.close()
 function stop(){clearInterval(tick);panel?.stop?.();panel=null;main.replaceChildren()}
 dialog.addEventListener('close',stop)
 async function action(k,e){
  if(!panel||!panel.valid()){close();return}
  msg('')
  try{
   if(k==='close')return close()
   if(k.startsWith('tab:')){t=+k.slice(4);draw(true);return}
   await panel.action(k,t,e)
  }catch(err){msg(err.message||'Riprova.')}
 }
 shadow.addEventListener('click',e=>{const b=e.target.closest('button[data-x]');if(b){e.stopPropagation();action(b.dataset.x,e)}})
 shadow.addEventListener('change',e=>{const a=e.target;if(a.name&&a.checkValidity())action('change:'+a.name,e)})
 document.addEventListener('click',e=>{const el=e.target.closest('[data-ten]');if(!el||dialog.open)return
   e.preventDefault();e.stopPropagation()
   panel=launch({esc:esc10,bt,field,select,row,euro,day,dateAdd,dd,mm,hm,dur,intervals,csv,cal,copy,read,put,val,num,$,msg,draw,close})
   if(!panel?.valid())return
   msg('');t=0;dialog.showModal();draw(true)
   tick=setInterval(()=>{if(!panel?.valid())close();else panel.tick?.()},500)
 },true)
}


install10('Diario di viaggio','var(--at-v,#ff987e)',({esc,bt,field,select,row,euro,day,dateAdd,dd,mm,hm,dur,intervals,csv,cal,copy,read,put,val,num,$,msg,draw,close})=>{
 const u=io()?.id||'ospite',key='viaggi.'+u,ev=tappe().filter(x=>x.stato!=='annullato'&&!passata(x)),list=['Rifornimento o ricarica','Pressione gomme controllata','Documenti a bordo','Itinerario salvato','Kit emergenza a bordo','Ritrovo confermato']
 const base=()=>({dest:'',date:'',time:'09:00',km:0,back:'1',people:1,energy:'benzina',rate:0,price:0,extra:0,min:60,stops:0,done:[],budget:0,paid:[]})
 let event=ev[0]?.id||'manuale',x
 function load(){let e=ev.find(e=>e.id===event);x=Object.assign(base(),{dest:e?.luogo||'',date:e?.data||'',time:e?.ora||'09:00'},read(key+'.'+event,{}))}
 load()
 const persist=()=>put(key+'.'+event,x)
 const number=(n,t,step='0.01',min=0,max=100000)=>field(n,t,x[n],'number',`required min="${min}" max="${max}" step="${step}"`)
 function calc(){
  let km=x.km*Number(x.back),litres=km*x.rate/100,total=litres*x.price+x.extra,paid=x.paid.reduce((a,i)=>a+i.c,0),unit=x.energy==='elettrica'?'kWh':'litri',dep=mm(x.time)-x.min-x.stops
  const depDay=x.date?dateAdd(x.date,Math.floor(dep/1440)):''
  const departure=dd(depDay)+' · '+hm(((dep%1440)+1440)%1440)
  return {km,litres,total,paid,unit,departure,depDay,desc:[x.dest||'Viaggio',x.date?'Arrivo '+dd(x.date)+' alle '+x.time:'Data da fissare','Partenza '+departure,km+' km complessivi',euro(total)+' previsti · '+euro(total/x.people)+' a persona','Spese registrate '+euro(paid)].join('\n')}
 }
 return {valid:()=>!!S.D&&(io()?.id||'ospite')===u,tabs:['Itinerario','Preventivo','Spese','Partenza','Riepilogo'],
 render(t){
  let {km,litres,total,paid,unit,departure,desc}=calc()
  if(t===0)return select('ev','Tappa del club',event,[['manuale','Viaggio personale'],...ev.map(e=>[e.id,e.titolo])])+
    field('dest','Destinazione',x.dest,'text','maxlength="120" placeholder="Indirizzo o località"')+`<div class="grid">${field('date','Giorno di arrivo',x.date,'date','min="1900-01-01" max="2099-12-30"')}${field('time','Arrivo alle',x.time,'time','required')}${number('min','Guida · min','1',1,1440)}${number('stops','Soste · min','1',0,1440)}</div>`+row('Partenza prevista',departure)+
    (x.date?row('Giorni all’arrivo','',String(Math.round((Date.parse(x.date)-Date.parse(day()))/86400000))):'')+
    `<footer>${x.dest?`<a href="https://maps.apple.com/?daddr=${encodeURIComponent(x.dest)}" target="_blank" rel="noopener noreferrer">Apri in Mappe</a>`:''}${bt('ics','Salva partenza .ics')}</footer><p>Orari italiani. Durata e soste sono stime che puoi modificare. I dati restano su questo dispositivo, separati per viaggio.</p>`
  if(t===1)return `<div class="grid">${number('km','Km di andata')}${select('back','Percorso',x.back,[['1','Andata'],['2','Andata e ritorno']])}${select('energy','Alimentazione',x.energy,[['benzina','Benzina'],['diesel','Diesel'],['elettrica','Elettrica'],['gpl','GPL']])}${number('rate',unit+' / 100 km')}${number('price','Prezzo €/ '+(unit==='litri'?'L':'kWh'),'0.001')}${number('extra','Pedaggi e altro €')}${number('people','Persone','1',1,50)}${number('budget','Budget totale €')}</div>`+
    row(km+' km',litres.toLocaleString('it-IT',{maximumFractionDigits:2})+' '+unit,euro(litres*x.price))+row('Totale previsto',x.budget?'Margine '+euro(x.budget-total):'Inserisci i costi per la stima','<strong>'+euro(total)+'</strong>')+row('Quota per persona',x.people+' partecipanti',euro(total/x.people))
  if(t===2)return row('Spese effettive','Differenza sul preventivo '+euro(paid-total),euro(paid))+row('Quota effettiva',x.budget?'Budget residuo '+euro(x.budget-paid):'',euro(paid/x.people))+`<div class="grid">${field('what','Voce','','text','maxlength="70" placeholder="Es. parcheggio"')}${field('amount','Importo €','','number','min="0.01" step=".01" required max="100000"')}</div>`+bt('add','Registra spesa',true)+x.paid.map((i,n)=>row(i.t,euro(i.c)+' · '+dd(i.d),bt('del:'+n,'Elimina'))).join('')+'<footer>'+bt('csv','Esporta spese CSV')+'</footer>'
  if(t===3)return `<h2>Controlli pre-partenza · ${x.done.length}/${list.length}</h2><progress max="${list.length}" value="${x.done.length}"></progress>`+list.map((i,j)=>`<label class="check"><input name="check${j}" type="checkbox" ${x.done.includes(j)?'checked':''}>${i}</label>`).join('')+'<footer>'+bt('again','Azzera controlli')+'</footer>'
  return `<h2>Viaggio e quote</h2><p style="white-space:pre-line">${esc(desc)}</p><footer>${bt('copy','Copia per il gruppo',true)}${bt('ics','Salva partenza .ics')}</footer><p>Salvato su questo dispositivo. Il piano è personale e non modifica il raduno del club.</p>`+bt('remove','Cancella piano locale')
 },
 action(k){
  let [a,b]=k.split(':')
  if(a==='change'){
   if(b==='ev'){event=val('ev');load();return draw(true)}
   if(['what','amount'].includes(b))return
   if(b.startsWith('check'))x.done=[...list.keys()].filter(i=>$(`[name=check${i}]`).checked)
   else if(Object.hasOwn(x,b))x[b]=typeof x[b]==='number'?num(b):val(b)
   persist()
   if(!b.startsWith('check')&&!['energy','back'].includes(b)){
    const focus=shadowActive()
    draw();if(focus)$(`[name="${focus}"]`)?.focus();return
   }
  }
  function shadowActive(){return $('main').getRootNode().activeElement?.name}
  if(a==='add'){let t=val('what').trim();if(!t)return msg('Inserisci la voce di spesa.');x.paid.push({t,c:num('amount'),d:day()})}
  if(a==='del'&&confirm('Eliminare questa spesa?'))x.paid.splice(+b,1)
  if(a==='again'&&confirm('Ricominciare i controlli?'))x.done=[]
  if(a==='remove'&&confirm('Eliminare il piano e le spese di questo viaggio?')){put(key+'.'+event,{});load();return draw()}
  if(a==='copy')return copy(calc().desc)
  if(a==='ics'){if(!x.date)return msg('Scegli una data in Itinerario.');const c=calc();return cal('partenza',[[c.depDay,'Partenza per '+(x.dest||'il raduno'),c.departure.slice(-5),null,event]])}
  if(a==='csv')return csv('viaggio',[['Giorno','Spesa','Euro'],...x.paid.map(i=>[i.d,i.t,i.c.toFixed(2).replace('.',',')])])
  persist();draw()
 }}
})

})();
