// CloudEdge: telecamere Meari. Passa dal ponte Python con la libreria libera pycloudedge.
import { join } from "node:path";
import { attendi, DATI, env, Errore } from "./base";
import type { Comando, Disp } from "./tipi";
const PORTA = env.CE_PORTA || "18790", BASE = env.CE_API || `http://127.0.0.1:${PORTA}`;
export const CE_CARTELLA = join("/tmp", "dama-cloudedge");
let proc: any = null;
async function accendi() {
  if (env.CE_API || (proc && proc.exitCode == null)) return;
  proc = Bun.spawn([env.PYTHON || "python3", join(import.meta.dir, "cloudedge_ponte.py")], { env: { PATH: env.PATH!, HOME: env.HOME || "/root", CE_PORTA: PORTA, CE_CARTELLA, PYTHONUNBUFFERED: "1", ...(env.HTTPS_PROXY ? { HTTPS_PROXY: env.HTTPS_PROXY, REQUESTS_CA_BUNDLE: env.REQUESTS_CA_BUNDLE || "" } : {}) }, stdout: "inherit", stderr: "inherit" });
  for (let i = 0; i < 40; i++) { await attendi(250); try { await fetch(BASE, { method: "POST", signal: AbortSignal.timeout(800) }); return; } catch { if (proc.exitCode != null) break; } }
  throw new Errore("Il collegamento a CloudEdge non è partito.", 503);
}
export class CloudEdge {
  constructor(private c: { email: string; password: string; paese?: string }) {}
  private async via(p: string, d: any = {}, seconda = false): Promise<any> {
    await accendi();
    let r: Response;
    try { r = await fetch(BASE + p, { method: "POST", body: JSON.stringify(d), signal: AbortSignal.timeout(90_000) }); } catch { throw new Errore("CloudEdge non risponde in questo momento.", 502, { rete: true }); }
    const j: any = await r.json().catch(() => ({}));
    if (r.status === 409 && !seconda) { await this.accedi(); return this.via(p, d, true); }
    if (!r.ok) throw new Errore(j.errore || "CloudEdge ha dato un errore.", 502, { code: r.status });
    return j;
  }
  accedi = () => this.via("/accedi", { ...this.c, prefisso: "+39" }, true);
  elenco = async () => (await this.via("/dispositivi")).dispositivi as any[];
  comanda = (sn: string, codice: string, valore: any) => this.via("/comanda", { sn, codice, valore });
  diretta = (sn: string) => this.via("/diretta", { sn });
  ferma = (sn: string) => this.via("/ferma", { sn });
}
export function spegniCloudEdge() { try { proc?.kill(); } catch {} proc = null; }
const V: [string, string, string, boolean?][] = [["150", "rileva", "Avvisi di movimento"], ["106", "x:pir", "Sensore di presenza"], ["167", "faro", "Faro"], ["118", "privacy", "Telecamera in riposo"], ["103", "x:led", "Luce di stato", true]];
export function descriviCE(d: any): Disp {
  const iot = d.iot || {}, comandi: Comando[] = [], s: any = {}, mappa: any = { sn: d.sn, cod: {} };
  for (const [c, k, n, extra] of V) if (c in iot) { mappa.cod[k] = c; comandi.push({ k, t: "interruttore", n, extra: !!extra }); s[k] = Number(iot[c]) > 0; }
  if (iot["154"] != null) s.batteria = Number(iot["154"]);
  return { id: "cloudedge:" + d.sn, servizio: "cloudedge", rif: d.sn, nome: d.nome || "Telecamera", marca: "CloudEdge", tipo: /bell|doorbell|citofon/i.test(`${d.tipo} ${d.nome}`) ? "citofono" : "telecamera", online: !!d.online, stato: s, comandi, mappa };
}
