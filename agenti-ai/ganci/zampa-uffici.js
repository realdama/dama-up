/* Dama Zampa: gli uffici degli agenti. La pagina è quella di tutte le app Dama (agenti.js), qui si collega a questa: la chiama index.html prima di partire */
window.Uffici={prepara({VIEWS,V,I,capo,head,rpc,toast}){
I.agenti='<path d="M5 12a7 7 0 0 1 14 0"/><rect x="3.5" y="12" width="4" height="6" rx="1.500"/><rect x="16.5" y="12" width="4" height="6" rx="1.500"/><path d="M18.5 18v1a2 2 0 0 1-2 2H13"/>';
DamaAgenti.avvia({immagini:'/agenti/',versione:'1',avviso:t=>toast(t),chiedi:(metodo,via,corpo)=>rpc('/api/agenti'+via,corpo,metodo)});
V.agenti=()=>head('Uffici','I tuoi agenti: tocca un ufficio per entrare, approvare e cambiare come lavora.')+'<dama-agenti></dama-agenti>';
const oggi=V.oggi;V.oggi=()=>{const h=oggi();return capo()?h.replace('<div class="scorc">','<dama-agenti-scheda></dama-agenti-scheda><div class="scorc">'):h};
// la voce del menu la vede solo chi amministra
this.menu=()=>{const i=VIEWS.findIndex(v=>v[0]==='agenti');if(capo()&&i<0)VIEWS.splice(4,0,['agenti','Uffici']);else if(!capo()&&i>=0)VIEWS.splice(i,1)};
const s=document.createElement('style');s.textContent=`html:not(#_){--agenti:#38c6f4}html[data-v=agenti]:not(#_){--sez:var(--agenti);--su-sez:var(--su-agenti,#0b1020)}dama-agenti-scheda{display:block;margin:18px 0}
dama-agenti,dama-agenti-scheda{--ag-cima:14px;--ag-fondo:28px;--ag-testo:var(--testo);--ag-tenue:var(--testo2);--ag-carta:var(--piano);--ag-carta2:var(--piano2);--ag-campo:var(--piano2);--ag-bordo:var(--k);--ag-main:var(--main);--ag-su-main:var(--su-main);--ag-sole:var(--sole-b);--ag-su-sole:var(--su-sole);--ag-verde:var(--verde);--ag-rosso:var(--rosso);--ag-titoli:Bangers,"Barlow Semi Condensed",sans-serif;--ag-peso-titoli:400;--ag-corpo:Barlow,sans-serif}`;document.head.append(s);
},menu(){}};
