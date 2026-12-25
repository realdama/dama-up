// Cassetta degli attrezzi, lato server: righe piccole in SQLite, con numero di sequenza. Vale per tutte le app Dama.
/** attrezzi: "p" personale · "c" in comune, tutti modificano · "a" in comune, modifica solo chi l'ha scritto (o chi amministra) */
export function cassetta(db: any, attrezzi: Record<string, "p" | "c" | "a">) {
  db.exec(`CREATE TABLE IF NOT EXISTS cassetta(id TEXT PRIMARY KEY, spazio TEXT NOT NULL, tool TEXT NOT NULL, dati TEXT NOT NULL, seq INTEGER NOT NULL, del INTEGER NOT NULL DEFAULT 0, uid TEXT NOT NULL, da TEXT, ts INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS cassetta_seq ON cassetta(seq);`);
  const A: Record<string, string> = { ...attrezzi, d10: "p" };
  let seq = (db.query("SELECT COALESCE(MAX(seq),0) n FROM cassetta").get() as any).n as number;
  type U = { id: string; nome: string; capo: boolean };
  return {
    leggi(u: U, da: number) {
      const r = db.query("SELECT * FROM cassetta WHERE seq>? AND (spazio='tutti' OR spazio=?) ORDER BY seq LIMIT 4000").all(Math.max(0, da | 0), u.id) as any[];
      return { seq: r.length === 4000 ? r[3999].seq : seq, righe: r.map((x) => ({ id: x.id, tool: x.tool, dati: JSON.parse(x.dati), del: !!x.del, da: x.spazio === "tutti" ? x.da : "", ts: x.ts, mio: A[x.tool] !== "a" || x.uid === u.id, ...(x.spazio === "tutti" && { chi: x.uid }) })) }; // chi: per segnalare o bloccare una persona
    },
    scrivi(u: U, b: any) {
      if (b?.voto) { const r = db.query("SELECT * FROM cassetta WHERE id=? AND del=0 AND spazio='tutti'").get(String(b.voto.id)) as any, d = r && JSON.parse(r.dati), n = Number(b.voto.scelta); if (!d?.opzioni || !Number.isInteger(n) || n < 0 || n > 7) throw new Error("Sondaggio non trovato."); d.voti = { ...(d.voti || {}), [u.id]: n }; db.query("UPDATE cassetta SET dati=?, seq=? WHERE id=?").run(JSON.stringify(d), ++seq, r.id); return { seq }; }
      const l = Array.isArray(b?.righe) ? b.righe.slice(0, 60) : [], rifiutate: any[] = [];
      db.transaction(() => {
        for (const x of l) {
          const no = (perche: string) => rifiutate.push({ id: String(x?.id || ""), perche });
          if (!x || !/^[A-Za-z0-9_-]{6,90}$/.test(x.id || "") || !A[x.tool] || !x.dati || typeof x.dati !== "object" || Array.isArray(x.dati)) { no("Dati non validi."); continue; }
          const v = db.query("SELECT * FROM cassetta WHERE id=?").get(x.id) as any, cl = A[x.tool], sp = cl === "p" ? u.id : "tutti";
          if (v && (v.spazio !== sp || v.tool !== x.tool)) { no("Questa voce è di un'altra persona."); continue; }
          if (v && cl === "a" && v.uid !== u.id && !u.capo) { no("Può cambiarla solo chi l'ha scritta."); continue; }
          if (cl === "a" && v) { const pr = JSON.parse(v.dati); if (pr.voti) x.dati.voti = pr.voti; else delete x.dati.voti; } else if (cl === "a") delete x.dati.voti;
          const j = JSON.stringify(x.dati); if (j.length > 9000) { no("Testo troppo lungo."); continue; }
          if (!v && (db.query("SELECT COUNT(*) n FROM cassetta WHERE uid=? AND del=0").get(u.id) as any).n > 6000) { no("Archivio pieno."); continue; }
          db.query("INSERT INTO cassetta(id,spazio,tool,dati,seq,del,uid,da,ts) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET dati=excluded.dati,seq=excluded.seq,del=excluded.del,ts=excluded.ts").run(x.id, sp, x.tool, x.del ? "{}" : j, ++seq, x.del ? 1 : 0, u.id, u.nome, Date.now());
        }
      })();
      return { seq, rifiutate };
    },
    /** via i dati di chi elimina il profilo: i personali spariscono, quelli in comune scritti da lui pure se `anche` */
    cancella(uid: string, anche = false) {
      db.query("DELETE FROM cassetta WHERE spazio=?").run(uid);
      if (anche) for (const r of db.query("SELECT id FROM cassetta WHERE uid=? AND spazio='tutti' AND del=0").all(uid) as any[]) db.query("UPDATE cassetta SET del=1, dati='{}', da='', seq=? WHERE id=?").run(++seq, r.id);
      for (const r of db.query("SELECT id,dati FROM cassetta WHERE spazio='tutti' AND del=0 AND dati LIKE ?").all(`%"${uid}"%`) as any[]) { const d = JSON.parse(r.dati); if (d.voti && uid in d.voti) { delete d.voti[uid]; db.query("UPDATE cassetta SET dati=?, seq=? WHERE id=?").run(JSON.stringify(d), ++seq, r.id); } }
    },
    conta: () => (db.query("SELECT COUNT(*) n FROM cassetta WHERE del=0 AND tool<>'d10'").get() as any).n as number,
  };
}
