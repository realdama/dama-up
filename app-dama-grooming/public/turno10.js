
;(()=>{

// I pannelli usano un dialogo isolato per non interferire con i moduli dell'app.
function install10(title,theme,launch){
 const esc10=x=>String(x??'').replace(/[<>"'&]/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[k])
 const heart=document.createElement("div"); document.body.append(heart)
 const shadow=heart.attachShadow({mode:'open'})
 shadow.innerHTML=`<style>
 :host{--accent:${theme};font:15px/1.45 system-ui,sans-serif;color-scheme:dark;font-variant-numeric:tabular-nums}
 *{box-sizing:border-box;min-width:0} dialog{border:0;color:#f5f6ff;background:#141724;width:min(670px,96vw);max-width:96vw;padding:0;border-radius:20px;max-height:min(91dvh,calc(100dvh - 2*env(safe-area-inset-top,0px) - 16px));overscroll-behavior:contain;box-shadow:0 24px 75px #05051277}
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


install10('Turno in salone','#ffb46f',({esc,bt,field,select,row,euro,day,dateAdd,dd,mm,hm,dur,intervals,csv,cal,copy,read,put,val,num,$,msg,draw,close})=>{
 const {me,cfg,appOf,operatori,animaleNome,editApp}=window.turnoDama10
 const id=me(),checks=['Piani e strumenti puliti','Teli puliti disponibili','Scorte verificate','Vasche e filtri controllati','Appuntamenti di domani rivisti','Cassa chiusa']
 let d=day(),gap=15,size=60,cost=0,by='',week=6,info,slots
 const make=date=>{
  const c=cfg(),open=mm(c.apre),end=mm(c.chiude)
  const all=appOf(date).map(x=>({...x,n:animaleNome(x.animale)||x.nomeLibero||'Appuntamento',s:mm(x.ora),e:mm(x.ora)+(+x.durata||60)}))
  const active=all.filter(x=>x.stato!=='noshow'),miss=all.filter(x=>x.stato==='noshow')
  const operators=Array.from(new Set([...operatori(),...active.map(x=>x.operatore)].filter(Boolean)))
  if(!operators.length)operators.push('Postazione 1')
  const pool=operators.map(name=>{
   const shifts=active.filter(x=>!x.operatore||x.operatore===name)
   return {name,...intervals(shifts,open,end,gap),shifts}
  })
  const total=a=>a.reduce((n,x)=>n+(Number(x.prezzo)||0),0),money=total(active),len=active.reduce((a,x)=>a+x.e-x.s,0)
  return{all,active,miss,pool,open,end,total,money,len,slots:pool.flatMap(p=>p.gaps.filter(([a,b])=>b-a>=size+gap).map(([a,b])=>({name:p.name,a,b})))}
 }
 const cleanKey=()=>`salone.${id}.${d}`
 return {valid:()=>!!id&&id===me(),tabs:['Postazioni','Controlli','Ricavi','Chiusura','Esporta'],
 render(t){
  info=make(d);const {pool,all,active,miss,open,end,money,len,total}=info
  const head=field('date','Giorno',d,'date','required min="1900-01-01" max="2099-12-30"')
  if(t===0){
   slots=info.slots.filter(a=>!by||a.name===by)
   return head+`<div class="grid">${select('size','Servizio',size,[30,45,60,90,120,180].map(v=>[v,v+' min']))}${select('gap','Riordino',gap,[0,5,10,15,20,30].map(v=>[v,v+' min']))}</div>`+
    select('operator','Operatore',by,[['','Tutti'],...pool.map(x=>[x.name,x.name])])+
    '<p>Una postazione per operatore. Gli appuntamenti senza operatore riservano tutte le postazioni.</p>'+
    pool.filter(p=>!by||p.name===by).map(p=>{let pct=Math.round(100*(1-p.free/Math.max(1,end-open)));return row(p.name,dur(p.free)+' libere · riordino incluso','<strong>'+pct+'% occupato</strong>')}).join('')+
    '<h2>Fasce libere</h2>'+(slots.map(({name,a,b},i)=>row(hm(a)+' – '+hm(b),name,bt('slot:'+i,'Prenota',true))).join('')||'<p>Nessun posto di questa durata.</p>')+
    '<h2>Disponibilità sui 7 giorni</h2>'+Array.from({length:7},(_,i)=>{let f=dateAdd(d,i),n=make(f).slots.filter(x=>!by||by===x.name).reduce((s,x)=>s+Math.floor((x.b-x.a)/(size+gap)),0);return row(dd(f),n+' spazi da '+size+' min',bt('day:'+f,'Apri'))}).join('')
  }
  if(t===1){const alert=pool.flatMap(p=>p.overlaps.map(([a,b])=>row(p.name+' · '+b.ora,a.n+' / '+b.n,bt('edit:'+b.id,'Apri')))).concat(active.filter(x=>x.s<open||x.e+gap>end||!x.operatore).map(x=>row(x.n,!x.operatore?'Operatore da assegnare':'Fuori orario o riordino oltre chiusura',bt('edit:'+x.id,'Apri'))))
   return head+'<h2>Sovrapposizioni e anomalie</h2><p>Margine di riordino di '+gap+' minuti.</p>'+(alert.join('')||'<p>Nessuna anomalia per questa data.</p>')+'<h2>Prossimo richiamo</h2>'+select('week','Intervallo in settimane',week,[2,3,4,5,6,8,10,12].map(x=>[x,x]))+
   row('Data suggerita',dd(dateAdd(d,week*7)))+active.map(x=>row(x.n,x.ora+' – '+hm(x.e),bt('again:'+x.id,'Riprenota'))).join('')}
  if(t===2)return head+row('Preventivato',active.length+' servizi · '+dur(len),'<strong>'+euro(money)+'</strong>')+row('Ricavo per ora di servizio','Sui prezzi previsti',len?euro(money*60/len):'—')+row('Mancate presenze',miss.length+' su '+all.length+' · valore previsto non realizzato',euro(total(miss)))+'<h2>Simula i consumabili</h2>'+field('cost','Costo per servizio in €',cost,'number','min="0" max="10000" step=".01" required')+row('Dopo i consumabili','Prima delle altre spese e delle imposte',euro(money-active.length*cost))+
   '<h2>Carico per operatore</h2>'+[...new Set(active.map(x=>x.operatore||''))].map(k=>{const a=active.filter(x=>(x.operatore||'')===k);return row(k||'Da assegnare',dur(a.reduce((s,x)=>s+x.e-x.s,0)),euro(total(a)))}).join('')
  if(t===3){let done=read(cleanKey(),[]);return head+`<h2>Fine turno · ${done.length}/${checks.length}</h2><p>Registro personale su questo dispositivo.</p>`+checks.map((s,i)=>`<label class="check"><input type="checkbox" name="check${i}" ${done.includes(i)?'checked':''}>${s}</label>`).join('')+'<footer>'+bt('copy','Copia passaggio di turno',true)+bt('clear','Ricomincia')+'</footer>'}
  return head+`<h2>Agenda operativa</h2><p>${active.length} servizi. Il calendario riporta solo il tipo di servizio e l’orario. Il CSV comprende operatore e prezzo.</p>`+active.map(x=>row(x.ora+' – '+hm(x.e),x.tipo+' · '+(x.operatore||'Da assegnare'),euro(+x.prezzo||0))).join('')+'<footer>'+bt('csv','Esporta CSV',true)+bt('cal','Calendario .ics')+'</footer>'
 },
 action(key){
  const [a,b]=key.split(':')
  if(a==='day'){d=b;by=''}
  if(a==='change'){
   if(b==='date'){d=val(b);by=''}
   if(b==='gap')gap=num(b);if(b==='size')size=num(b);if(b==='week')week=num(b);if(b==='cost')cost=num(b);if(b==='operator')by=val(b)
   if(b.startsWith('check')){let on=[...checks.keys()].filter(i=>$(`[name=check${i}]`).checked);put(cleanKey(),on)}
  }
  if(a==='edit'){close();return editApp(b)}
  if(a==='slot'){const s=slots[b];if(!make(d).slots.some(x=>x.name===s.name&&x.a===s.a)){draw();return msg('Orari cambiati. Scegli un’altra fascia.')}close();return editApp(null,{d,t:hm(s.a),op:s.name,dur:size})}
  if(a==='again'){let x=info.active.find(x=>x.id===b);close();return editApp(null,{d:dateAdd(d,week*7),t:x.ora,op:x.operatore,dur:+x.durata,an:x.animale,tipo:x.tipo})}
  if(a==='copy')return copy(['Fine turno '+dd(d),...checks.map((x,i)=>(read(cleanKey(),[]).includes(i)?'Fatto · ':'Manca · ')+x),'Domani '+make(dateAdd(d,1)).active.length+' servizi'].join('\n'))
  if(a==='clear'&&confirm('Azzerare i controlli di questo giorno?'))put(cleanKey(),[])
  if(a==='csv')return csv('salone-'+d,[['Giorno','Inizio','Fine','Servizio','Operatore','Prezzo previsto'],...info.active.map(x=>[d,x.ora,hm(x.e),x.tipo,x.operatore,x.prezzo])])
  if(a==='cal')return cal('salone',info.active.map(x=>[d,x.tipo,x.ora,hm(x.e),x.id]))
  draw()
 }}
})

})();
