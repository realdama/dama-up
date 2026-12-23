// SmartThings (Samsung): API ufficiale. Dal 15 dicembre 2026 serve il «Developer Plan» sull'account Samsung.
import { conta, Errore, env } from "./base";
import { randomUUID } from "node:crypto";
import type { Comando, Disp } from "./tipi";
const API = env.ST_API || "https://api.smartthings.com", AUTH = env.ST_AUTH || "https://auth-global.api.smartthings.com";
export const PERMESSI = ["r:devices:*", "w:devices:*", "x:devices:*", "r:hubs:*", "r:locations:*", "w:locations:*", "x:locations:*", "r:scenes:*", "x:scenes:*", "r:rules:*", "w:rules:*", "sse", "r:installedapps:*", "w:installedapps:*"];
async function rete(url: string, o: any, che = "", conto = "smartthings") {
  conta(conto);
  let r: Response;
  try { r = await fetch(url, { ...o, signal: AbortSignal.timeout(20000) }); } catch { throw new Errore("SmartThings non risponde in questo momento.", 502, { rete: true }); }
  const t = await r.text(); let j: any = {}; try { j = t ? JSON.parse(t) : {}; } catch {}
  if (r.ok) return j;
  const m = r.status === 401 ? (che === "pat" ? "Il codice di SmartThings non è valido o è scaduto (dura 24 ore): creane uno nuovo." : "L'accesso a SmartThings è scaduto: ricollega l'account.")
    : r.status === 403 ? "Samsung chiede il piano «Developer» (4,99 $ al mese) attivo sul tuo account per collegare SmartThings ad altre app."
    : r.status === 429 || /quota/i.test(t) ? "Le chiamate di SmartThings sono finite, oppure il piano «Developer» di Samsung non è attivo." : r.status === 409 ? "Il dispositivo SmartThings non risponde." : r.status === 422 ? "SmartThings non accetta questo comando per il dispositivo." : `SmartThings ha risposto con un errore (${r.status}).`;
  throw new Errore(m, 502, { code: r.status });
}
/** Con il codice temporaneo crea sull'account Samsung l'app «Dama Home» con le sue credenziali. */
export async function creaAppST(pat: string, ritorno: string) {
  const r = await rete(`${API}/smartapps`, { method: "POST", headers: { Authorization: `Bearer ${pat}`, "Content-Type": "application/json" }, body: JSON.stringify({
    appName: "damahome." + randomUUID(), displayName: "Dama Home", description: "Gestione della casa", appType: "API_ONLY", classifications: ["CONNECTED_SERVICE"], apiOnly: {},
    oauth: { clientName: "Dama Home", scope: PERMESSI, redirectUris: [ritorno] } }) }, "pat");
  return { clientId: r.oauthClientId as string, clientSecret: r.oauthClientSecret as string, appId: r.app?.appId || r.appId || "" };
}
export const paginaPermesso = (clientId: string, ritorno: string, stato: string) => `${API}/oauth/authorize?` + new URLSearchParams({ response_type: "code", client_id: clientId, redirect_uri: ritorno, scope: PERMESSI.join(" "), state: stato });
export async function scambia(c: any, corpo: Record<string, string>) {
  const r = await rete(`${AUTH}/oauth/token`, { method: "POST", headers: { Authorization: "Basic " + Buffer.from(`${c.clientId}:${c.clientSecret}`).toString("base64"), "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: c.clientId, ...corpo }).toString() });
  return { accesso: r.access_token as string, rinnovo: r.refresh_token as string, scade: Date.now() + (Number(r.expires_in) || 86399) * 1000 };
}
export class SmartThings {
  private inCorso: Promise<void> | null = null;
  constructor(public c: any, private salva: (c: any) => void, private conto = "smartthings") {}
  private async vai(metodo: string, p: string, corpo?: any) {
    if (this.c.rinnovo && Date.now() > this.c.scade - 3600_000) {
      this.inCorso ??= scambia(this.c, { grant_type: "refresh_token", refresh_token: this.c.rinnovo }).then((t) => { Object.assign(this.c, t); this.salva(this.c); }).finally(() => { this.inCorso = null; });
      await this.inCorso;
    }
    return rete(`${API}/v1${p}`, { method: metodo, headers: { Authorization: `Bearer ${this.c.accesso}`, Accept: "application/vnd.smartthings+json;v=20170916", ...(corpo ? { "Content-Type": "application/json" } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined }, "", this.conto);
  }
  elenco = async () => (await this.vai("GET", "/devices?includeStatus=true&includeHealth=true&max=200")).items || [];
  stanze = async () => { const m: Record<string, string> = {}; for (const l of (await this.vai("GET", "/locations")).items || []) for (const r of (await this.vai("GET", `/locations/${l.locationId}/rooms`)).items || []) m[r.roomId] = r.name; return m; };
  scene = async () => (await this.vai("GET", "/scenes")).items || [];
  avviaScena = (id: string) => this.vai("POST", `/scenes/${id}/execute`);
  comanda = (id: string, commands: any[]) => this.vai("POST", `/devices/${id}/commands`, { commands });
}
const MODI: Record<string, string> = { cool: "Freddo", heat: "Caldo", dry: "Deumidifica", wind: "Ventola", fanOnly: "Ventola", auto: "Automatica", aIComfort: "Comfort AI", coolClean: "Pulizia", dryClean: "Asciuga e pulisci", low: "Bassa", medium: "Media", high: "Alta", turbo: "Turbo", off: "Spento", eco: "Risparmio", max: "Massima", sleep: "Notte", smart: "Intelligente", quiet: "Silenziosa" };
const CATE: Record<string, string> = { Television: "tv", AirConditioner: "clima", Washer: "elettrodomestico", Dryer: "elettrodomestico", Dishwasher: "elettrodomestico", Refrigerator: "elettrodomestico", Oven: "cucina", Range: "cucina", Cooktop: "cucina", Microwave: "cucina", Hood: "cucina", Light: "luce", SmartPlug: "presa", Switch: "interruttore", Thermostat: "termostato", Blind: "tapparella", WindowTreatment: "tapparella", GarageDoor: "cancello", SmartLock: "serratura", RobotCleaner: "robot", AirPurifier: "purificatore", Fan: "ventilatore", Dehumidifier: "deumidificatore", Humidifier: "umidificatore", Camera: "telecamera", Doorbell: "citofono", ContactSensor: "sensore", MotionSensor: "sensore", MultiFunctionalSensor: "sensore", TempHumiditySensor: "sensore", LeakSensor: "sensore", SmokeDetector: "sensore", PresenceSensor: "sensore", Siren: "sirena", Speaker: "audio", NetworkAudio: "audio", WaterHeater: "riscaldamento", WaterValve: "irrigazione", Hub: "hub", Hubs: "hub", MobilePresence: "hub", Others: "altro" };
export function descriviST(d: any, stanze: Record<string, string>): Disp | null {
  if (d.type === "MOBILE" || d.type === "HUB") return null;
  const main = (d.components || []).find((c: any) => c.id === "main") || { capabilities: [] };
  const cap: Record<string, any> = {}; for (const c of main.capabilities || []) cap[c.id] = c.status || {};
  const v = (c: string, a: string) => cap[c]?.[a]?.value;
  let tipo = CATE[main.categories?.[0]?.name] || "altro"; if (tipo === "hub") return null;
  const comandi: Comando[] = [], s: Record<string, any> = {}, mappa: any = { u: d.deviceId };
  const scelta = (k: string, n: string, vv: any[]) => { if (vv?.length) comandi.push({ k, t: "scelta", n, opz: vv.map((x) => ({ v: x, n: MODI[x] || String(x) })) }); };
  if (cap.switch) { comandi.push({ k: "acceso", t: "interruttore", n: "Accensione" }); s.acceso = v("switch", "switch") === "on"; }
  if (cap.switchLevel && !cap.windowShade) { comandi.push({ k: "luminosita", t: "cursore", n: "Luminosità", min: 1, max: 100, step: 1, u: "%" }); s.luminosita = v("switchLevel", "level"); if (tipo === "altro" || tipo === "interruttore") tipo = "luce"; }
  if (cap.colorTemperature) { comandi.push({ k: "bianco", t: "cursore", n: "Tono del bianco", min: 0, max: 100, step: 1, u: "%", stile: "bianco" }); const k = v("colorTemperature", "colorTemperature"); if (k) s.bianco = Math.round(Math.max(0, Math.min(100, ((k - 2700) / 3800) * 100))); }
  if (cap.colorControl) { comandi.push({ k: "colore", t: "colore", n: "Colore" }); if (v("colorControl", "hue") != null) s.colore = { h: Math.round(v("colorControl", "hue") * 3.6), s: Math.round(v("colorControl", "saturation") || 0), v: s.luminosita ?? 100 }; }
  const sp = cap.thermostatCoolingSetpoint && tipo === "clima" ? "thermostatCoolingSetpoint" : cap.thermostatHeatingSetpoint ? "thermostatHeatingSetpoint" : cap.thermostatCoolingSetpoint ? "thermostatCoolingSetpoint" : "";
  if (sp) { mappa.sp = sp; s.tempImpostata = v(sp, sp === "thermostatCoolingSetpoint" ? "coolingSetpoint" : "heatingSetpoint"); comandi.push({ k: "tempImpostata", t: "cursore", n: "Temperatura desiderata", min: tipo === "clima" ? 16 : 5, max: 30, step: tipo === "clima" ? 1 : 0.5, u: "°", stile: "gradi" }); }
  if (cap.airConditionerMode) { s.modalita = v("airConditionerMode", "airConditionerMode"); mappa.mo = "airConditionerMode"; scelta("modalita", "Modalità", v("airConditionerMode", "supportedAcModes") || ["auto", "cool", "heat", "dry", "wind"]); }
  else if (cap.thermostatMode) { s.modalita = v("thermostatMode", "thermostatMode"); mappa.mo = "thermostatMode"; scelta("modalita", "Modalità", v("thermostatMode", "supportedThermostatModes") || ["auto", "heat", "cool", "off"]); }
  if (cap.airConditionerFanMode) { s.ventola = v("airConditionerFanMode", "fanMode"); mappa.fa = "airConditionerFanMode"; scelta("ventola", "Ventola", v("airConditionerFanMode", "supportedAcFanModes") || ["auto", "low", "medium", "high"]); }
  if (cap.windowShade || cap.doorControl) { mappa.ap = cap.windowShade ? "windowShade" : "doorControl"; comandi.push({ k: "apri", t: "pulsanti", n: "Movimento", opz: [{ v: "open", n: "Apri" }, ...(cap.windowShade ? [{ v: "stop", n: "Ferma" }] : []), { v: "close", n: "Chiudi" }] }); if (cap.doorControl) { tipo = "cancello"; s.aperto = v("doorControl", "door") !== "closed"; } else { tipo = "tapparella"; if (!cap.windowShadeLevel) s.posizione = v("windowShade", "windowShade") === "closed" ? 0 : 100; } }
  if (cap.windowShadeLevel) { comandi.push({ k: "posizione", t: "cursore", n: "Apertura", min: 0, max: 100, step: 5, u: "%" }); s.posizione = v("windowShadeLevel", "shadeLevel"); }
  if (cap.lock) { tipo = "serratura"; s.chiusa = v("lock", "lock") === "locked"; comandi.push({ k: "serratura", t: "pulsanti", n: "Serratura", opz: [{ v: "lock", n: "Chiudi" }, { v: "unlock", n: "Apri" }] }); }
  if (cap.audioVolume) { s["x:volume"] = v("audioVolume", "volume"); comandi.push({ k: "x:volume", t: "cursore", n: "Volume", min: 0, max: 100, step: 1, u: "" }); }
  if (cap.audioMute) { s["x:muto"] = v("audioMute", "mute") === "muted"; comandi.push({ k: "x:muto", t: "interruttore", n: "Muto" }); }
  if (cap.tvChannel) comandi.push({ k: "x:canale", t: "pulsanti", n: "Canale", opz: [{ v: "channelDown", n: "Precedente" }, { v: "channelUp", n: "Successivo" }] });
  if (cap.mediaPlayback) comandi.push({ k: "x:media", t: "pulsanti", n: "Riproduzione", opz: [{ v: "play", n: "Avvia" }, { v: "pause", n: "Pausa" }, { v: "stop", n: "Ferma" }] });
  if (cap.temperatureMeasurement) s.temp = v("temperatureMeasurement", "temperature");
  if (cap.relativeHumidityMeasurement) s.umidita = v("relativeHumidityMeasurement", "humidity");
  if (cap.contactSensor) { s.aperto = v("contactSensor", "contact") === "open"; if (tipo === "altro") tipo = "sensore"; }
  if (cap.motionSensor) { s.movimento = v("motionSensor", "motion") === "active"; if (tipo === "altro") tipo = "sensore"; }
  if (cap.waterSensor) s.acqua = v("waterSensor", "water") === "wet";
  if (cap.smokeDetector) s.fumo = v("smokeDetector", "smoke") === "detected";
  if (cap.battery) s.batteria = v("battery", "battery");
  if (cap.powerMeter) s.potenza = v("powerMeter", "power");
  const pc = v("powerConsumptionReport", "powerConsumption"); if (pc) { s.potenza = pc.power ?? s.potenza; if (pc.energy) s.energia = Math.round(pc.energy / 10) / 100; }
  if (cap.energyMeter && s.energia == null) s.energia = v("energyMeter", "energy");
  for (const c of ["washerOperatingState", "dryerOperatingState", "dishwasherOperatingState"]) if (cap[c]) { s.lavoro = v(c, "machineState"); s.finisce = v(c, "completionTime") ? Date.parse(v(c, "completionTime")) : undefined; tipo = "elettrodomestico"; }
  for (const k of Object.keys(s)) if (s[k] == null) delete s[k];
  return { id: "smartthings:" + d.deviceId, servizio: "smartthings", rif: d.deviceId, nome: d.label || d.name || "Dispositivo", marca: /samsung/i.test(d.manufacturerName || "") ? "Samsung" : "SmartThings", tipo, stanza: stanze[d.roomId], online: d.healthState ? d.healthState.state !== "OFFLINE" : true, stato: s, comandi, mappa };
}
export function comandiST(k: string, v: any, m: any, s: any): any[] {
  const c = (capability: string, command: string, args: any[] = []) => ({ component: "main", capability, command, arguments: args });
  switch (k) {
    case "acceso": return [c("switch", v ? "on" : "off")];
    case "luminosita": return [c("switchLevel", "setLevel", [Math.round(v)])];
    case "bianco": return [c("colorTemperature", "setColorTemperature", [Math.round(2700 + (v / 100) * 3800)])];
    case "colore": return [c("colorControl", "setColor", [{ hue: Math.round(v.h / 3.6), saturation: Math.round(v.s) }])];
    case "tempImpostata": return [c(m.sp, m.sp === "thermostatCoolingSetpoint" ? "setCoolingSetpoint" : "setHeatingSetpoint", [Number(v)])];
    case "modalita": return m.mo === "thermostatMode" ? [c("thermostatMode", "setThermostatMode", [v])] : [c("airConditionerMode", "setAirConditionerMode", [v])];
    case "ventola": return [c("airConditionerFanMode", "setFanMode", [v])];
    case "apri": return [c(m.ap, v === "stop" ? "pause" : v)];
    case "posizione": return [c("windowShadeLevel", "setShadeLevel", [Math.round(v)])];
    case "serratura": return [c("lock", v)];
    case "x:volume": return [c("audioVolume", "setVolume", [Math.round(v)])];
    case "x:muto": return [c("audioMute", v ? "mute" : "unmute")];
    case "x:canale": return [c("tvChannel", v)];
    case "x:media": return [c("mediaPlayback", v)];
  }
  throw new Errore("SmartThings non ha questo comando.");
}
