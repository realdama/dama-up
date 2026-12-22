// Report condiviso tra i dispositivi dello stesso negozio. Nessuna chiamata a servizi esterni.
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";

export const INTERVAL = 12 * 60 * 60 * 1000;
const KEY = "zampa_maintenance_v1";
type Report = {
  at: number; version: string; brand: boolean; backup: boolean;
  storage: boolean; optimized: boolean; messages: number | null;
};
type System = {
  db: any; get: (k: string) => string | undefined; set: (k: string, value: string) => void;
  version: string; assets: string; manifest: string; html: string; backups: string;
  day: (d: number) => string; publish: () => void;
};

export function checkArtwork(s: Pick<System, "assets"|"manifest"|"html">) {
  try {
    const m = JSON.parse(s.manifest);
    if (m.name !== "Dama Zampa" || m.short_name !== m.name || !s.html.includes("<title>Dama Zampa</title>")) return false;
    const valid = (name: string, size?: number) => {
      const buf = readFileSync(join(s.assets, name));
      if (!size) return buf.toString("ascii",0,4)==="RIFF" && buf.toString("ascii",8,12)==="WEBP" && buf.readUInt32LE(4)+8 === buf.length;
      return buf.toString("hex",0,8)==="89504e470d0a1a0a" && buf.readUInt32BE(16)===size && buf.readUInt32BE(20)===size && buf.toString("ascii",buf.length-8,buf.length-4)==="IEND";
    };
    for (const [file,n] of [["zampa-icon-192.png",192],["zampa-icon-512.png",512],["zampa-icon-maskable-512.png",512]] as const) {
      if (!m.icons.some((i:any) => i.src.split("?")[0]==="/public/"+file && i.sizes===n+"x"+n && i.purpose===(file.includes("maskable")?"maskable":"any")) || !valid(file,n)) return false;
    }
    return valid("zampa-logo.webp") && valid("zampa-addestramento.webp") &&
      valid("zampa-apple-touch-icon.png",180) && valid("zampa-favicon.png",64) &&
      valid("zampa-badge.png",96) && s.html.includes("zampa-logo.webp") && s.html.includes("zampa-apple-touch-icon.png");
  } catch { return false; }
}

export function maintenance(s: System) {
  let reports: Report[]=[];
  try {
    const saved=JSON.parse(s.get(KEY)||"[]");
    if(Array.isArray(saved)) reports=saved.filter(r=>Number.isSafeInteger(r?.at)&&r.at>0).slice(0,14);
  } catch { /* Nessun report leggibile. Si riparte dal controllo corrente. */ }
  function tick(now=Date.now()) {
    const last=reports[0];
    // dopo un aggiornamento si ricontrolla subito un avviso sul nome o sulle grafiche
    if(last && now>=last.at && now-last.at<INTERVAL && (last.brand || last.version===s.version)) return last.at+INTERVAL-now;
    const r:Report={at:now,version:s.version,brand:checkArtwork(s),storage:false,backup:false,optimized:false,messages:null};
    try {
      // Il testo dei messaggi non viene caricato né archiviato nel report.
      const o=s.db.query("SELECT COUNT(*) AS n FROM docs WHERE c='chat' AND del=0 AND ts>? AND ts<=?").get(now-INTERVAL,now);
      r.messages=Number(o.n); r.storage=true;
    } catch { console.warn("Controllo periodico: dati non disponibili"); }
    try { s.db.exec("PRAGMA optimize"); r.optimized=true; } catch { console.warn("Controllo periodico: ottimizzazione rinviata"); }
    for (const t of [now,now-INTERVAL*2]) {
      try {
        const f=statSync(join(s.backups,"grooming-"+s.day(t)+".sqlite"));
        if(f.isFile() && f.size>0 && now-f.mtimeMs<30*3600000){ r.backup=true; break; }
      } catch { /* Il backup di oggi potrebbe essere ancora in attesa. */ }
    }
    reports=[r,...reports].slice(0,14);
    try { s.set(KEY,JSON.stringify(reports)); } catch {
      r.storage=false; console.warn("Controllo periodico disponibile solo in memoria");
    }
    s.publish();
    return INTERVAL;
  }
  function run() {
    let ms=5*60000;
    try { ms=tick(); } catch { console.warn("Controllo periodico rinviato"); }
    setTimeout(run,Math.max(1000,ms));
  }
  return {run,tick,updates:(seen:unknown)=>reports.length && reports[0].at!==seen?reports:undefined};
}
