// Cartellino per la Centrale delle app, che sta dentro Stelvio
import { timingSafeEqual, createHash } from "node:crypto";
/** Cartellino di un'app per la Centrale: solo numeri, mai dati personali. POST: copia o riavvio. */
export async function cartellino(req: Request, chiave: string | undefined, dati: () => any, copia: () => any) {
  const j = (o: any, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
  const h = (s: string) => createHash("sha256").update(s).digest(), k = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!chiave || chiave.length < 20 || !timingSafeEqual(h(k), h(chiave))) return j({ errore: "Non trovato" }, 404);
  if (req.method === "POST") {
    const b: any = await req.json().catch(() => ({}));
    if (b.azione === "copia") { try { const r = await copia(); return j({ ok: true, copia: r || null }); } catch (e: any) { return j({ ok: false, errore: String(e?.message || e).slice(0, 160) }, 500); } }
    if (b.azione === "riavvia") { console.log("Riavvio chiesto dalla Centrale delle app"); setTimeout(() => process.exit(1), 600); return j({ ok: true }); }
    return j({ errore: "Azione sconosciuta" }, 400);
  }
  try { return j({ ok: true, ...(await dati()) }); } catch (e: any) { return j({ ok: false, errore: String(e?.message || e).slice(0, 160) }); }
}
