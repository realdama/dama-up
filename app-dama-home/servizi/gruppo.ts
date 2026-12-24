// Dama Home · quello che una casa legge dall'archivio di Dama Group (lo scrive solo la porta d'ingresso): persone bloccate e permesso per l'AI
import { Database } from "bun:sqlite";
import { env } from "./base";
const db = (() => { try { if (!env.GRUPPO_DB) return null; const d = new Database(env.GRUPPO_DB, { readonly: true }); d.exec("PRAGMA busy_timeout=2000"); return d; } catch (e: any) { console.error("archivio di Dama Group", String(e?.message || e).slice(0, 120)); return null; } })();
const leggi = (q: string, ...p: any[]): any[] => { try { return db ? db.query(q).all(...p) : []; } catch { return []; } };
/** le persone che uid non vuole più vedere: niente messaggi e niente avvisi da loro */
export const bloccatiDi = (uid: string): string[] => leggi("SELECT chi FROM gr_bloccati WHERE uid=?", uid).map((r) => r.chi);
export const haBloccato = (uid: string, chi: string) => leggi("SELECT 1 AS n FROM gr_bloccati WHERE uid=? AND chi=?", uid, chi).length > 0;
/** ha detto sì: quello che scrive può andare a Claude */
export const permessoAI = (uid: string) => leggi("SELECT 1 AS n FROM gr_consensi WHERE uid=? AND cosa='ai'", uid).length > 0;
