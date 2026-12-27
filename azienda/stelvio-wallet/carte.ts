// Wallet, lato server. Le carte stanno nella cassetta, come il resto; qui ci sono solo le due cose delicate: il numero completo delle carte di pagamento e le foto dei documenti.
// Arrivano già chiuse dal telefono (AES-GCM). Il server non conosce il PIN e non le può leggere: custodisce la sua «mezza chiave» e la dà solo a chi prova di avere il PIN, con pochi tentativi.
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MIN = 60_000, PESO = 900_000, QUANTE = 400;
class No extends Error { stato: number; altro: any; constructor(m: string, stato = 400, altro: any = {}) { super(m); this.stato = stato; this.altro = altro; } }
const esa = (x: any, n: number) => typeof x === "string" && x.length === n && /^[a-f0-9]+$/.test(x);
const chiuso = (x: any) => typeof x === "string" && x.length >= 40 && x.length <= 400 && /^[A-Za-z0-9+/=.]+$/.test(x);
const sha = (x: string) => createHash("sha256").update(x).digest();

export function carte(C: { db: any; cartella: string; ora?: () => number }) {
  const { db } = C, ora = C.ora || Date.now;
  db.exec(`CREATE TABLE IF NOT EXISTS carte_cassaforte(uid TEXT PRIMARY KEY, sale TEXT NOT NULL, giri INTEGER NOT NULL, prova TEXT NOT NULL, seme TEXT NOT NULL, chiusa TEXT, errori INTEGER NOT NULL DEFAULT 0, fino INTEGER NOT NULL DEFAULT 0, agg INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS carte_foto(id TEXT PRIMARY KEY, uid TEXT NOT NULL, dati BLOB NOT NULL, ts INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS carte_foto_uid ON carte_foto(uid);`);
  // sta fuori dall'archivio: chi avesse solo una copia dei dati non può provare i PIN
  const file = join(C.cartella, "wallet.chiave"); if (!existsSync(file)) writeFileSync(file, randomBytes(32).toString("hex"), { mode: 0o600, flag: "wx" });
  const segreto = Buffer.from(readFileSync(file, "utf8").trim(), "hex"); if (segreto.length !== 32) throw new Error("wallet.chiave non è valida");

  const riga = (uid: string) => db.query("SELECT * FROM carte_cassaforte WHERE uid=?").get(uid) as any;
  const mezza = (r: any) => createHmac("sha256", segreto).update(`wallet:${r.uid}:${r.seme}`).digest("base64");
  const attesa = (ms: number) => { const m = Math.ceil(ms / MIN); return m < 2 ? "un minuto" : m < 60 ? `${m} minuti` : m < 90 ? "un’ora" : `${Math.round(m / 60)} ore`; };
  function verifica(uid: string, prova: any) {
    const r = riga(uid); if (!r) throw new No("Il PIN del Wallet non c’è ancora", 404); const t = ora();
    if (r.fino > t) throw new No(`Troppi tentativi: riprova tra ${attesa(r.fino - t)}`, 429, { aspetta: r.fino - t });
    if (!esa(prova, 64) || !timingSafeEqual(Buffer.from(r.prova, "hex"), sha(prova))) {
      const e = r.errori + 1, resta = 5 - (e % 5), fermo = e % 5 ? 0 : (e <= 5 ? 15 : e <= 10 ? 60 : 1440) * MIN;
      db.query("UPDATE carte_cassaforte SET errori=?, fino=? WHERE uid=?").run(e, fermo ? t + fermo : 0, uid);
      throw new No(fermo ? `Troppi tentativi: riprova tra ${attesa(fermo)}` : `PIN sbagliato: ${resta === 1 ? "ti resta un tentativo" : `ti restano ${resta} tentativi`}`, fermo ? 429 : 403, fermo ? { aspetta: fermo } : { resta });
    }
    if (r.errori || r.fino) db.query("UPDATE carte_cassaforte SET errori=0, fino=0 WHERE uid=?").run(uid); return r;
  }
  const nuovi = (b: any, k: string) => { if (typeof b.sale !== "string" || !/^[A-Za-z0-9+/=]{20,60}$/.test(b.sale) || !Number.isInteger(b.giri) || b.giri < 100_000 || b.giri > 5_000_000 || !esa(b[k], 64)) throw new No("Dati non validi"); };

  return {
    /** via: "", "crea", "chiudi", "apri", "cambia", "azzera", "foto/<32>", "foto/<32>/via" */
    api(uid: string, via: string, metodo: string, b: any): any {
      const f = /^foto\/([a-f0-9]{32})(\/via)?$/.exec(via);
      if (f) {
        const v = db.query("SELECT uid FROM carte_foto WHERE id=?").get(f[1]) as any; if (v && v.uid !== uid) throw new No("Foto non trovata", 404);
        if (metodo === "GET" && !f[2]) { const r = v && (db.query("SELECT dati FROM carte_foto WHERE id=?").get(f[1]) as any); if (!r) throw new No("Foto non trovata", 404); return new Uint8Array(r.dati); }
        if (metodo !== "POST") throw new No("Non trovato", 404); if (f[2]) { db.query("DELETE FROM carte_foto WHERE id=? AND uid=?").run(f[1], uid); return { ok: true }; }
        if (!(b instanceof Uint8Array) || b.length < 40 || b.length > PESO) throw new No("Foto troppo pesante", 413); if (!riga(uid)) throw new No("Prima scegli il PIN del Wallet", 409);
        if (!v && (db.query("SELECT COUNT(*) n FROM carte_foto WHERE uid=?").get(uid) as any).n >= QUANTE) throw new No("Hai raggiunto il massimo di foto: toglierne qualcuna fa posto", 507);
        db.query("INSERT INTO carte_foto(id,uid,dati,ts) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET dati=excluded.dati, ts=excluded.ts").run(f[1], uid, b, ora()); return { ok: true };
      }
      if (metodo === "GET" && !via) { const r = riga(uid); return { cassaforte: r?.chiusa ? { sale: r.sale, giri: r.giri, aspetta: Math.max(0, r.fino - ora()) } : null }; }
      if (metodo !== "POST") throw new No("Non trovato", 404); b ||= {};
      if (via === "crea") {
        nuovi(b, "prova"); if (riga(uid)?.chiusa) throw new No("Il PIN del Wallet c’è già: usa quello", 409);
        db.query("INSERT INTO carte_cassaforte(uid,sale,giri,prova,seme,agg) VALUES(?,?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET sale=excluded.sale,giri=excluded.giri,prova=excluded.prova,seme=excluded.seme,chiusa=NULL,errori=0,fino=0,agg=excluded.agg").run(uid, b.sale, b.giri, sha(b.prova).toString("hex"), randomBytes(16).toString("hex"), ora());
        return { mezza: mezza(riga(uid)) };
      }
      if (via === "chiudi") { const r = verifica(uid, b.prova); if (r.chiusa) throw new No("Il PIN del Wallet c’è già: usa quello", 409); if (!chiuso(b.chiusa)) throw new No("Dati non validi"); db.query("UPDATE carte_cassaforte SET chiusa=?, agg=? WHERE uid=?").run(b.chiusa, ora(), uid); return { ok: true }; }
      if (via === "apri") { const r = verifica(uid, b.prova); if (!r.chiusa) throw new No("Il PIN del Wallet non c’è ancora", 404); return { mezza: mezza(r), chiusa: r.chiusa }; }
      if (via === "cambia") { nuovi(b, "nuova"); if (!chiuso(b.chiusa)) throw new No("Dati non validi"); const r = verifica(uid, b.prova); if (!r.chiusa) throw new No("Il PIN del Wallet non c’è ancora", 404); db.query("UPDATE carte_cassaforte SET sale=?, giri=?, prova=?, chiusa=?, agg=? WHERE uid=?").run(b.sale, b.giri, sha(b.nuova).toString("hex"), b.chiusa, ora(), uid); return { ok: true }; }
      if (via === "azzera") { this.dimentica(uid); return { ok: true }; }
      throw new No("Non trovato", 404);
    },
    dimentica(uid: string) { db.query("DELETE FROM carte_cassaforte WHERE uid=?").run(uid); db.query("DELETE FROM carte_foto WHERE uid=?").run(uid); },
    /** per la copia di ogni notte: roba chiusa, senza la mezza chiave non serve a niente */
    esporta: (uid?: string) => (uid ? db.query("SELECT uid,sale,giri,chiusa,seme FROM carte_cassaforte WHERE uid=?").all(uid) : db.query("SELECT uid,sale,giri,chiusa,seme FROM carte_cassaforte").all()) as any[],
    conta: () => ({ cassaforte: (db.query("SELECT COUNT(*) n FROM carte_cassaforte WHERE chiusa IS NOT NULL").get() as any).n as number, foto: (db.query("SELECT COUNT(*) n FROM carte_foto").get() as any).n as number }),
  };
}
