/* Pezzi comuni delle prove: accende un negozio vero su una porta libera, con un archivio nuovo. Nomi, codici e IBAN sono inventati. */
import { createHash } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const CODICE = "PROVAPROVA234567", FIRMA = "whsec_prova_finta", RADICE = join(import.meta.dir, "..");
export type Vaso = Record<string, string>;
let porta = 20000 + Math.floor(Math.random() * 30000), giro = 1; const accesi: any[] = [];

export async function accendi(marca: string, extra: Record<string, string> = {}) {
  const P = porta++, dati = mkdtempSync(join(tmpdir(), "negozio-")), H = `http://localhost:${P}`;
  const s = Bun.spawn(["bun", "server.ts"], { cwd: RADICE, env: { ...process.env, NODE_ENV: "test", MARCA: marca, DATA_DIR: dati, PORT: String(P), ATTIVAZIONE_HASH: createHash("sha256").update(CODICE).digest("hex"), ...extra }, stdout: "ignore", stderr: "pipe" }); accesi.push(s);
  for (let i = 0; i < 80; i++) { try { if ((await fetch(H + "/health")).ok) break; } catch {} await Bun.sleep(80); }
  const ip = `10.1.${giro++}.7`;
  /** una richiesta come la fa la pagina: con i biscotti del suo vaso */
  const chiama = async (metodo: string, via: string, corpo?: any, vaso: Vaso = {}, testate: Record<string, string> = {}) => {
    const r = await fetch(H + via, { method: metodo, redirect: "manual", headers: { "x-dama": "1", "x-real-ip": ip, ...(corpo && !(corpo instanceof Uint8Array) ? { "Content-Type": "application/json" } : {}), cookie: Object.entries(vaso).map(([k, v]) => `${k}=${v}`).join("; "), ...testate }, body: corpo === undefined ? undefined : corpo instanceof Uint8Array ? corpo : JSON.stringify(corpo) });
    for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(";")[0].split(/=(.*)/s); if (/Max-Age=0/.test(c)) delete vaso[k]; else vaso[k] = v; }
    const t = await r.text(); let j: any = null; try { j = JSON.parse(t); } catch {} return { s: r.status, j, t, h: r.headers };
  };
  return { H, chiama, spegni: () => s.kill() };
}
export const spegniTutti = () => { for (const s of accesi) s.kill(); };

export const DITTA = { annuncio: "", societa: { nome: "Prova Srl", piva: "01234567890", rea: "PR-1", indirizzo: "Via Prova 1, 20100 Milano", email: "clienti@prova.example", telefono: "0200000000", responsabile: "Prova Srl, Via Prova 1, Milano" }, spedizione: { attiva: true, costo: 590, gratisDa: 4900, tempi: "2-4 giorni", ritiro: true, ritiroDove: "Via Prova 1" }, pagamenti: { bonifico: true, intestatario: "Prova Srl", iban: "IT60X0542811101000000123456", contrassegno: true, contrassegnoCosto: 300 }, pedine: { attive: true, soglia: 10, valore: 500 }, social: {}, creaPrezzo: 890, cofanettoSconto: 10 };
export const CLIENTE = { nome: "Anna Prova", email: "anna@prova.example", telefono: "3331234567", indirizzo: "Via Roma 12", cap: "20121", citta: "Milano", prov: "mi", note: "" };
export const LEGGE = { inci: "SODIUM BICARBONATE, CITRIC ACID, PARFUM", pao: "12 mesi", paese: "Italia", cpnp: true, peso: "180 g", materiale: "Cotone", misure: "28 × 19 cm", avvertenze: "Tenere lontano dai bambini.", formaOk: true };
