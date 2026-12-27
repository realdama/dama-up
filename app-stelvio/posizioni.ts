// Stelvio · Posizioni: dove ho lasciato l'auto e le altre cose. Le voci stanno tra gli attrezzi personali (cassetta.ts), così si salvano anche senza rete.
// Le salva la pagina (public/posizioni.js) oppure un comando rapido dell'iPhone, che manda qui latitudine e longitudine quando l'auto si scollega.
// Apple non lascia leggere Dov'è alle altre app: da Stelvio si apre, e si tengono i link che crea lui.
import { createHash } from "node:crypto";
export type Qui = { la: number; lo: number; acc?: number };
type Dati = { nome: string; tipo?: string; la?: number; lo?: number; acc?: number; via?: string; nota?: string; quando?: number; link?: string };
type U = { id: string; nome: string; capo: boolean };
const num = (v: any) => { const s = String(v ?? "").trim().replace(",", "."); return s && /^-?\d{1,3}(?:\.\d+)?$/.test(s) ? Number(s) : NaN; }; // l'iPhone in italiano scrive 41,90
/** latitudine e longitudine dalla domanda di Siri: nell'indirizzo o nel corpo, con il punto o con la virgola */
export function leggiQui(q: URLSearchParams, b: any = {}): Qui | null {
  const x = (...k: string[]) => { for (const n of k) { const v = num(b?.[n] ?? q.get(n)); if (Number.isFinite(v)) return v; } return NaN; }, la = x("la", "lat", "latitudine"), lo = x("lo", "lon", "lng", "longitudine");
  return la >= -90 && la <= 90 && lo >= -180 && lo <= 180 && (la || lo) ? { la: Math.round(la * 1e5) / 1e5, lo: Math.round(lo * 1e5) / 1e5 } : null;
}
const piega = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’`]/g, "'").replace(/\s+/g, " ").trim(), maius = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const MEZZI: [RegExp, string, string][] = [[/\b(?:auto|macchina|automobile|vettura|suv)\b/, "Auto", "auto"], [/\b(?:motorino|scooter|vespa)\b/, "Scooter", "moto"], [/\bmoto(?:cicletta)?\b/, "Moto", "moto"], [/\b(?:bici|bicicletta|monopattino)\b/, "Bici", "bici"], [/\b(?:furgone|camion)\b/, "Furgone", "auto"], [/\bcamper\b/, "Camper", "auto"]];
const ART: Record<string, string> = { Auto: "L’auto", Scooter: "Lo scooter", Moto: "La moto", Bici: "La bici", Furgone: "Il furgone", Camper: "Il camper" };

export function posizioni({ db, cassetta, via, adesso = Date.now }: { db: any; cassetta: { scrivi: (u: U, b: any) => any }; via?: (la: number, lo: number) => Promise<string>; adesso?: () => number }) {
  const righe = (uid: string) => (db.query("SELECT id,dati,ts FROM cassetta WHERE spazio=? AND tool='posizioni' AND del=0 ORDER BY ts DESC LIMIT 80").all(uid) as any[]).map((r) => ({ id: r.id as string, ts: r.ts as number, d: JSON.parse(r.dati) as Dati }));
  const trova = (uid: string, nome: string) => righe(uid).find((r) => !r.d.link && piega(r.d.nome) === piega(nome));
  async function segna(u: U, nome: string, tipo: string, q: Qui) {
    const v = trova(u.id, nome), dove = (await via?.(q.la, q.lo).catch(() => "")) || "", d: Dati = { ...(v?.d.la === q.la && v?.d.lo === q.lo ? v.d : {}), nome: v?.d.nome || nome, tipo: v?.d.tipo || tipo, la: q.la, lo: q.lo, via: dove, quando: adesso() };
    const r = cassetta.scrivi(u, { righe: [{ id: v?.id || `pos-${createHash("sha256").update(u.id + ":" + piega(nome)).digest("base64url").slice(0, 22)}`, tool: "posizioni", dati: d }] }); if (r.rifiutate?.length) throw new Error(r.rifiutate[0].perche); return d;
  }
  const ora = (t: number) => { const f = (o: any) => new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", ...o }).format(t), g = (x: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(x), n = Math.round((Date.parse(g(adesso())) - Date.parse(g(t))) / 864e5); return `${n === 0 ? "oggi" : n === 1 ? "ieri" : f({ weekday: "long", day: "numeric", month: "long" })} alle ${f({ hour: "2-digit", minute: "2-digit" })}`; };
  const descrivi = (d: Dati) => `${ART[d.nome] || maius(d.nome)} è ${d.via ? `in ${d.via}` : "nel punto che ho salvato"}, ${d.quando ? `posizione salvata ${ora(d.quando)}` : "posizione salvata"}.${d.nota ? ` Nota: ${d.nota}.` : ""}`;
  const R = (testo: string, azioni: string[] = []) => ({ testo, azioni });
  return {
    righe, dimentica: () => {}, // le voci sono nella cassetta: le cancella lei
    /** «ho parcheggiato», «dov’è la macchina?», «dove ho lasciato la bici?» · qui: la posizione mandata dal telefono */
    async chat(u: U, testo: string, qui: Qui | null = null): Promise<{ testo: string; azioni: string[] } | null> {
      const t = piega(testo).replace(/^(?:ehi |ciao |ok )?stelvio[,:!]?\s*/, "").replace(/[?!.]+$/, ""), mezzo = MEZZI.find(([r]) => r.test(t));
      const salva = /^(?:ho (?:appena )?(?:parcheggiato|posteggiato)|parcheggi(?:o|ato)|posteggi(?:o|ato)|(?:salva|segna|ricorda|memorizza)(?:ti|mi)? (?:il |questo )?(?:parcheggio|posto auto|posto macchina)|(?:salva|segna|memorizza)(?:ti|mi)? (?:dove (?:ho (?:lasciato|parcheggiato|messo)|sono)|la posizione)|ho lasciato (?:qui )?(?:la|l'|il|lo) ?\S+(?: qui)?$)\b/.test(t) || (qui && t.length < 40 && !!mezzo && !/^(?:dove|dov'e|quando|quanto|trova|cerca)/.test(t));
      if (salva) {
        const [, nome, tipo] = mezzo || [0, "Auto", "auto"]; if (!qui) return R("Per salvare il posto mi serve la posizione del telefono: in Stelvio apri Posizioni e tocca «Ho parcheggiato qui». Lì trovi anche come farlo fare da solo all’iPhone.");
        const d = await segna(u, nome as string, tipo as string, qui); return R(`Fatto: ho salvato dov’è ${(ART[nome as string] || nome as string).replace(/^./, (c) => c.toLowerCase())}${d.via ? `, in ${d.via}` : ""}.`, ["Posizioni: " + d.nome]);
      }
      const chiede = /^(?:dove|dov'e|dove si trova|dove sta|trova(?:mi)?|ritrova|cerca)\b/.test(t) && /\b(?:ho (?:parcheggiato|posteggiato|lasciato|messo)|dov'e|dove (?:e|sta|si trova|sono)|trova(?:mi)?|ritrova|cerca)\b/.test(t); if (!chiede) return null;
      const l = righe(u.id), altro = l.find((r) => new RegExp(`(?:^|[^a-z0-9])${piega(r.d.nome).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9])`).test(t)); if (altro) return R(altro.d.link ? `${maius(altro.d.nome)}: apri Posizioni e tocca il link di Dov’è.` : descrivi(altro.d), ["Posizioni: " + altro.d.nome]);
      if (mezzo || /\bparcheggiato\b|\bposteggiato\b/.test(t)) { const r = l.find((x) => !x.d.link && x.d.tipo === ((mezzo && mezzo[2]) || "auto")); return r ? R(descrivi(r.d), ["Posizioni: " + r.d.nome]) : R(`Non ho ancora salvato dov’è ${mezzo ? (ART[mezzo[1]] || mezzo[1]).replace(/^./, (c) => c.toLowerCase()) : "l’auto"}. Quando parcheggi, apri Posizioni e tocca «Ho parcheggiato qui».`); }
      // «dove ho messo il passaporto?»: gli oggetti segnati in «Dove l'ho messo»
      if (/\b(?:messo|dov'e|dove (?:e|sta|sono)|trova(?:mi)?)\b/.test(t)) for (const x of (db.query("SELECT dati FROM cassetta WHERE spazio=? AND tool='dove' AND del=0").all(u.id) as any[]).map((r) => JSON.parse(r.dati))) { const n = piega(String(x.cosa || "")); if (n.length > 2 && new RegExp(`(?:^|[^a-z0-9])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9])`).test(t)) return R(`${maius(x.cosa)}: ${x.posto}.`); }
      return null;
    },
  };
}
