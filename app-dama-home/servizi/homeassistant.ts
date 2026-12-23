// Home Assistant: per chi ce l'ha, porta dentro Dama Home tutto quello che lui conosce (Apple Casa, stufe, termostati, TV…).
import { conta, Errore } from "./base";
import type { Comando, Disp } from "./tipi";
export function indirizzoHA(u: string) {
  let x: URL; try { x = new URL(/^https?:/i.test(u) ? u : "https://" + u); } catch { throw new Errore("L'indirizzo di Home Assistant non è valido."); }
  const prova = !!process.env.HA_PROVA && x.hostname === "localhost";
  if (!prova && (x.protocol !== "https:" || x.username || !/\.[a-z]{2,}$/i.test(x.hostname) || /(\.local|\.lan|\.internal|\.home|\.home\.arpa|localhost)$/i.test(x.hostname))) throw new Errore("Serve l'indirizzo da fuori casa, quello che inizia con https e funziona anche con il Wi-Fi spento.");
  return x.origin;
}
export class HomeAssistant {
  constructor(private url: string, private token: string, private conto = "homeassistant") {}
  private async vai(metodo: string, p: string, corpo?: any) {
    conta(this.conto); let r: Response;
    try { r = await fetch(this.url + p, { method: metodo, redirect: "manual", headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" }, body: corpo ? JSON.stringify(corpo) : undefined, signal: AbortSignal.timeout(15000) }); } catch { throw new Errore("Home Assistant non risponde: controlla che sia acceso e raggiungibile da fuori casa.", 502, { rete: true }); }
    const t = await r.text(); if (r.status === 401 || r.status === 403) throw new Errore("Il token di Home Assistant non è giusto: creane uno nuovo.", 502); if (!r.ok) throw new Errore(`Home Assistant ha risposto con un errore (${r.status}).`, 502);
    try { return JSON.parse(t); } catch { return t; }
  }
  async elenco() { const s = await this.vai("GET", "/api/states"); if (!Array.isArray(s)) throw new Errore("A questo indirizzo non risponde Home Assistant.", 502); return s; }
  async stanze(): Promise<Record<string, string>> { const r = await this.vai("POST", "/api/template", { template: `[{% for s in states %}[{{ s.entity_id | tojson }},{{ (area_name(s.entity_id) or '') | tojson }}]{% if not loop.last %},{% endif %}{% endfor %}]` }).catch(() => []); const l = typeof r === "string" ? JSON.parse(r) : r; return Object.fromEntries((Array.isArray(l) ? l : []).filter((x: any) => x[1])); }
  servizio = (d: string, s: string, b: any) => this.vai("POST", `/api/services/${d}/${s}`, b);
}
const MO: Record<string, string> = { off: "Spento", heat: "Caldo", cool: "Freddo", heat_cool: "Automatica", auto: "Automatica", dry: "Deumidifica", fan_only: "Ventola", low: "Bassa", medium: "Media", high: "Alta", eco: "Risparmio", comfort: "Comfort", away: "Fuori casa", sleep: "Notte", boost: "Turbo", none: "Nessuno" };
const SENS: Record<string, [string, (v: any) => any]> = { door: ["aperto", (v) => v === "on"], window: ["aperto", (v) => v === "on"], garage_door: ["aperto", (v) => v === "on"], opening: ["aperto", (v) => v === "on"], motion: ["movimento", (v) => v === "on"], occupancy: ["movimento", (v) => v === "on"], presence: ["movimento", (v) => v === "on"], smoke: ["fumo", (v) => v === "on"], gas: ["gas", (v) => v === "on"], moisture: ["acqua", (v) => v === "on"], temperature: ["temp", Number], humidity: ["umidita", Number], power: ["potenza", Number], battery: ["batteria", Number] };
export function descriviHA(e: any, stanze: Record<string, string>, conto: string): Disp | null {
  const [dom] = String(e.entity_id).split("."), a = e.attributes || {}, st = e.state, c: Comando[] = [], s: any = {}, m: any = { d: dom, e: e.entity_id }, online = st !== "unavailable"; let tipo = "";
  const on = () => { c.push({ k: "acceso", t: "interruttore", n: "Accensione" }); s.acceso = !["off", "unavailable", "unknown", "standby", "idle"].includes(st); };
  const scelta = (k: string, n: string, l: any[]) => { if (l?.length) c.push({ k, t: "scelta", n, opz: l.slice(0, 24).map((v) => ({ v, n: MO[v] || String(v) })) }); };
  if (dom === "light") { tipo = "luce"; on(); const cm: string[] = a.supported_color_modes || []; if (cm.some((x) => x !== "onoff")) { c.push({ k: "luminosita", t: "cursore", n: "Luminosità", min: 1, max: 100, step: 1, u: "%" }); if (a.brightness != null) s.luminosita = Math.max(1, Math.round((a.brightness / 255) * 100)); } if (cm.includes("color_temp")) { m.k = [a.min_color_temp_kelvin || 2700, a.max_color_temp_kelvin || 6500]; c.push({ k: "bianco", t: "cursore", n: "Tono del bianco", min: 0, max: 100, step: 1, u: "%", stile: "bianco" }); if (a.color_temp_kelvin) s.bianco = Math.round(Math.max(0, Math.min(1, (a.color_temp_kelvin - m.k[0]) / (m.k[1] - m.k[0]))) * 100); } if (cm.some((x) => /^(hs|rgb|rgbw|rgbww|xy)$/.test(x))) { c.push({ k: "colore", t: "colore", n: "Colore" }); if (a.hs_color) s.colore = { h: Math.round(a.hs_color[0]), s: Math.round(a.hs_color[1]), v: s.luminosita ?? 100 }; } }
  else if (dom === "switch" || dom === "input_boolean") { tipo = a.device_class === "outlet" ? "presa" : "interruttore"; on(); }
  else if (dom === "climate" || dom === "water_heater") { tipo = dom === "water_heater" ? "riscaldamento" : (a.hvac_modes || []).includes("cool") ? "clima" : /stuf|stove|pellet|camin/i.test(a.friendly_name + e.entity_id) ? "riscaldamento" : "termostato"; on(); s.acceso = st !== "off" && online; if (a.current_temperature != null) s.temp = a.current_temperature; if (a.min_temp != null) { c.push({ k: "tempImpostata", t: "cursore", n: "Temperatura desiderata", min: a.min_temp, max: a.max_temp, step: a.target_temp_step || 0.5, u: "°", stile: "gradi" }); if (a.temperature != null) s.tempImpostata = a.temperature; } scelta("modalita", "Modalità", a.hvac_modes || a.operation_list); s.modalita = st; m.mo = dom === "climate" ? "hvac" : "op"; scelta("ventola", "Ventola", a.fan_modes); if (a.fan_mode) s.ventola = a.fan_mode; m.on = (a.hvac_modes || []).find((x: string) => x === "heat") || (a.hvac_modes || []).find((x: string) => x !== "off"); }
  else if (dom === "cover") { tipo = /garage|gate/.test(a.device_class || "") ? "cancello" : "tapparella"; c.push({ k: "apri", t: "pulsanti", n: "Movimento", opz: [{ v: "open", n: "Apri" }, { v: "stop", n: "Ferma" }, { v: "close", n: "Chiudi" }] }); if (a.current_position != null) { c.push({ k: "posizione", t: "cursore", n: "Apertura", min: 0, max: 100, step: 5, u: "%" }); s.posizione = a.current_position; } if (tipo === "cancello") s.aperto = st !== "closed"; else s.posizione ??= st === "closed" ? 0 : 100; }
  else if (dom === "lock") { tipo = "serratura"; s.chiusa = st === "locked"; c.push({ k: "serratura", t: "pulsanti", n: "Serratura", opz: [{ v: "lock", n: "Chiudi" }, { v: "unlock", n: "Apri" }] }); }
  else if (dom === "media_player") { tipo = /speaker/.test(a.device_class || "") ? "altoparlante" : "tv"; on(); if (a.volume_level != null) { s["x:volume"] = Math.round(a.volume_level * 100); c.push({ k: "x:volume", t: "cursore", n: "Volume", min: 0, max: 100, step: 1 }); } if (a.is_volume_muted != null) { s["x:muto"] = !!a.is_volume_muted; c.push({ k: "x:muto", t: "interruttore", n: "Muto" }); } c.push({ k: "x:media", t: "pulsanti", n: "Riproduzione", opz: [{ v: "indietro", n: "Indietro" }, { v: "play", n: "Avvia" }, { v: "pause", n: "Pausa" }, { v: "avanti", n: "Avanti" }] }); if (a.source_list?.length) c.push({ k: "x:app", t: "pulsanti", n: "Sorgenti e app", opz: a.source_list.slice(0, 40).map((v: string) => ({ v, n: v })), stile: "app" }); if (a.media_title) s.titolo = a.media_title; if (a.app_name || a.source) s.adesso = a.app_name || a.source; }
  else if (dom === "fan") { tipo = "ventilatore"; on(); if (a.percentage != null) { c.push({ k: "x:velocita", t: "cursore", n: "Velocità", min: 0, max: 100, step: Math.max(1, Math.round(a.percentage_step || 1)), u: "%" }); s["x:velocita"] = a.percentage; } }
  else if (dom === "humidifier") { tipo = a.device_class === "dehumidifier" ? "deumidificatore" : "umidificatore"; on(); }
  else if (dom === "vacuum") { tipo = "robot"; c.push({ k: "x:robot", t: "pulsanti", n: "Pulizia", opz: [{ v: "start", n: "Pulisci" }, { v: "pause", n: "Pausa" }, { v: "return_to_base", n: "Torna alla base" }] }); if (a.battery_level != null) s.batteria = a.battery_level; }
  else if (dom === "sensor" || dom === "binary_sensor") { const x = SENS[a.device_class]; if (!x || a.entity_category || st === "unknown") return null; const v = x[1](st); if (typeof v === "number" && !Number.isFinite(v)) return null; if (["batteria", "potenza"].includes(x[0])) return null; tipo = "sensore"; s[x[0]] = v; }
  else return null;
  return { id: `${conto}:${e.entity_id}`, servizio: conto, rif: e.entity_id, nome: a.friendly_name || e.entity_id, marca: "Home Assistant", tipo, stanza: stanze[e.entity_id], online, stato: s, comandi: c, mappa: m };
}
export function comandiHA(k: string, v: any, m: any): [string, string, any] {
  const e = { entity_id: m.e }, d = m.d;
  switch (k) {
    case "acceso": return d === "climate" ? [d, "set_hvac_mode", { ...e, hvac_mode: v ? m.on || "heat" : "off" }] : [d, v ? "turn_on" : "turn_off", e];
    case "luminosita": return [d, "turn_on", { ...e, brightness_pct: Math.round(v) }];
    case "bianco": return [d, "turn_on", { ...e, color_temp_kelvin: Math.round(m.k[0] + (v / 100) * (m.k[1] - m.k[0])) }];
    case "colore": return [d, "turn_on", { ...e, hs_color: [v.h, v.s], brightness_pct: v.v }];
    case "tempImpostata": return [d, "set_temperature", { ...e, temperature: v }];
    case "modalita": return m.mo === "op" ? [d, "set_operation_mode", { ...e, operation_mode: v }] : [d, "set_hvac_mode", { ...e, hvac_mode: v }];
    case "ventola": return [d, "set_fan_mode", { ...e, fan_mode: v }];
    case "apri": return [d, `${v}_cover`, e];
    case "posizione": return [d, "set_cover_position", { ...e, position: Math.round(v) }];
    case "serratura": return [d, v, e];
    case "x:volume": return [d, "volume_set", { ...e, volume_level: v / 100 }];
    case "x:muto": return [d, "volume_mute", { ...e, is_volume_muted: !!v }];
    case "x:media": return [d, ({ play: "media_play", pause: "media_pause", avanti: "media_next_track", indietro: "media_previous_track" } as any)[v], e];
    case "x:app": return [d, "select_source", { ...e, source: v }];
    case "x:velocita": return [d, "set_percentage", { ...e, percentage: Math.round(v) }];
    case "x:robot": return [d, v, e];
  }
  throw new Errore("Home Assistant non ha questo comando.");
}
