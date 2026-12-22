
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


install10('Pianifica la giornata','#67e3fb',({esc,bt,field,select,row,day,dateAdd,dd,mm,hm,dur,intervals,cal,copy,read,put,val,num,$,msg,draw,close})=>{
 const u=S.utente,key='st.'+u
 let d=day(),start='08:00',end='20:00',size=30,zone='Asia/Bangkok',when=nowHM(),timer=read(key+'.timer',{min:25}),data
 const saveTimer=()=>put(key+'.timer',timer)
 const snapshot=()=>{
  const events=eventiGiorno(d).map(x=>({...x.data,id:x.id})),work=events.map(x=>({s:x.ora?mm(x.ora):0,e:x.ora?(x.fine&&x.fine>x.ora?mm(x.fine):Math.min(1440,mm(x.ora)+60)):1440,n:x.titolo}))
  const agenda=intervals(work,mm(start),mm(end)),gaps=agenda.gaps.filter(([a,b])=>b-a>=size)
  const pending=aperti().filter(i=>!i.data.data||i.data.data<=d).map(i=>({id:i.id,n:i.data.testo,d:i.data.data}))
  const bills=list('scadenza').filter(i=>!i.data.fatto&&i.data.data<=dateAdd(d,6)).map(i=>({id:i.id,n:i.data.titolo,d:i.data.data}))
  const focus=read(key+'.top.'+d,[]).filter(id=>pending.some(i=>i.id===id))
  const report=['Piano del '+dd(d),...events.map(i=>`${i.ora||'Tutto il giorno'} ${i.titolo}`),'Tempo libero '+dur(agenda.free),...pending.filter(i=>focus.includes(i.id)).map(i=>'Priorità · '+i.n),...bills.map(i=>'Scadenza '+dd(i.d)+' · '+i.n)].join('\n')
  return {events,agenda,gaps,pending,bills,focus,report}
 }
 function world(){
  const target=Date.parse(d+'T'+when+'Z')
  let ts=target
  for(let i=0;i<3;i++)ts+=target-Date.parse(dayOf(ts)+'T'+hmOf(ts)+'Z')
  if(hmOf(ts)!==when)return '<p>Ora non disponibile nel cambio di orario italiano.</p>'
  const show=z=>new Date(ts).toLocaleString('it-IT',{timeZone:z,weekday:'long',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZoneName:'short'})
  return row('Roma',show('Europe/Rome'))+row(zone.split('/').pop().replace('_',' '),show(zone))
 }
 return {valid:()=>!!TOKEN&&S.utente===u,tabs:['Tempo libero','Priorità','Focus','Fusi orari','Riepilogo'],
  render(t){
   data=snapshot()
   const {events,agenda,gaps,pending,bills,focus,report}=data
   const picker=field('date','Giorno',d,'date','required min="1900-01-01" max="2099-12-31"')
   if(t===0)return picker+`<div class="grid">${field('from','Dalle',start,'time','required')}${field('to','Alle',end,'time','required')}</div>${select('size','Tempo da riservare',size,[15,25,30,45,60,90,120].map(n=>[n,n+' minuti']))}<strong>${dur(agenda.free)} libere</strong> · ${events.length} impegni<p>Senza ora finale conto un’ora. Gli eventi senza orario occupano l’intera giornata.</p>`+
   (agenda.overlaps.length?'<h2>Impegni sovrapposti</h2>'+agenda.overlaps.map(([a,b])=>row(a.n,b.n)).join(''):'')+
   '<h2>Spazi disponibili</h2>'+ (gaps.map(([a,b],i)=>row(hm(a)+' – '+hm(b),dur(b-a),bt('book:'+i,'Pianifica',true))).join('')||'<p>Nessun intervallo di questa durata.</p>')+
   '<h2>Carico dei prossimi 7 giorni</h2>'+Array.from({length:7},(_,i)=>{let x=dateAdd(d,i),n=eventiGiorno(x).length;return row(dd(x),n+' impegni',bt('day:'+x,'Apri'))}).join('')
   if(t===1)return picker+`<h2>Tre priorità · ${focus.length}/3</h2><p>Seleziona i promemoria su cui concentrarti. Le priorità restano su questo dispositivo.</p>`+
   (pending.slice().sort((a,b)=>focus.includes(b.id)-focus.includes(a.id)).map(i=>row(i.n,i.d?dd(i.d):'Senza data',bt('priority:'+i.id,focus.includes(i.id)?'Togli':'Scegli',focus.includes(i.id)))).join('')||'<p>Nessun promemoria aperto.</p>')+bt('add','Nuovo promemoria')+
   '<h2>Scadenze entro 7 giorni</h2>'+(bills.map(i=>row(i.n,dd(i.d))).join('')||'<p>Nessuna scadenza imminente.</p>')
   if(t===2)return `<h2>Sessione di concentrazione</h2><p>Il timer continua se cambi pagina. Il tempo viene conteggiato sul dispositivo.</p>${select('minutes','Durata',timer.min,[5,10,15,20,25,30,45,50,60].map(n=>[n,n+' minuti']))}<div class="big" id="counter"></div><footer>${bt('run',timer.until?'Pausa':timer.left?'Riprendi':'Avvia',true)}${bt('reset','Azzera')}</footer><p id="log"></p>`
   if(t===3)return picker+field('when','Ora a Roma',when,'time','required')+select('zone','Confronta con',zone,['Asia/Bangkok','Europe/Madrid','Europe/Berlin','Europe/London','Asia/Tokyo','Asia/Dubai','America/New_York','Australia/Sydney'].map(z=>[z,z.split('/').pop().replace('_',' ')]))+world()+`<footer>${bt('now','Adesso')}</footer>`
   return picker+`<p style="white-space:pre-line">${esc(report)}</p><footer>${bt('copy','Copia piano',true)}${bt('say','Ascolta')}${bt('ics','Esporta impegni .ics')}</footer>`
  },
  tick(){
   if(timer.until&&timer.until<=Date.now()){
    const k=key+'.minutes.'+day();put(k,read(k,0)+timer.min);timer={min:timer.min};saveTimer();draw();msg('Sessione completata. Prenditi una pausa.')
   }
   if(!$('#counter'))return
   let seconds=timer.until?Math.ceil((timer.until-Date.now())/1000):(timer.left||timer.min*60)
   $('#counter').textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')
   $('#log').textContent='Oggi hai completato '+read(key+'.minutes.'+day(),0)+' minuti di concentrazione.'
  },
  stop(){if(window.speechSynthesis?.speaking)window.speechSynthesis.cancel()},
  action(k){
   const [a,b]=k.split(':')
   if(a==='change'){
    if(b==='from'||b==='to'){if(val('from')>=val('to'))return msg('La fine deve seguire l’inizio.');start=val('from');end=val('to')}
    if(b==='date')d=val(b);if(b==='size')size=num(b);if(b==='zone')zone=val(b);if(b==='when')when=val(b)
    if(b==='minutes'){if((timer.until||timer.left)&&!confirm('Azzerare la sessione per cambiare durata?'))return draw();timer={min:num(b)};saveTimer()}
   }
   if(a==='day')d=b
   if(a==='book'){
    const gap=snapshot().gaps[+b];if(!gap||gap[0]!==data.gaps[b][0]){draw();return msg('Agenda aggiornata, scegli di nuovo.')}
    close();formEvento(null,d);const f=document.querySelector('form[data-form="evento"]')
    f.elements.ora.value=hm(gap[0]);f.elements.fine.value=hm(gap[0]+size);f.elements.titolo.focus();return
   }
   if(a==='add'){close();formProm();return}
   if(a==='priority'){const s=new Set(data.focus);if(s.has(b))s.delete(b);else if(s.size===3)return msg('Puoi selezionare tre priorità.');else s.add(b);put(key+'.top.'+d,[...s])}
   if(a==='run'){if(timer.until){timer.left=Math.max(1,Math.ceil((timer.until-Date.now())/1000));delete timer.until}else timer.until=Date.now()+(timer.left||timer.min*60)*1000;saveTimer()}
   if(a==='reset'){timer={min:timer.min};saveTimer()}
   if(a==='now'){d=day();when=nowHM()}
   if(a==='copy')return copy(data.report)
   if(a==='say'){if(!window.speechSynthesis)return msg('Lettura vocale non disponibile.');speechSynthesis.cancel();const v=new SpeechSynthesisUtterance(data.report);v.lang='it-IT';speechSynthesis.speak(v);return}
   if(a==='ics')return cal('stelvio',data.events.map(x=>[d,x.titolo,x.ora,x.fine,x.id]))
   draw()
  }}
})

})();
