/* Dama Zampa: gli uffici degli agenti. La pagina è quella di tutte le app Dama (agenti.js), qui si collega a questa */
(()=>{
const capo=()=>(prof(me())||AUTH.user||{}).ruolo==='admin',mostra=()=>{const i=VIEWS.findIndex(v=>v[0]==='agenti');if(capo()&&i<0)VIEWS.splice(4,0,['agenti','Uffici']);else if(!capo()&&i>=0)VIEWS.splice(i,1)};
I.agenti='<path d="M5 12a7 7 0 0 1 14 0"/><rect x="3.500" y="12" width="4" height="6" rx="1.500"/><rect x="16.500" y="12" width="4" height="6" rx="1.500"/><path d="M18.500 18v1a2 2 0 0 1-2 2H13"/>';
DamaAgenti.avvia({immagini:'/agenti/',versione:'1',avviso:t=>toast(t),chiedi:(metodo,via,corpo)=>rpc('/api/agenti'+via,corpo,metodo)});
V.agenti=()=>head('Uffici','I tuoi agenti: tocca un ufficio per entrare, approvare e cambiare come lavora.')+'<dama-agenti></dama-agenti>';
const oggi=V.oggi;V.oggi=()=>{const h=oggi();return capo()?h.replace('<div class="scorc">','<dama-agenti-scheda></dama-agenti-scheda><div class="scorc">'):h};
// la pagina degli uffici si aggiorna da sola: quando arrivano dati nuovi non si ridisegna, così non si perde quello che si sta scrivendo
const tutto=render;render=function(){mostra();if(view()==='agenti'&&document.querySelector('#main dama-agenti')){applyTheme();navHtml();updBadge();setCloud(CL.state);return}return tutto.apply(this,arguments)};
const s=document.createElement('style');s.textContent=`html:not(#_){--agenti:#38c6f4}html[data-v=agenti]:not(#_){--sez:var(--agenti);--su-sez:var(--su-agenti,#0b1020)}dama-agenti-scheda{margin:0 0 18px}
dama-agenti,dama-agenti-scheda{--ag-testo:var(--testo);--ag-tenue:var(--testo2);--ag-carta:var(--piano);--ag-carta2:var(--piano2);--ag-campo:var(--piano2);--ag-bordo:var(--k);--ag-main:var(--main);--ag-su-main:var(--su-main);--ag-sole:var(--sole-b);--ag-su-sole:var(--su-sole);--ag-verde:var(--verde);--ag-rosso:var(--rosso);--ag-titoli:Bangers,"Barlow Semi Condensed",sans-serif;--ag-peso-titoli:400;--ag-corpo:Barlow,sans-serif}`;document.head.append(s);
if(AUTH.token)render();
})();
