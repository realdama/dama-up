// Imou Life: Open Platform ufficiale (telecamere, citofoni, sirene, prese, sensori)
import { createHash, randomBytes } from "node:crypto";
import { attendi, conta, Errore, env } from "./base";
import type { Comando, Disp } from "./tipi";

export const REGIONI_IMOU: Record<string, { n: string; host: string }> = {
  fk: { n: "Europa", host: "openapi-fk.easy4ip.com" }, sg: { n: "Asia", host: "openapi-sg.easy4ip.com" }, or: { n: "America", host: "openapi-or.easy4ip.com" },
};
const ERR: Record<string, string> = {
  SN1001: "L'App Secret di Imou non è giusto. Ricopialo da open.imoulife.com.", SN1002: "L'App ID o l'App Secret di Imou non è giusto.", SN1004: "L'App ID di Imou non esiste. Ricopialo da open.imoulife.com.",
  OP1009: "Il tuo account Imou non ha il permesso su questo dispositivo.", OP1013: "Le chiamate gratuite di Imou di questo mese sono finite: ripartono il primo del mese.",
  DV1007: "La telecamera è spenta o senza internet.", DV1030: "La telecamera a batteria sta dormendo: riprova tra qualche secondo.", LV1003: "La diretta non è disponibile su questa telecamera.",
};
export const firmaImou = (tempo: number, nonce: string, segreto: string) => createHash("md5").update(`time:${tempo},nonce:${nonce},appSecret:${segreto}`).digest("hex");
export class Imou {
  private token = ""; private scade = 0; private base: string; private attesa: Promise<void> | null = null;
  constructor(public id: string, private segreto: string, regione = "fk", private conto = "imou") { this.base = env.IMOU_API || `https://${(REGIONI_IMOU[regione] || REGIONI_IMOU.fk).host}`; }
  private async grezza(metodo: string, params: any) {
    const time = Math.round(Date.now() / 1000), nonce = randomBytes(16).toString("hex");
    conta(this.conto);
    let j: any;
    try {
      const r = await fetch(`${this.base}/openapi/${metodo}`, { method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(20000),
        body: JSON.stringify({ system: { ver: "1.0", sign: firmaImou(time, nonce, this.segreto), appId: this.id, time, nonce }, params, id: randomBytes(8).toString("hex") }) });
      j = await r.json();
    } catch { throw new Errore("Imou non risponde in questo momento.", 502, { rete: true }); }
    const c = String(j?.result?.code ?? "");
    if (c !== "0") throw new Errore(ERR[c] || `Imou ha risposto: ${j?.result?.msg || "errore"} (${c})`, 502, { code: c });
    return j.result.data || {};
  }
  private async accedi() {
    if (this.token && Date.now() < this.scade) return;
    this.attesa ??= (async () => {
      const d = await this.grezza("accessToken", {});
      this.token = d.accessToken; this.scade = Date.now() + Math.max(600, (Number(d.expireTime) || 86400) - 600) * 1000;
      if (d.currentDomain && !env.IMOU_API) this.base = /^https?:/.test(d.currentDomain) ? d.currentDomain.replace(/^http:/, "https:").replace(/\/+$/, "") : `https://${d.currentDomain}`;
    })().finally(() => { this.attesa = null; });
    await this.attesa;
  }
  async chiedi(metodo: string, params: any = {}): Promise<any> {
    await this.accedi();
    try { return await this.grezza(metodo, { ...params, token: this.token }); }
    catch (e: any) { if (e?.dati?.code === "TK1002") { this.token = ""; await this.accedi(); return this.grezza(metodo, { ...params, token: this.token }); } throw e; }
  }
  async elenco() {
    const f: any[] = [];
    for (let p = 1; p < 6; p++) { const d = await this.chiedi("v2/device.detail.page", { page: p, pageSize: 50 }); f.push(...(d.deviceList || [])); if ((d.deviceList || []).length < 50) break; }
    return f;
  }
  private dove = (m: any, canale = true) => ({ deviceId: m.d, ...(m.p ? { productId: m.p } : {}), ...(canale && m.c != null ? { channelId: String(m.c) } : {}) });
  leggi = async (m: any, prop: string[]) => {
    const fuori: Record<string, any> = {};
    for (const disp of [true, false]) {
      const q = prop.filter((x) => DISPOSITIVO.has(x) === disp);
      for (let i = 0; i < q.length; i += 8) try { Object.assign(fuori, (await this.chiedi("v2/device.property.get", { ...this.dove(m, !disp), properties: q.slice(i, i + 8) })).properties || {}); } catch (e: any) { if (!["DV1026", "DV1049"].includes(e?.dati?.code)) throw e; }
    }
    return fuori;
  };
  imposta = (m: any, id: string, v: any) => this.chiedi("v2/device.property.set", { ...this.dove(m, !DISPOSITIVO.has(id)), properties: { [id]: v } });
  servizio = (m: any, serviceId: string, inputData: any) => this.chiedi("v2/device.service.invoke", { ...this.dove(m), serviceId, inputData });
  async muovi(m: any, dir: string) {
    const caps: string[] = m.caps || [];
    if (caps.includes("ptz.aim.step")) return this.servizio(m, "ptz.aim.step", { operator: ({ su: "3", giu: "4", sinistra: "1", destra: "2" } as any)[dir], zoom: "1" });
    if (caps.includes("ptz.aim.relative")) return this.servizio(m, "ptz.aim.relative", { horizontal: dir === "sinistra" ? "-0.5" : dir === "destra" ? "0.5" : "0", vertical: dir === "su" ? "0.5" : dir === "giu" ? "-0.5" : "0", zoom: "0", duration: 500 });
    return this.chiedi("controlMovePTZ", { deviceId: m.d, channelId: String(m.c), operation: ({ su: "0", giu: "1", sinistra: "2", destra: "3" } as any)[dir], duration: "600" });
  }
  async foto(m: any) {
    const d = await this.chiedi("setDeviceSnapEnhanced", { deviceId: m.d, channelId: String(m.c) });
    if (!d.url) throw new Errore("La telecamera non ha mandato la foto.", 502);
    for (let i = 0; i < 5; i++) {
      await attendi(i ? 1800 : 2500);
      const r = await fetch(d.url, { signal: AbortSignal.timeout(12000) }).catch(() => null);
      if (r?.ok) { const b = Buffer.from(await r.arrayBuffer()); if (b.length > 1500 && b[0] === 0xff && b[1] === 0xd8) return b; }
    }
    throw new Errore("La foto non è ancora pronta: riprova tra poco.", 502);
  }
  async diretta(m: any): Promise<string> {
    const p = { deviceId: m.d, channelId: String(m.c) };
    let d: any;
    try { d = await this.chiedi("getLiveStreamInfo", p); }
    catch (e: any) { if (e?.dati?.code !== "LV1002") throw e; }
    if (!d?.streams?.length) { try { d = await this.chiedi("bindDeviceLive", { ...p, streamId: 1 }); } catch (e: any) { if (e?.dati?.code !== "LV1001") throw e; d = await this.chiedi("getLiveStreamInfo", p); } }
    const s = (d.streams || []).filter((x: any) => typeof x.hls === "string"), sic = s.filter((x: any) => x.hls.startsWith("https"));
    const u = (sic.find((x: any) => x.streamId === 1) || sic[0] || s[0])?.hls;
    if (!u) throw new Errore("Imou non ha dato l'indirizzo della diretta.", 502);
    return u;
  }
  avvisi = (url: string | null) => this.chiedi("setMessageCallback", url ? { status: "on", callbackUrl: url, callbackFlag: "alarm,deviceStatus", basePush: "2" } : { status: "off", basePush: "2" });
}
const DISPOSITIVO = new Set(["light.indicator.enabled", "control.outlet.enabled", "control.outlet.overchargeProtection", "audio.volume.level", "power.battery.level", "power.battery.info", "storage.local.capacity", "detection.door.contactState", "detection.environment.temperature", "detection.environment.humidity", "power.outlet.energy"]);
const VOCI: [string, string, string, boolean?][] = [
  ["control.outlet.enabled", "acceso", "Accensione"], ["privacy.cover.enabled", "privacy", "Privacy (telecamera coperta)"], ["detection.motion.enabled", "rileva", "Avvisi di movimento"], ["detection.intrusion.enabled", "rileva", "Avvisi di intrusione"], ["light.white.enabled", "faro", "Faro"],
  ["detection.person.enabled", "x:persone", "Riconosci le persone", true], ["detection.pet.enabled", "x:animali", "Riconosci gli animali", true], ["detection.sound.enabled", "x:rumori", "Avvisi di rumore", true], ["detection.person.tracking", "x:segui", "Segui chi si muove", true], ["detection.siren.linkage", "x:sirauto", "Sirena automatica", true], ["light.white.linkage", "x:farauto", "Faro automatico", true], ["audio.mic.enabled", "x:microfono", "Microfono", true], ["light.indicator.enabled", "x:led", "Luce di stato", true], ["image.orient.enabled", "x:capovolgi", "Capovolgi immagine", true], ["detection.pir.enabled", "x:pir", "Sensore di presenza", true],
];
const lista = (x: any): string[] => (Array.isArray(x) ? x.map((y) => (typeof y === "string" ? y : y?.id || y?.capabilityId || "")) : typeof x === "string" ? x.split(/[,;\s]+/) : []).filter(Boolean);
export function descriviImou(d: any): Disp[] {
  const canali = d.channelList?.length ? d.channelList : [null], sullo = lista(d.capabilityIds);
  return canali.map((c: any) => {
    const caps = [...new Set([...sullo, ...(c ? lista(c.capabilityIds) : [])])], ab = `${d.deviceAbility || ""},${c?.channelAbility || ""}`;
    const testo = `${d.deviceName} ${c?.channelName || ""} ${d.deviceModel || ""}`;
    const comandi: Comando[] = [], mappa: any = { d: d.deviceId, p: d.productId || "", c: c ? c.channelId : null, caps, prop: {} };
    for (const [id, k, n, extra] of VOCI) if (caps.includes(id) && !mappa.prop[k]) { mappa.prop[k] = id; comandi.push({ k, t: "interruttore", n, extra: !!extra }); }
    const tele = !!c && !caps.includes("control.outlet.enabled");
    if (tele && (caps.some((x) => x.startsWith("ptz.aim")) || /\bPTZ?\b|PT1/.test(ab))) comandi.push({ k: "ptz", t: "ptz", n: "Muovi" });
    if (caps.includes("detection.siren.start")) comandi.push({ k: "sirena", t: "pulsanti", n: "Sirena", opz: [{ v: "suona", n: "Suona" }, { v: "ferma", n: "Ferma" }] });
    const tipo = tele ? (/\bDB\d|doorbell|citofon|campanell|bell/i.test(testo) ? "citofono" : "telecamera") : caps.includes("control.outlet.enabled") ? "presa" : caps.some((x) => /detection\.(door|environment)/.test(x)) ? "sensore" : caps.includes("detection.arming.mode") ? "sirena" : "altro";
    const nome = c && canali.length > 1 ? c.channelName || `${d.deviceName} ${c.channelId}` : d.deviceName || c?.channelName || "Imou";
    return { id: `imou:${d.deviceId}${c ? ":" + c.channelId : ""}`, servizio: "imou", rif: d.deviceId, nome, marca: "Imou", tipo, online: /online|sleep/i.test(c?.channelStatus || d.deviceStatus || ""), stato: { dorme: /sleep/i.test(c?.channelStatus || d.deviceStatus || "") || undefined }, comandi, mappa };
  });
}
export const LETTURE = (m: any): string[] => [...Object.values(m.prop || {}) as string[], ...["power.battery.level", "power.battery.info", "detection.door.contactState", "detection.environment.temperature", "detection.environment.humidity"].filter((x) => (m.caps || []).includes(x))];
const acceso = (v: any) => v === true || v === 1 || v === "1" || v === "on" || v === "true";
export function statoImou(p: Record<string, any>, m: any) {
  const s: Record<string, any> = {};
  for (const [k, id] of Object.entries(m.prop || {})) if ((id as string) in p) s[k] = acceso(p[id as string]);
  const b = p["power.battery.level"] ?? (Array.isArray(p["power.battery.info"]) ? p["power.battery.info"].find((x: any) => x?.elecPercent != null)?.elecPercent : undefined);
  if (typeof b === "number") s.batteria = b;
  if ("detection.door.contactState" in p) s.aperto = acceso(p["detection.door.contactState"]);
  if (p["detection.environment.temperature"] != null) s.temp = Number(p["detection.environment.temperature"]);
  if (p["detection.environment.humidity"] != null) s.umidita = Number(p["detection.environment.humidity"]);
  return s;
}
const TIPI: [RegExp, string, string][] = [[/doorbell|callnotanswered|beltel|ring|call/i, "campanello", "Hanno suonato al citofono"], [/human|person/i, "persona", "Ho visto una persona"], [/pet|animal/i, "movimento", "Ho visto un animale"], [/car|vehicle/i, "movimento", "Ho visto un veicolo"], [/smoke|fire/i, "allarme", "Possibile fumo o fuoco"], [/water|leak/i, "allarme", "Possibile perdita d'acqua"], [/baby|cry/i, "movimento", "Sento piangere"], [/sound|noise|audio/i, "movimento", "Ho sentito un rumore"], [/videomotion|motion|pir|intrusion|crossline|linger|move/i, "movimento", "Ho visto un movimento"], [/open.*door|door/i, "apertura", "Una porta si è aperta"]];
/** Messaggio in arrivo da Imou → evento comprensibile. */
export function messaggioImou(b: any): { id: string; canale: string; tipo: string; testo: string; online?: boolean; foto?: string } | null {
  const id = b?.did || b?.deviceId, t = String(b?.msgType || b?.eventId || b?.labelType || "");
  if (!id || !t) return null;
  const canale = String(b.cid ?? b.channelId ?? "0");
  if (/^(online|offline)$/i.test(t)) return { id, canale, tipo: "stato", testo: "", online: /online/i.test(t) };
  if (/storage|upgrade|iotProperty|numberstat|electricity|property\.report|share|authori|openCamera|closeCamera|sleep|bindDevice/i.test(t)) return null;
  const x = TIPI.find(([r]) => r.test(t));
  return { id, canale, tipo: x?.[1] || "movimento", testo: x?.[2] || "Avviso della telecamera", foto: Array.isArray(b.picurl) ? b.picurl[0] : b.picurl || b.thumbUrl };
}
