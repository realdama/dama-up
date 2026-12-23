// Ponte di casa: un piccolo programma su un computer acceso in casa comanda Fire TV, Chromecast, Google TV e Apple TV.
// Questi apparecchi rispondono solo dalla rete Wi-Fi di casa: il ponte chiama il server, mai il contrario.
import { Errore, nuovoId } from "./base";
import type { Comando, Disp } from "./tipi";
export type Trovato = { rif: string; genere: string; nome: string; modello: string; online: boolean; abbinato: boolean; stato: any; app: { v: string; n: string }[] };
const GENERI: Record<string, string> = { firetv: "Fire TV", cast: "Google Cast", googletv: "Google TV", appletv: "Apple TV", homepod: "HomePod" };
export const nomeGenere = (g: string) => GENERI[g] || "TV";
const testo = (x: any, n = 80) => String(x ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
export class Ponte {
  visto = 0; trovati: Trovato[] = []; versione = "";
  private coda: any[] = []; private attese = new Map<string, { ok: (x: any) => void; no: (e: any) => void; t: any }>(); private sveglia: (() => void) | null = null;
  constructor(private nuovo: () => void) {}
  get vivo() { return Date.now() - this.visto < 75_000; }
  /** Il ponte chiama qui di continuo: porta le novità e aspetta i comandi (al massimo 20 secondi). */
  async giro(b: any) {
    const era = this.vivo; this.visto = Date.now(); this.versione = testo(b.versione, 10);
    if (Array.isArray(b.dispositivi)) {
      const prima = JSON.stringify(this.trovati);
      this.trovati = b.dispositivi.slice(0, 40).filter((d: any) => GENERI[d?.genere] && /^[\w:.-]{4,80}$/.test(d.rif || "")).map((d: any) => ({ rif: d.rif, genere: d.genere, nome: testo(d.nome, 60) || nomeGenere(d.genere), modello: testo(d.modello, 60), online: !!d.online, abbinato: !!d.abbinato, stato: { acceso: d.stato?.acceso == null ? undefined : !!d.stato.acceso, volume: Number.isFinite(d.stato?.volume) ? Math.max(0, Math.min(100, Math.round(d.stato.volume))) : undefined, muto: d.stato?.muto == null ? undefined : !!d.stato.muto, titolo: testo(d.stato?.titolo, 120) || undefined, adesso: testo(d.stato?.adesso, 60) || undefined }, app: (Array.isArray(d.app) ? d.app : []).slice(0, 40).filter((a: any) => a?.v && a?.n).map((a: any) => ({ v: testo(a.v, 200), n: testo(a.n, 40) })) }));
      if (prima !== JSON.stringify(this.trovati) || !era) this.nuovo();
    }
    for (const e of Array.isArray(b.esiti) ? b.esiti.slice(0, 50) : []) { const a = this.attese.get(e.id); if (!a) continue; this.attese.delete(e.id); clearTimeout(a.t); e.ok ? a.ok(e.dati ?? {}) : a.no(new Errore(testo(e.errore, 200) || "L'apparecchio non ha risposto.", 409)); }
    if (!this.coda.length && !b.subito) await new Promise<void>((r) => { const t = setTimeout(r, 20_000); this.sveglia = () => { clearTimeout(t); r(); }; });
    this.sveglia = null; this.visto = Date.now();
    return { comandi: this.coda.splice(0, 20) };
  }
  comanda(rif: string, k: string, v: any, ms = 14_000): Promise<any> {
    if (!this.vivo) throw new Errore("Il ponte di casa è spento: accendi il computer dove l'hai messo.", 409);
    return new Promise((ok, no) => { const id = nuovoId(); this.attese.set(id, { ok, no, t: setTimeout(() => { this.attese.delete(id); no(new Errore("L'apparecchio non ha risposto in tempo.", 409)); }, ms) }); this.coda.push({ id, rif, k, v }); this.sveglia?.(); });
  }
  elenco() { if (!this.vivo) throw new Errore("Il ponte di casa è spento: accendi il computer dove l'hai messo.", 409, { rete: true }); return this.trovati; }
}
const TASTI = [["su", "Su"], ["giu", "Giù"], ["sinistra", "Sinistra"], ["destra", "Destra"], ["ok", "OK"], ["indietro", "Indietro"], ["home", "Home"], ["menu", "Menu"]].map(([v, n]) => ({ v, n }));
export function descriviPonte(t: Trovato, conto: string): Disp {
  const c: Comando[] = [], s: any = { acceso: t.stato.acceso, "x:volume": t.stato.volume, "x:muto": t.stato.muto, titolo: t.stato.titolo, adesso: t.stato.adesso }, radio = t.genere === "homepod";
  if (t.genere !== "homepod") c.push({ k: "acceso", t: "interruttore", n: "Accensione" });
  if (t.stato.volume != null) c.push({ k: "x:volume", t: "cursore", n: "Volume", min: 0, max: 100, step: 1 });
  if (t.stato.muto != null) c.push({ k: "x:muto", t: "interruttore", n: "Muto" });
  if (!["cast", "homepod"].includes(t.genere)) c.push({ k: "x:tasto", t: "pulsanti", n: "Telecomando", opz: TASTI, stile: "telecomando" });
  if (["googletv", "appletv"].includes(t.genere) && t.stato.volume == null) c.push({ k: "x:suono", t: "pulsanti", n: "Volume", opz: [{ v: "meno", n: "Abbassa" }, { v: "piu", n: "Alza" }] });
  c.push({ k: "x:media", t: "pulsanti", n: "Riproduzione", opz: [{ v: "indietro", n: "Indietro" }, { v: "play", n: "Avvia" }, { v: "pause", n: "Pausa" }, { v: "avanti", n: "Avanti" }] });
  if (t.app.length) c.push({ k: "x:app", t: "pulsanti", n: "Apri un'app", opz: t.app, stile: "app" });
  for (const k of Object.keys(s)) if (s[k] === undefined) delete s[k];
  return { id: `${conto}:${t.rif}`, servizio: conto, rif: t.rif, nome: t.nome, marca: nomeGenere(t.genere), tipo: radio ? "altoparlante" : "tv", online: t.online, stato: s, comandi: c, mappa: { g: t.genere } };
}
