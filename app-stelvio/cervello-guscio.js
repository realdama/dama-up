/* Stelvio senza rete: la stessa logica del server (agenda, promemoria, medicine, spesa, comandi in italiano)
   che gira sul telefono. Il codice tra le parentesi lo mette il server all'avvio, preso da server.ts. */
(()=>{"use strict";
const TZ="Europe/Rome",MIN=6e4,ORA=36e5,DAY=864e5,UID=()=>"io";
let CAMBI=[],zitto=0;
const ITEMS={get:id=>{const i=S.items.get(id);return i?Object.assign(i,{uid:"io"}):undefined},values:()=>[...S.items.values()].map(i=>Object.assign(i,{uid:"io"}))};
const randomBytes=n=>({toString:()=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>b.toString(16).padStart(2,"0")).join("")});
const segna=(p,b)=>{if(!zitto)CAMBI.push({p,b})};
function put(kind,id,data){const now=Date.now(),v=S.items.get(id),it={id,uid:"io",kind,data,seq:S.seq,del:0,created:v?v.created:now,updated:now,loc:1};S.items.set(id,it);segna("/api/salva",{kind,id,data});return it}
function drop(id){const it=S.items.get(id);if(!it||it.del)return null;const d=Object.assign({},it,{del:1,updated:Date.now()});S.items.delete(id);segna("/api/elimina",{id});return d}
const mine=id=>ITEMS.get(id),miei=()=>ITEMS.values(),all=k=>ITEMS.values().filter(i=>!i.del&&i.kind===k);
const imp=()=>Object.assign({nome:"",tono:"lei",bollettino:["08:00","20:00"],avvisoEventi:30},S.stato&&S.stato.impostazioni);
const salvaImp=i=>{if(!S.stato)S.stato={};S.stato.impostazioni=Object.assign({},S.stato.impostazioni,i);segna("/api/impostazioni",{nome:i.nome,tono:i.tono,bollettino:i.bollettino})};
const impApp=()=>({risparmio:true,budget:0,modello:"massimo"}),once=()=>false,avviso=()=>{},io=()=>S.stato&&S.stato.utente;
const statoAI=()=>({stato:"offline"}),STATI_AI={offline:"Dati letti dal telefono, senza rete"},spesaMese=()=>({usd:0,n:0}),fmtUsd=()=>"";
/*LOGICA*/
const segnaPresa=(med,day,ora,si)=>{zitto++;let r;try{r=segnaPresaBase(med,day,ora,si)}finally{zitto--}segna("/api/presa",{med,data:day,ora,presa:si});return r};
const presi=f=>{CAMBI=[];const r=f();const coda=CAMBI;CAMBI=[];return{r,coda}};
window.Cervello={
 nuovoId:k=>newId(k),
 /** Applica sul telefono una modifica e dice cosa mandare al server quando torna la rete. */
 esegui(path,b){const x=presi(()=>{switch(path){
  case"/api/salva":return[put(b.kind,b.id||newId(b.kind),clean(b.kind,b.data))];
  case"/api/fatto":return completa(String(b.id),b.fatto!==false);
  case"/api/presa":return segnaPresa(String(b.med),vDate(b.data,true),vTime(b.ora),b.presa!==false);
  case"/api/elimina":{const d=drop(String(b.id));if(!d)throw new Error("Elemento non trovato");return[d]}
  case"/api/spesa/pulisci":return all("spesa").filter(i=>i.data.fatto).map(i=>drop(i.id)).filter(Boolean);
  default:throw new Error("Per questo serve la rete")}});return{items:x.r,coda:x.coda}},
 /** Risponde a una frase senza rete: {testo, azioni, coda}. */
 rispondi(testo){const x=presi(()=>comandoLocale(String(testo||"").trim(),false));
  return x.r?{testo:x.r.testo,azioni:x.r.azioni,coda:x.coda}:{testo:T("Senza rete posso leggere e aggiornare agenda, promemoria, medicine, note, scadenze e spesa. Per il resto mi serve la connessione.","Senza rete posso leggere e aggiornare agenda, promemoria, medicine, note, scadenze e spesa. Per il resto mi serve la connessione."),azioni:[],coda:[]}},
 punto(){const b=bollettino("manuale");return{titolo:b.titolo,testo:b.testo,voce:b.voce}}
};
})();
