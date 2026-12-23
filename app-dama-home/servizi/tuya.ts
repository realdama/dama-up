// Smart Life (piattaforma Tuya) e Klarstein: API ufficiali Tuya Cloud + canale eventi in tempo reale
import { createHmac, createHash, createDecipheriv } from "node:crypto";
import { conta, Errore, env } from "./base";
import type { Comando, Disp } from "./tipi";

export const REGIONI: Record<string, { n: string; api: string; mq: string }> = {
  eu: { n: "Europa centrale", api: "https://openapi.tuyaeu.com", mq: "wss://mqe.tuyaeu.com:8285/" },
  we: { n: "Europa occidentale", api: "https://openapi-weaz.tuyaeu.com", mq: "wss://mqe.tuyaeu.com:8285/" },
  us: { n: "America ovest", api: "https://openapi.tuyaus.com", mq: "wss://mqe.tuyaus.com:8285/" },
};
const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const md5 = (s: string) => createHash("md5").update(s).digest("hex");

/** Firma ufficiale Tuya: HMAC-SHA256(id + token + t + METODO\nsha256(corpo)\n\nindirizzo). */
export function firmaTuya(id: string, segreto: string, token: string, t: string, metodo: string, url: string, corpo: string) {
  return createHmac("sha256", segreto).update(id + token + t + [metodo, sha256(corpo), "", url].join("\n")).digest("hex").toUpperCase();
}
const ERRORI: Record<string, string> = {
  1004: "L'Access Secret non è giusto. Ricopialo dalla pagina Overview del progetto Tuya.",
  1005: "L'Access ID non è giusto. Ricopialo dalla pagina Overview del progetto Tuya.",
  2009: "L'Access ID non è giusto. Ricopialo dalla pagina Overview del progetto Tuya.",
  1106: "Il progetto Tuya non ha il permesso: controlla di aver collegato l'app Smart Life con il codice QR.",
  1114: "Il progetto Tuya accetta solo certi indirizzi: spegni la «IP Whitelist» nel progetto.",
  2007: "Il centro dati scelto non è quello del tuo account Smart Life. Scegli «Central Europe».",
  28841002: "Il periodo gratuito di Tuya (IoT Core) è scaduto: rinnovalo gratis su platform.tuya.com, poi premi Riprova.",
  28841004: "Le chiamate gratuite di Tuya di questo mese sono finite: ripartono il primo del mese.",
  28841101: "Manca un servizio nel progetto Tuya: autorizza «IoT Core» nella pagina Service API.",
  28841105: "Il progetto Tuya non è autorizzato: attiva «IoT Core» nella pagina Service API.",
  28841106: "Manca un servizio nel progetto Tuya: autorizza «IoT Video Live Stream» per vedere le telecamere.",
  2001: "Il dispositivo è spento o non è collegato a internet.",
  2008: "Questo dispositivo non accetta il comando richiesto.",
};
export class Tuya {
  private token = ""; private scade = 0; private inCorso: Promise<void> | null = null; api: string;
  constructor(public id: string, private segreto: string, public regione = "eu", private conto = "smartlife") { this.api = env.TUYA_API || (REGIONI[regione] || REGIONI.eu).api; }
  private async accedi() {
    if (this.token && Date.now() < this.scade) return;
    this.inCorso ??= (async () => {
      const r = await this.grezza("GET", "/v1.0/token?grant_type=1", "", false);
      this.token = r.access_token; this.scade = Date.now() + (r.expire_time - 120) * 1000;
    })().finally(() => { this.inCorso = null; });
    await this.inCorso;
  }
  private async grezza(metodo: string, url: string, corpo: string, conToken: boolean) {
    const t = String(Date.now()), tk = conToken ? this.token : "";
    const h: Record<string, string> = { client_id: this.id, sign: firmaTuya(this.id, this.segreto, tk, t, metodo, url, corpo), t, sign_method: "HMAC-SHA256", lang: "it" };
    if (tk) h.access_token = tk;
    if (corpo) h["Content-Type"] = "application/json";
    conta(this.conto);
    let j: any;
    try {
      const r = await fetch(this.api + url, { method: metodo, headers: h, body: corpo || undefined, signal: AbortSignal.timeout(15000) });
      j = await r.json();
    } catch (e: any) { throw new Errore("Tuya non risponde in questo momento.", 502, { rete: true }); }
    if (!j.success) throw new Errore(ERRORI[j.code] || `Tuya ha risposto: ${j.msg || "errore"} (${j.code})`, 502, { code: j.code });
    return j.result;
  }
  async chiedi(metodo: string, percorso: string, q: Record<string, any> = {}, corpo?: any): Promise<any> {
    await this.accedi();
    const k = Object.keys(q).sort(), url = percorso + (k.length ? "?" + k.map((x) => `${x}=${q[x]}`).join("&") : "");
    const b = corpo ? JSON.stringify(corpo) : "";
    try { return await this.grezza(metodo, url, b, true); }
    catch (e: any) {
      if (e?.dati?.code === 1010 || e?.dati?.code === 1011) { this.token = ""; await this.accedi(); return this.grezza(metodo, url, b, true); }
      throw e;
    }
  }
  async elenco() {
    const fuori: any[] = []; let ultima = "";
    for (let i = 0; i < 6; i++) {
      const r = await this.chiedi("GET", "/v1.0/iot-01/associated-users/devices", { size: 100, ...(ultima ? { last_row_key: ultima } : {}) });
      fuori.push(...(r?.devices || []));
      if (!r?.has_more || !r.last_row_key) break;
      ultima = r.last_row_key;
    }
    return fuori;
  }
  specifiche = (id: string) => this.chiedi("GET", `/v1.0/iot-03/devices/${id}/specification`);
  comanda = (id: string, commands: any[]) => this.chiedi("POST", `/v1.0/iot-03/devices/${id}/commands`, {}, { commands });
  video = async (id: string) => (await this.chiedi("POST", `/v1.0/devices/${id}/stream/actions/allocate`, {}, { type: "hls" }))?.url as string;
  stanze = async (casa: string) => {
    const r = await this.chiedi("GET", `/v1.0/homes/${casa}/rooms`), m: Record<string, string> = {};
    for (const s of (r?.rooms || []).slice(0, 25)) for (const d of (await this.chiedi("GET", `/v1.0/homes/${casa}/rooms/${s.room_id}/devices`)) || []) m[d.id] = s.name;
    return m;
  };
  scene = async (casa: string) => ((await this.chiedi("GET", `/v1.1/homes/${casa}/scenes`)) || []).filter((s: any) => s.enabled !== false);
  avviaScena = (casa: string, scena: string) => this.chiedi("POST", `/v1.0/homes/${casa}/scenes/${scena}/trigger`);
}

/* ================= canale in tempo reale (Message Service di Tuya) ================= */
export const passwordCanale = (id: string, segreto: string) => md5(id + md5(segreto)).slice(8, 24);
export function decifraMessaggio(dati: string, segreto: string, modo?: string) {
  const k = Buffer.from(segreto.slice(8, 24), "utf8"), b = Buffer.from(dati, "base64");
  if (modo === "aes_gcm") {
    const d = createDecipheriv("aes-128-gcm", k, b.subarray(0, 12)); d.setAuthTag(b.subarray(-16));
    return JSON.parse(Buffer.concat([d.update(b.subarray(12, -16)), d.final()]).toString("utf8"));
  }
  const d = createDecipheriv("aes-128-ecb", k, null);
  return JSON.parse(Buffer.concat([d.update(b), d.final()]).toString("utf8"));
}
export class CanaleTuya {
  vivo = false; private ws: any = null; private spento = false; private falliti = 0; private battito: any = null; ultimo = 0;
  constructor(private id: string, private segreto: string, private regione: string, private arrivo: (m: any) => void, private stato: (vivo: boolean) => void) { this.apri(); }
  private apri() {
    if (this.spento) return;
    const base = env.TUYA_MQ || (REGIONI[this.regione] || REGIONI.eu).mq;
    const url = `${base}ws/v2/consumer/persistent/${this.id}/out/event/${this.id}-sub?subscriptionType=Failover&ackTimeoutMillis=30000`;
    try { this.ws = new (WebSocket as any)(url, { headers: { username: this.id, password: passwordCanale(this.id, this.segreto) } }); } catch { return this.riprova(); }
    this.ws.onopen = () => { this.falliti = 0; this.vivo = true; this.stato(true); this.battito = setInterval(() => { try { this.ws.ping?.(this.id); } catch {} }, 30_000); };
    this.ws.onmessage = (e: any) => {
      try {
        const m = JSON.parse(String(e.data)); this.ultimo = Date.now();
        const p = JSON.parse(Buffer.from(m.payload, "base64").toString("utf8"));
        const d = decifraMessaggio(p.data, this.segreto, m.properties?.em);
        try { this.arrivo(d); } catch (x) { console.warn("Messaggio Tuya non gestito", String(x).slice(0, 120)); }
        this.ws.send(JSON.stringify({ messageId: m.messageId }));
      } catch (x) { console.warn("Messaggio Tuya illeggibile", String(x).slice(0, 120)); }
    };
    this.ws.onclose = () => { clearInterval(this.battito); const era = this.vivo; this.vivo = false; if (era) this.stato(false); this.riprova(); };
    this.ws.onerror = () => {};
  }
  private riprova() { if (this.spento) return; this.falliti++; setTimeout(() => this.apri(), Math.min(10 * 60_000, 3000 * 2 ** Math.min(this.falliti, 8))); }
  chiudi() { this.spento = true; clearInterval(this.battito); try { this.ws?.close(); } catch {} this.vivo = false; }
}

/* ================= traduzione dei dispositivi ================= */
const CAT: Record<string, string> = {
  dj: "luce", dd: "luce", xdd: "luce", fwd: "luce", dc: "luce", gyd: "luce", tyndj: "luce", fsd: "luce", tgq: "luce", tgkg: "luce", hxd: "luce", ykq: "luce", sxd: "luce",
  kg: "interruttore", tdq: "interruttore", dlq: "interruttore", cjkg: "interruttore", ckqdkg: "interruttore", wxkg: "sensore", cz: "presa", pc: "presa", qjdcz: "presa", zndb: "contatore",
  cl: "tapparella", clkg: "tapparella", jdcljqr: "tapparella", ckmkzq: "cancello", mc: "tapparella",
  kt: "clima", ktkzq: "clima", wk: "termostato", wkf: "termostato", wkcz: "termostato", qn: "riscaldamento", rs: "riscaldamento", dr: "riscaldamento", znrb: "riscaldamento", bgl: "riscaldamento",
  cs: "deumidificatore", jsq: "umidificatore", xxj: "umidificatore", kj: "purificatore", fs: "ventilatore", fskg: "ventilatore", yyj: "cucina", dcl: "cucina", kfj: "cucina", bh: "cucina", mb: "cucina", kx: "cucina", ks: "cucina", mzj: "cucina", cwysj: "animali", cwwsq: "animali", msp: "animali", sd: "robot",
  sp: "telecamera", mcs: "sensore", pir: "sensore", hps: "sensore", ywbj: "sensore", rqbj: "sensore", cobj: "sensore", sj: "sensore", wsdcg: "sensore", ldcg: "sensore", zd: "sensore", pm2_5: "sensore", co2bj: "sensore", sgbj: "sirena", mal: "sirena", sos: "sensore",
  ms: "serratura", jtmspro: "serratura", bxx: "serratura", gyms: "serratura", hotelms: "serratura", sfkzq: "irrigazione", ggq: "irrigazione", wnykq: "altro", infrared_ac: "clima", infrared_tv: "tv",
};
const NOMI: Record<string, string> = {
  mode: "Modalità", work_mode: "Modalità", windspeed: "Ventola", fan_speed_enum: "Ventola", fan_speed: "Ventola", child_lock: "Blocco bambini", lock: "Blocco tasti", anion: "Ionizzatore", swing: "Oscillazione", switch_horizontal: "Oscillazione orizzontale", switch_vertical: "Oscillazione verticale", countdown: "Spegnimento a tempo", countdown_set: "Spegnimento a tempo", countdown_1: "Spegnimento a tempo", light: "Luce del dispositivo", light_mode: "Luce di stato", relay_status: "Dopo un blackout", sleep: "Notte", eco: "Risparmio", eco_mode: "Risparmio", boost: "Turbo", level: "Livello", dehumidify_set_value: "Umidità desiderata", dehumidify_set_enum: "Umidità desiderata", humidity_set: "Umidità desiderata", temp_unit_convert: "Unità di misura", purify: "Purificazione", uv: "Luce UV", wet: "Umidificazione", drying: "Asciugatura", scene_data: "Scena", motion_switch: "Rileva movimento", decibel_switch: "Rileva rumore", basic_private: "Privacy", basic_nightvision: "Visione notturna", basic_flip: "Capovolgi immagine", basic_indicator: "Luce di stato", record_switch: "Registrazione", record_mode: "Tipo di registrazione", motion_sensitivity: "Sensibilità movimento", motion_tracking: "Segui il movimento", siren_switch: "Sirena", floodlight_switch: "Faro", floodlight_lightness: "Intensità faro", humanoid_filter: "Avvisa solo per le persone", ipc_auto_siren: "Sirena automatica", nightvision_mode: "Visione notturna", suction: "Aspirazione", direction_control: "Direzione", seek: "Trova il robot", volume_set: "Volume", muffling: "Silenzia", fault: "Guasto", filter_reset: "Azzera filtro", frost: "Antigelo", window_check: "Finestra aperta", upper_temp: "Temperatura massima", lower_temp: "Temperatura minima", temp_correction: "Correzione temperatura", heat: "Riscaldamento", power_go: "Avvio pulizia", spray_mode: "Vapore", shake: "Oscillazione", auto_clean: "Pulizia automatica", health: "Aria sana", beep: "Suoni", switch_sound: "Suoni", start: "Avvio", warm: "Mantieni caldo", temp_setting_quick_c: "Temperatura rapida", feed_num: "Porzioni", manual_feed: "Porzioni da dare", slow_feed: "Cibo lento", control_back: "Inverti motore",
};
const VALORI: Record<string, string> = {
  auto: "Automatica", cold: "Freddo", cool: "Freddo", hot: "Caldo", heat: "Caldo", wet: "Deumidifica", dry: "Deumidifica", wind: "Ventola", fan: "Ventola", eco: "Risparmio", sleep: "Notte", manual: "Manuale", smart: "Intelligente", low: "Bassa", mid: "Media", middle: "Media", medium: "Media", high: "Alta", mute: "Silenziosa", quiet: "Silenziosa", strong: "Forte", turbo: "Turbo", white: "Bianco", colour: "Colore", scene: "Scena", music: "Musica", standby: "In attesa", chargego: "Torna alla base", part: "Zona", spiral: "A spirale", single: "Singola", wall_follow: "Lungo i muri", random: "Casuale", cancel: "Spento", off: "Spento", on: "Acceso", open: "Apri", close: "Chiudi", stop: "Ferma", laundry: "Bucato", clothes_dry: "Bucato", continuous: "Continua", purify: "Purifica", holiday: "Vacanza", program: "Programma", comfort: "Comfort", power_off: "Spento", power_on: "Acceso", last: "Come prima", memory: "Come prima", forward: "Avanti", backward: "Indietro", turn_left: "Sinistra", turn_right: "Destra", normal: "Normale", natural: "Naturale", nature: "Naturale", baby: "Bimbi", relay: "Come l'interruttore", pos: "Posizione", none: "Nessuna", max: "Massima", gentle: "Delicata",
  "1h": "1 ora", "2h": "2 ore", "3h": "3 ore", "4h": "4 ore", "5h": "5 ore", "6h": "6 ore", "8h": "8 ore", "12h": "12 ore",
};
const bello = (s: string) => { const t = s.replace(/_/g, " ").trim(); return t.charAt(0).toUpperCase() + t.slice(1); };
const nomeValore = (v: string) => VALORI[String(v).toLowerCase()] || (/^\d+$/.test(v) ? v : bello(String(v)));
const primo = (e: Record<string, any>, c: string[]) => c.find((x) => x in e);

export type Mappa = Record<string, { c: string; min?: number; max?: number; s?: number; v2?: boolean; t?: string }>;

/** Dalle specifiche Tuya ricava comandi comprensibili e la mappa per tradurli. */
export function descriviTuya(d: any, spec: any): Pick<Disp, "tipo" | "marca" | "comandi"> & { mappa: Mappa } {
  const F: Record<string, any> = {}, S: Record<string, any> = {};
  for (const f of spec?.functions || []) F[f.code] = { t: f.type, v: leggi(f.values) };
  for (const f of spec?.status || []) S[f.code] = { t: f.type, v: leggi(f.values) };
  const cat = spec?.category || d.category || "", mappa: Mappa = {}, comandi: Comando[] = [], usati = new Set<string>();
  const st = new Set((d.status || []).map((x: any) => x.code));
  let tipo = CAT[cat] || "altro";
  if (tipo === "telecamera" && (/citofon|doorbell|campanell|videocit|bell/i.test(`${d.name} ${d.product_name}`) || st.has("doorbell_active") || S.doorbell_active || S.doorbell_ring_exist)) tipo = "citofono";
  const usa = (k: string, c: string, x: any = {}) => { mappa[k] = { c, ...x }; usati.add(c); };

  const acc = primo(F, ["switch_led", "switch", "switch_1", "power", "Power", "led_switch", "power_go", "switch_on"]);
  if (acc && F[acc].t === "Boolean") { usa("acceso", acc); comandi.push({ k: "acceso", t: "interruttore", n: "Accensione" }); }
  if (tipo === "tapparella" || tipo === "cancello") {
    const c = primo(F, ["control", "mach_operate"]);
    if (c) { usa("apri", c, { t: "enum" }); comandi.push({ k: "apri", t: "pulsanti", n: "Movimento", opz: [{ v: "open", n: "Apri" }, { v: "stop", n: "Ferma" }, { v: "close", n: "Chiudi" }] }); }
    const p = primo(F, ["percent_control", "position"]);
    if (p) { usa("posizione", p, lim(F[p])); comandi.push({ k: "posizione", t: "cursore", n: "Apertura", min: 0, max: 100, step: 5, u: "%" }); }
  }
  const br = primo(F, ["bright_value_v2", "bright_value", "bright_value_1", "floodlight_lightness"]);
  if (br && tipo !== "telecamera" && tipo !== "citofono") { usa("luminosita", br, lim(F[br])); comandi.push({ k: "luminosita", t: "cursore", n: "Luminosità", min: 1, max: 100, step: 1, u: "%" }); }
  const tc = primo(F, ["temp_value_v2", "temp_value"]);
  if (tc) { usa("bianco", tc, lim(F[tc])); comandi.push({ k: "bianco", t: "cursore", n: "Tono del bianco", min: 0, max: 100, step: 1, u: "%", stile: "bianco" }); }
  const co = primo(F, ["colour_data_v2", "colour_data"]);
  if (co) { usa("colore", co, { v2: co === "colour_data_v2" || /1000/.test(JSON.stringify(F[co].v)) }); comandi.push({ k: "colore", t: "colore", n: "Colore" }); }
  if (F.work_mode && (br || tc || co)) usa("lavoro", "work_mode", { t: "enum" });
  const ts = primo(F, ["temp_set", "temp_setting", "set_temp", "temp_set_c"]);
  if (ts) { const l = lim(F[ts]), k = 10 ** (l.s || 0); usa("tempImpostata", ts, l); comandi.push({ k: "tempImpostata", t: "cursore", n: "Temperatura desiderata", min: (l.min ?? 16) / k, max: (l.max ?? 30) / k, step: Math.max((F[ts].v?.step || 1) / k, 0.1), u: "°", stile: "gradi" }); }
  const hs = primo(F, ["dehumidify_set_value", "humidity_set"]);
  if (hs) { const l = lim(F[hs]); usa("umiditaImpostata", hs, l); comandi.push({ k: "umiditaImpostata", t: "cursore", n: "Umidità desiderata", min: l.min ?? 30, max: l.max ?? 80, step: F[hs].v?.step || 5, u: "%" }); }
  const mo = F.mode?.t === "Enum" ? "mode" : !usati.has("work_mode") && F.work_mode?.t === "Enum" ? "work_mode" : "";
  if (mo) { usa("modalita", mo, { t: "enum" }); comandi.push({ k: "modalita", t: "scelta", n: "Modalità", opz: (F[mo].v?.range || []).map((v: string) => ({ v, n: nomeValore(v) })) }); }
  const fa = primo(F, ["fan_speed_enum", "windspeed", "fan_speed", "suction"]);
  if (fa && F[fa].t === "Enum") { usa("ventola", fa, { t: "enum" }); comandi.push({ k: "ventola", t: "scelta", n: fa === "suction" ? "Aspirazione" : "Ventola", opz: (F[fa].v?.range || []).map((v: string) => ({ v, n: nomeValore(v) })) }); }

  // letture
  for (const [k, c] of [["temp", ["temp_current", "va_temperature", "temp_indoor", "temperature_current", "temp_floor"]], ["umidita", ["humidity_value", "va_humidity", "humidity_current", "humidity_indoor"]], ["potenza", ["cur_power"]], ["energia", ["total_forward_energy", "forward_energy_total"]], ["batteria", ["battery_percentage", "va_battery", "residual_electricity", "wireless_electricity", "electricity_left"]], ["posizione", ["percent_state"]]] as [string, string[]][]) {
    const x = c.find((y) => S[y] || st.has(y));
    if (x) { usati.add(x); mappa["l_" + k] = { c: x, ...lim(S[x] || F[x] || { v: {} }), t: S[x]?.t }; }
  }
  // prese e interruttori con più uscite, e tutto il resto che il dispositivo sa fare
  for (const [c, f] of Object.entries(F)) {
    if (usati.has(c) || /^(scene_data|music_data|control_data|random_time|cycle_time|switch_inching|temp_set_f|temp_unit|.*_f|remote_no_dp_key|ptz_|zoom_|sd_format|scene_|dreamlight|segment|flight_|rhythm_|sleep_mode|wakeup_|timer|switch_type|power_memory|do_not_disturb|initiative_message|device_restart|bell_|.*_raw|ip_|wireless_|rtsp|cruise|memory_point|ipc_work|alarm_message|movement_detect_pic)/.test(c)) continue;
    const k = "x:" + c, n = /^switch_(\d)$/.test(c) ? `Uscita ${c.slice(7)}` : /^switch_usb(\d)$/.test(c) ? `Porta USB ${c.slice(10)}` : NOMI[c] || bello(c);
    if (f.t === "Boolean") comandi.push({ k, t: "interruttore", n, extra: !/^switch_/.test(c) });
    else if (f.t === "Enum" && f.v?.range?.length > 1 && f.v.range.length <= 14) comandi.push({ k, t: "scelta", n, extra: true, opz: f.v.range.map((v: string) => ({ v, n: nomeValore(v) })) });
    else if (f.t === "Integer" && f.v?.max > f.v?.min) { const q = 10 ** (f.v.scale || 0); comandi.push({ k, t: "cursore", n, extra: true, min: f.v.min / q, max: f.v.max / q, step: (f.v.step || 1) / q, u: unita(f.v.unit, c) }); }
    else continue;
    mappa[k] = { c, s: f.v?.scale || 0, t: f.t };
  }
  if (tipo === "altro" && mappa.acceso) tipo = "interruttore";
  if (["telecamera", "citofono"].includes(tipo) && Object.keys(F).some((c) => c.startsWith("ptz_"))) comandi.push({ k: "ptz", t: "ptz", n: "Muovi" });
  const testo = `${d.name} ${d.product_name} ${d.custom_name || ""} ${d.model || ""}`;
  const marca = /klarstein|bornholm|wonderwall|dryfy|kraftwerk|hot spot|heatpal|metrobreeze|new breeze|skyscraper|arktica|iceblock|grandezza|berlin brands|chal-?tec/i.test(testo) ? "Klarstein" : "Smart Life";
  return { tipo, marca, comandi, mappa };
}
const leggi = (s: any) => { if (s && typeof s === "object") return s; try { return JSON.parse(s || "{}"); } catch { return {}; } };
const lim = (f: any) => ({ min: f?.v?.min, max: f?.v?.max, s: f?.v?.scale || 0 });
const unita = (u: string, c: string) => (/℃|°C/.test(u || "") ? "°" : u === "s" || /countdown/.test(c) ? "s" : u && u.length < 5 ? u : "");
const pct = (v: number, m: any) => { const a = m.min ?? 0, b = m.max ?? 100; return Math.max(0, Math.min(100, Math.round(((v - a) / (b - a || 1)) * 100))); };
const dapct = (p: number, m: any) => { const a = m.min ?? 0, b = m.max ?? 100; return Math.round(a + (Math.max(0, Math.min(100, p)) / 100) * (b - a)); };

/** Stato leggibile a partire dai codici Tuya. Funziona anche con aggiornamenti parziali. */
export function statoTuya(codici: any[], mappa: Mappa): Record<string, any> {
  const s: Record<string, any> = {}, v: Record<string, any> = {};
  for (const c of codici || []) v[c.code] = c.value;
  for (const [k, m] of Object.entries(mappa)) {
    if (!(m.c in v)) continue;
    const x = v[m.c];
    if (k === "acceso") s.acceso = !!x;
    else if (k === "luminosita" || k === "bianco" || k === "posizione") s[k] = pct(Number(x), m);
    else if (k === "l_posizione") s.posizione = pct(Number(x), { min: m.min ?? 0, max: m.max ?? 100 });
    else if (k === "tempImpostata" || k === "l_temp" || k === "l_potenza" || k === "l_energia" || k === "l_umidita") {
      let n = Number(x) / 10 ** (m.s || 0);
      if (k === "l_potenza" && m.s == null) n = Number(x) / 10;
      s[k.replace("l_", "")] = Math.round(n * 100) / 100;
    } else if (k === "l_batteria") s.batteria = typeof x === "number" ? Math.round(x / 10 ** (m.s || 0)) : null;
    else if (k === "colore") { const o = leggi(x), q = m.v2 ? 10 : 2.55; if (o.h != null) s.colore = { h: Math.round(o.h), s: Math.round(o.s / q), v: Math.round(o.v / q) }; }
    else if (k === "apri" || k === "lavoro") { /* non sono stati da mostrare */ }
    else if (k.startsWith("x:")) s[k] = m.t === "Integer" ? Number(x) / 10 ** (m.s || 0) : x;
    else s[k] = x;
  }
  if ("work_mode" in v) s.modoLuce = v.work_mode;
  if ("doorcontact_state" in v) s.aperto = !!v.doorcontact_state;
  if ("pir" in v) s.movimento = v.pir === "pir";
  if ("presence_state" in v) s.movimento = v.presence_state !== "none";
  if ("smoke_sensor_status" in v || "smoke_sensor_state" in v) s.fumo = ["alarm", "1"].includes(String(v.smoke_sensor_status ?? v.smoke_sensor_state));
  if ("gas_sensor_status" in v || "gas_sensor_state" in v) s.gas = ["alarm", "1"].includes(String(v.gas_sensor_status ?? v.gas_sensor_state));
  if ("co_status" in v || "co_state" in v) s.gas = ["alarm", "1"].includes(String(v.co_status ?? v.co_state));
  if ("watersensor_state" in v) s.acqua = ["alarm", "1"].includes(String(v.watersensor_state));
  if ("battery_state" in v && s.batteria == null) s.batteria = ({ low: 10, middle: 50, high: 100 } as any)[v.battery_state] ?? null;
  if ("doorbell_active" in v && v.doorbell_active) s.suonato = Date.now();
  if ("fault" in v && typeof v.fault === "number" && v.fault > 0) s.guasto = true; else if ("fault" in v) s.guasto = false;
  return s;
}
const PTZ: Record<string, string> = { su: "0", destra: "2", giu: "4", sinistra: "6" };
/** Comando dell'app → comandi Tuya. */
export function comandiTuya(k: string, val: any, mappa: Mappa, stato: any): any[] {
  if (k === "ptz") return val === "ferma" ? [{ code: "ptz_stop", value: true }] : [{ code: "ptz_control", value: PTZ[val] ?? "0" }];
  const m = mappa[k];
  if (!m) throw new Errore("Questo dispositivo non ha quel comando.");
  if (k === "luminosita") {
    if (stato?.modoLuce === "colour" && mappa.colore && stato.colore) return comandiTuya("colore", { ...stato.colore, v: val }, mappa, stato);
    return [...accendi(mappa, stato), { code: m.c, value: dapct(val, m) }];
  }
  const lavoro = (v: string) => (mappa.lavoro ? [{ code: "work_mode", value: v }] : []);
  if (k === "bianco") return [...accendi(mappa, stato), ...lavoro("white"), { code: m.c, value: dapct(val, m) }];
  if (k === "colore") { const q = m.v2 ? 10 : 2.55; return [...accendi(mappa, stato), ...lavoro("colour"), { code: m.c, value: { h: Math.round(val.h), s: Math.round(val.s * q), v: Math.round((val.v ?? 100) * q) } }]; }
  if (k === "posizione") return [{ code: m.c, value: dapct(val, { min: m.min ?? 0, max: m.max ?? 100 }) }];
  if (k === "tempImpostata") return [{ code: m.c, value: Math.round(Number(val) * 10 ** (m.s || 0)) }];
  if (k.startsWith("x:") && m.t === "Integer") return [{ code: m.c, value: Math.round(Number(val) * 10 ** (m.s || 0)) }];
  if (k === "umiditaImpostata") return [{ code: m.c, value: Math.round(Number(val)) }];
  if (k === "acceso" || typeof val === "boolean") return [{ code: m.c, value: !!val }];
  return [{ code: m.c, value: val }];
}
const accendi = (m: Mappa, s: any) => (m.acceso && s?.acceso === false ? [{ code: m.acceso.c, value: true }] : []);
