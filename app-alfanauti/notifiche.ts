// Notifiche sul telefono (Web Push: RFC 8291 per la cifratura, RFC 8292 per VAPID) senza librerie esterne.
// La chiave VAPID nasce al primo avvio e resta nel database sul volume: mai nel deposito né nelle variabili.
import { createECDH, createCipheriv, createPrivateKey, generateKeyPairSync, hkdfSync, randomBytes, sign } from "node:crypto";
import type { Database } from "bun:sqlite";

const b64u = (b: Uint8Array) => Buffer.from(b).toString("base64url");
const da64 = (s: string) => Buffer.from(String(s || ""), "base64url");
const txt = (s: string) => Buffer.from(s, "utf8");
// solo i servizi di notifica dei browser: niente richieste del server verso indirizzi scelti da chi si iscrive
const SERVIZI = /^https:\/\/([a-z0-9-]+\.)*(fcm\.googleapis\.com|android\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)\//i;

export type Avviso = { titolo: string; testo?: string; url?: string; tag?: string };

// cifratura aes128gcm del contenuto per un solo telefono (RFC 8291, un solo blocco)
export function cifra(chiaro: Uint8Array, p256dh: Uint8Array, auth: Uint8Array, e = createECDH("prime256v1"), sale: Uint8Array = randomBytes(16)) {
  try { e.getPublicKey(); } catch { e.generateKeys(); }
  const mia = e.getPublicKey(), comune = e.computeSecret(p256dh);
  const ikm = Buffer.from(hkdfSync("sha256", comune, auth, Buffer.concat([txt("WebPush: info\x00"), p256dh, mia]), 32));
  const cek = Buffer.from(hkdfSync("sha256", ikm, sale, txt("Content-Encoding: aes128gcm\x00"), 16));
  const nonce = Buffer.from(hkdfSync("sha256", ikm, sale, txt("Content-Encoding: nonce\x00"), 12));
  const c = createCipheriv("aes-128-gcm", cek, nonce), corpo = Buffer.concat([c.update(Buffer.concat([chiaro, Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const testa = Buffer.alloc(21); Buffer.from(sale).copy(testa, 0); testa.writeUInt32BE(4096, 16); testa[20] = mia.length;
  return Buffer.concat([testa, mia, corpo]);
}

export function notifiche(db: Database, metaGet: (k: string) => string | undefined, metaSet: (k: string, v: string) => void, sito: () => string) {
  db.exec("CREATE TABLE IF NOT EXISTS push(endpoint TEXT PRIMARY KEY, utente TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, creato INTEGER NOT NULL, errori INTEGER NOT NULL DEFAULT 0)");
  db.exec("CREATE INDEX IF NOT EXISTS push_utente ON push(utente)");
  // h = accesso a cui è legata l'iscrizione: chi esce o viene scollegato non riceve più niente su quel telefono
  if (!(db.query("PRAGMA table_info(push)").all() as any[]).some((c) => c.name === "h")) db.exec("ALTER TABLE push ADD COLUMN h TEXT NOT NULL DEFAULT ''");
  let salvata = metaGet("vapid-v1");
  if (!salvata) { const { privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" }); salvata = JSON.stringify(privateKey.export({ format: "jwk" })); metaSet("vapid-v1", salvata); }
  const jwk = JSON.parse(salvata), privata = createPrivateKey({ key: jwk, format: "jwk" });
  const chiave = b64u(Buffer.concat([Buffer.from([4]), da64(jwk.x), da64(jwk.y)]));
  const prova = !Bun.env.RAILWAY_PUBLIC_DOMAIN && Bun.env.PUSH_PROVA ? String(Bun.env.PUSH_PROVA) : ""; // solo nelle prove in locale
  const valido = (u: string) => SERVIZI.test(u) || (!!prova && u.startsWith(prova));
  const firme = new Map<string, { t: string; fino: number }>();
  const firma = (aud: string) => {
    const g = firme.get(aud); if (g && g.fino > Date.now()) return g.t;
    const parte = (o: any) => b64u(txt(JSON.stringify(o))), h = parte({ typ: "JWT", alg: "ES256" }), p = parte({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: sito() });
    const t = `${h}.${p}.${b64u(sign("sha256", txt(h + "." + p), { key: privata, dsaEncoding: "ieee-p1363" }))}`;
    firme.set(aud, { t, fino: Date.now() + 6 * 3600_000 }); return t;
  };
  const via = db.prepare("DELETE FROM push WHERE endpoint=?"), male = db.prepare("UPDATE push SET errori=errori+1 WHERE endpoint=?"), bene = db.prepare("UPDATE push SET errori=0 WHERE endpoint=?");
  const stat = { mandate: 0, fallite: 0 };

  async function una(s: any, corpo: Uint8Array) {
    try {
      const r = await fetch(s.endpoint, { method: "POST", body: cifra(corpo, da64(s.p256dh), da64(s.auth)), signal: AbortSignal.timeout(10000),
        headers: { TTL: "86400", Urgency: "normal", "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", Authorization: `vapid t=${firma(new URL(s.endpoint).origin)}, k=${chiave}` } });
      if (r.ok) { bene.run(s.endpoint); stat.mandate++; return true; }
      stat.fallite++; if (r.status === 404 || r.status === 410 || s.errori >= 4) via.run(s.endpoint); else male.run(s.endpoint); // telefono disiscritto o che non risponde più
    } catch { stat.fallite++; male.run(s.endpoint); }
    return false;
  }
  // manda in sottofondo: chi salva una tappa non aspetta i telefoni
  function a(utenti: string[], av: Avviso) {
    const lista = [...new Set(utenti)].filter(Boolean); if (!lista.length) return Promise.resolve(0);
    const subs = db.query(`SELECT * FROM push WHERE utente IN (${lista.map(() => "?").join(",")})`).all(...lista) as any[];
    if (!subs.length) return Promise.resolve(0);
    const corpo = txt(JSON.stringify({ t: av.titolo.slice(0, 90), b: String(av.testo || "").replace(/\s+/g, " ").slice(0, 180), u: av.url || "/", g: av.tag || "" }));
    return (async () => { let n = 0; for (let i = 0; i < subs.length; i += 10) n += (await Promise.all(subs.slice(i, i + 10).map((s) => una(s, corpo)))).filter(Boolean).length; return n; })();
  }
  return {
    chiave, stat,
    conta: () => (db.query("SELECT COUNT(*) AS n FROM push").get() as any).n as number,
    iscrivi(utente: string, b: any, h = "") {
      const e = String(b?.endpoint || ""), p = da64(b?.keys?.p256dh), k = da64(b?.keys?.auth);
      if (e.length > 900 || !valido(e)) throw new Error("Questo browser non è supportato per le notifiche");
      if (p.length !== 65 || p[0] !== 4 || k.length !== 16) throw new Error("Iscrizione non valida");
      db.run("INSERT OR REPLACE INTO push(endpoint,utente,p256dh,auth,creato,errori,h) VALUES(?,?,?,?,?,0,?)", e, utente, b64u(p), b64u(k), Date.now(), h);
      const tutte = db.query("SELECT endpoint FROM push WHERE utente=? ORDER BY creato DESC").all(utente) as any[];
      for (const x of tutte.slice(8)) via.run(x.endpoint); // al massimo 8 telefoni o browser per persona
    },
    togli(utente: string, endpoint: string) { db.run("DELETE FROM push WHERE utente=? AND endpoint=?", utente, String(endpoint || "")); },
    chiudi(h: string) { if (h) db.run("DELETE FROM push WHERE h=?", h); },
    cancella(utente: string) { db.run("DELETE FROM push WHERE utente=?", utente); },
    ha: (utente: string) => !!db.query("SELECT 1 FROM push WHERE utente=? LIMIT 1").get(utente),
    a,
    tutti(av: Avviso, filtro: (utente: string) => boolean = () => true) { const u = (db.query("SELECT DISTINCT utente FROM push").all() as any[]).map((x) => x.utente).filter(filtro); return a(u, av); },
  };
}
