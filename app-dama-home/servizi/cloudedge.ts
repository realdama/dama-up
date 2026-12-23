// CloudEdge: telecamere Meari. Passa dal ponte Python con la libreria libera pycloudedge.
import { join } from "node:path";
import { attendi, env, Errore } from "./base";
import type { Comando, Disp } from "./tipi";
let quanti = 0;
export class CloudEdge {
  private proc: any = null; private porta = 0; private nasce: Promise<void> | null = null;
  readonly cartella = join("/tmp", "dama-cloudedge", `${process.pid}-${++quanti}`);
  get base() { return env.CE_API || `http://127.0.0.1:${this.porta}`; }
  private accendi() {
    if (env.CE_API || (this.proc && this.proc.exitCode == null && !this.nasce)) return Promise.resolve();
    return (this.nasce ??= (async () => {
      const s = Bun.serve({ port: 0, fetch: () => new Response("") }); this.porta = s.port!; s.stop(true); // una porta libera
      this.proc = Bun.spawn([env.PYTHON || "python3", join(import.meta.dir, "cloudedge_ponte.py")], { env: { PATH: env.PATH!, HOME: env.HOME || "/root", CE_PORTA: String(this.porta), CE_CARTELLA: this.cartella, PYTHONUNBUFFERED: "1", ...(env.HTTPS_PROXY ? { HTTPS_PROXY: env.HTTPS_PROXY, REQUESTS_CA_BUNDLE: env.REQUESTS_CA_BUNDLE || "" } : {}) }, stdout: "inherit", stderr: "inherit" });
      for (let i = 0; i < 40; i++) { await attendi(250); try { await fetch(this.base, { method: "POST", signal: AbortSignal.timeout(800) }); return; } catch { if (this.proc.exitCode != null) break; } }
      throw new Errore("Il collegamento a CloudEdge non è partito.", 503);
    })().finally(() => { this.nasce = null; }));
  }
  spegni() { try { this.proc?.kill(); } catch {} this.proc = null; }
  constructor(private c: { email: string; password: string; paese?: string }) {}
  private async via(p: string, d: any = {}, seconda = false): Promise<any> {
    await this.accendi();
    let r: Response;
    try { r = await fetch(this.base + p, { method: "POST", body: JSON.stringify(d), signal: AbortSignal.timeout(90_000) }); } catch { throw new Errore("CloudEdge non risponde in questo momento.", 502, { rete: true }); }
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
const V: [string, string, string, boolean?][] = [["150", "rileva", "Avvisi di movimento"], ["106", "x:pir", "Sensore di presenza"], ["167", "faro", "Faro"], ["118", "privacy", "Telecamera in riposo"], ["103", "x:led", "Luce di stato", true]];
export function descriviCE(d: any): Disp {
  const iot = d.iot || {}, comandi: Comando[] = [], s: any = {}, mappa: any = { sn: d.sn, cod: {} };
  for (const [c, k, n, extra] of V) if (c in iot) { mappa.cod[k] = c; comandi.push({ k, t: "interruttore", n, extra: !!extra }); s[k] = Number(iot[c]) > 0; }
  if (iot["154"] != null) s.batteria = Number(iot["154"]);
  return { id: "cloudedge:" + d.sn, servizio: "cloudedge", rif: d.sn, nome: d.nome || "Telecamera", marca: "CloudEdge", tipo: /bell|doorbell|citofon/i.test(`${d.tipo} ${d.nome}`) ? "citofono" : "telecamera", online: !!d.online, stato: s, comandi, mappa };
}
