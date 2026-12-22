// Alexa. Amazon non permette ad altre app di leggere i dispositivi di Alexa: qui ci sono le due strade ufficiali.
// 1) Dama Home → Alexa: annunci e routine con Voice Monkey.  2) Alexa → Dama Home: skill Smart Home privata.
import { Errore, env } from "./base";
const VM = env.VM_API || "https://api-v3.voicemonkey.io";
async function vm(p: string, corpo: any) {
  let r: Response;
  try { r = await fetch(VM + p, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${corpo.token}` }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(12000) }); } catch { throw new Errore("Voice Monkey non risponde in questo momento.", 502); }
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok || j.success === false) throw new Errore(r.status === 401 || r.status === 403 ? "Il token di Voice Monkey non è giusto." : `Alexa non ha accettato il comando: ${String(j.error || j.message || r.status).slice(0, 120)}`, 502);
  return j;
}
export const annuncia = (c: any, testo: string) => vm("/announce", { token: c.token, device: c.altoparlante, speech: testo.slice(0, 500), language: "it-IT" });
export const routine = (c: any, dispositivo: string) => vm("/trigger", { token: c.token, device: dispositivo });

/* ------- skill Smart Home: traduzione delle direttive ------- */
const CATEG: Record<string, string> = { luce: "LIGHT", presa: "SMARTPLUG", interruttore: "SWITCH", clima: "AIR_CONDITIONER", termostato: "THERMOSTAT", riscaldamento: "THERMOSTAT", tapparella: "INTERIOR_BLIND", cancello: "GARAGE_DOOR", telecamera: "CAMERA", citofono: "DOORBELL", ventilatore: "FAN", purificatore: "AIR_PURIFIER", umidificatore: "HUMIDIFIER", deumidificatore: "DEHUMIDIFIER", tv: "TV", robot: "VACUUM_CLEANER", serratura: "SMARTLOCK", sensore: "TEMPERATURE_SENSOR" };
const intf = (n: string, props: string[] = [], x: any = {}) => ({ type: "AlexaInterface", interface: n, version: "3", ...(props.length ? { properties: { supported: props.map((name) => ({ name })), proactivelyReported: false, retrievable: true } } : {}), ...x });
const codifica = (id: string) => id.replace(/[^A-Za-z0-9_\-=#;:?@&]/g, "_").slice(0, 250);
export function scopri(disp: any[], scene: any[]) {
  const fuori: any[] = [];
  for (const d of disp) {
    const c = new Set(d.comandi.map((x: any) => x.k)), cap: any[] = [intf("Alexa")];
    if (c.has("acceso")) cap.push(intf("Alexa.PowerController", ["powerState"]));
    if (c.has("luminosita")) cap.push(intf("Alexa.BrightnessController", ["brightness"]));
    if (c.has("colore")) cap.push(intf("Alexa.ColorController", ["color"]));
    if (c.has("bianco")) cap.push(intf("Alexa.ColorTemperatureController", ["colorTemperatureInKelvin"]));
    if (c.has("tempImpostata")) cap.push(intf("Alexa.ThermostatController", ["targetSetpoint", "thermostatMode"], { configuration: { supportedModes: ["HEAT", "COOL", "AUTO", "OFF"], supportsScheduling: false } }));
    if (d.stato.temp != null) cap.push(intf("Alexa.TemperatureSensor", ["temperature"]));
    if (c.has("posizione")) cap.push(intf("Alexa.PercentageController", ["percentage"]));
    if (cap.length < 2) continue;
    cap.push(intf("Alexa.EndpointHealth", ["connectivity"]));
    fuori.push({ endpointId: codifica(d.id), manufacturerName: "Dama Home", description: `${d.marca} in ${d.stanza || "casa"}`, friendlyName: d.nome.replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 100), displayCategories: [CATEG[d.tipo] || "OTHER"], cookie: {}, capabilities: cap });
  }
  for (const s of scene) fuori.push({ endpointId: codifica("scena:" + s.id), manufacturerName: "Dama Home", description: "Scena di Dama Home", friendlyName: s.nome.replace(/[^\p{L}\p{N} ]/gu, " ").trim(), displayCategories: ["SCENE_TRIGGER"], cookie: {}, capabilities: [intf("Alexa"), { ...intf("Alexa.SceneController"), supportsDeactivation: false }] });
  return fuori.slice(0, 300);
}
const kelvin = (p: number) => Math.round(2700 + (p / 100) * 3800);
export function proprieta(d: any) {
  const s = d.stato, t = new Date().toISOString(), p: any[] = [], c = new Set(d.comandi.map((x: any) => x.k));
  const m = (namespace: string, name: string, value: any) => p.push({ namespace, name, value, timeOfSample: t, uncertaintyInMilliseconds: 10_000 });
  if (c.has("acceso")) m("Alexa.PowerController", "powerState", s.acceso ? "ON" : "OFF");
  if (c.has("luminosita") && s.luminosita != null) m("Alexa.BrightnessController", "brightness", Math.round(s.luminosita));
  if (c.has("colore") && s.colore) m("Alexa.ColorController", "color", { hue: s.colore.h, saturation: s.colore.s / 100, brightness: (s.colore.v ?? 100) / 100 });
  if (c.has("bianco") && s.bianco != null) m("Alexa.ColorTemperatureController", "colorTemperatureInKelvin", kelvin(s.bianco));
  if (c.has("tempImpostata") && s.tempImpostata != null) { m("Alexa.ThermostatController", "targetSetpoint", { value: s.tempImpostata, scale: "CELSIUS" }); m("Alexa.ThermostatController", "thermostatMode", s.acceso === false ? "OFF" : /cool|cold/i.test(s.modalita || "") ? "COOL" : /heat|hot/i.test(s.modalita || "") ? "HEAT" : "AUTO"); }
  if (s.temp != null) m("Alexa.TemperatureSensor", "temperature", { value: s.temp, scale: "CELSIUS" });
  if (c.has("posizione") && s.posizione != null) m("Alexa.PercentageController", "percentage", Math.round(s.posizione));
  m("Alexa.EndpointHealth", "connectivity", { value: d.online ? "OK" : "UNREACHABLE" });
  return p;
}
/** Direttiva di Alexa → comando di Dama Home. */
export function daDirettiva(h: any, pay: any, d: any): { k: string; v: any } | null {
  const s = d.stato, n = h.name, lim = (x: number) => Math.max(0, Math.min(100, x));
  const scelta = (r: RegExp) => d.comandi.find((c: any) => c.k === "modalita")?.opz?.find((o: any) => r.test(o.v))?.v;
  if (n === "TurnOn") return { k: "acceso", v: true };
  if (n === "TurnOff") return { k: "acceso", v: false };
  if (n === "SetBrightness") return { k: "luminosita", v: pay.brightness };
  if (n === "AdjustBrightness") return { k: "luminosita", v: Math.max(1, lim((s.luminosita ?? 50) + pay.brightnessDelta)) };
  if (n === "SetColor") return { k: "colore", v: { h: Math.round(pay.color.hue), s: Math.round(pay.color.saturation * 100), v: Math.round((pay.color.brightness || 1) * 100) } };
  if (n === "SetColorTemperature") return { k: "bianco", v: lim(((pay.colorTemperatureInKelvin - 2700) / 3800) * 100) };
  if (n === "IncreaseColorTemperature") return { k: "bianco", v: lim((s.bianco ?? 50) + 20) };
  if (n === "DecreaseColorTemperature") return { k: "bianco", v: lim((s.bianco ?? 50) - 20) };
  if (n === "SetTargetTemperature") return { k: "tempImpostata", v: pay.targetSetpoint?.scale === "FAHRENHEIT" ? ((pay.targetSetpoint.value - 32) * 5) / 9 : pay.targetSetpoint?.value };
  if (n === "AdjustTargetTemperature") return { k: "tempImpostata", v: (s.tempImpostata ?? 21) + pay.targetSetpointDelta.value };
  if (n === "SetThermostatMode") { const m = pay.thermostatMode?.value; if (m === "OFF") return { k: "acceso", v: false }; const v = scelta(m === "COOL" ? /cool|cold/i : m === "HEAT" ? /heat|hot/i : /auto/i); return v ? { k: "modalita", v } : { k: "acceso", v: true }; }
  if (n === "SetPercentage") return { k: "posizione", v: pay.percentage };
  if (n === "AdjustPercentage") return { k: "posizione", v: lim((s.posizione ?? 50) + pay.percentageDelta) };
  return null;
}
export { codifica };
