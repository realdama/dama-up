// Finti server dei servizi, per le prove: controllano le firme con un calcolo indipendente da quello dell'app.
import { createHash, createHmac, createCipheriv, randomBytes } from "node:crypto";
const P = Number(process.env.FINTI || 4400);
export const TU = { id: "abcdefghij1234567890", segreto: "0123456789abcdef0123456789abcdef" }, IM = { id: "lcapp001", segreto: "segretoimou1234567890" };
const md5 = (s: string) => createHash("md5").update(s).digest("hex"), h256 = (s: string) => createHash("sha256").update(s).digest("hex");
const st = (o: any) => Object.entries(o).map(([code, value]) => ({ code, value }));
const F = (code: string, type: string, values: any) => ({ code, type, values: JSON.stringify(values) });
const tuya: any[] = [
  { id: "t1", name: "Luce Soggiorno", category: "dj", online: true, owner_id: "77", product_name: "Smart Bulb", status: { switch_led: true, work_mode: "white", bright_value_v2: 505, temp_value_v2: 200, colour_data_v2: '{"h":120,"s":1000,"v":1000}' }, spec: { category: "dj", functions: [F("switch_led", "Boolean", {}), F("work_mode", "Enum", { range: ["white", "colour", "scene", "music"] }), F("bright_value_v2", "Integer", { min: 10, max: 1000, scale: 0, step: 1 }), F("temp_value_v2", "Integer", { min: 0, max: 1000, scale: 0, step: 1 }), F("colour_data_v2", "Json", {}), F("countdown", "Integer", { unit: "s", min: 0, max: 86400, scale: 0, step: 1 })], status: [] } },
  { id: "t2", name: "Klarstein Kraftwerk Smart 12K", category: "kt", online: true, owner_id: "77", product_name: "Air Conditioner", status: { switch: true, temp_set: 220, temp_current: 26, mode: "cold", windspeed: "low", child_lock: false }, spec: { category: "kt", functions: [F("switch", "Boolean", {}), F("temp_set", "Integer", { unit: "℃", min: 160, max: 310, scale: 1, step: 10 }), F("mode", "Enum", { range: ["auto", "cold", "hot", "wind", "wet"] }), F("windspeed", "Enum", { range: ["low", "mid", "high"] }), F("child_lock", "Boolean", {})], status: [F("temp_current", "Integer", { min: -20, max: 100, scale: 0 })] } },
  { id: "t3", name: "Porta finestra", category: "mcs", online: true, owner_id: "77", product_name: "Door Sensor", status: { doorcontact_state: false, battery_percentage: 88 }, spec: { category: "mcs", functions: [], status: [F("doorcontact_state", "Boolean", {}), F("battery_percentage", "Integer", { min: 0, max: 100, scale: 0 })] } },
  { id: "t4", name: "Ciabatta TV", category: "pc", online: false, owner_id: "77", product_name: "Power strip", status: { switch_1: true, switch_2: false, cur_power: 1234 }, spec: { category: "pc", functions: [F("switch_1", "Boolean", {}), F("switch_2", "Boolean", {})], status: [F("cur_power", "Integer", { unit: "W", scale: 1, min: 0, max: 50000 })] } },
  { id: "t5", name: "Tenda camera", category: "cl", online: true, owner_id: "77", product_name: "Curtain", status: { control: "stop", percent_control: 40 }, spec: { category: "cl", functions: [F("control", "Enum", { range: ["open", "stop", "close"] }), F("percent_control", "Integer", { min: 0, max: 100, scale: 0, step: 1 })], status: [] } },
  { id: "t6", name: "Cam cortile", category: "sp", online: true, owner_id: "77", product_name: "Camera", status: { basic_private: false, motion_switch: true }, spec: { category: "sp", functions: [F("basic_private", "Boolean", {}), F("motion_switch", "Boolean", {}), F("ptz_control", "Enum", { range: ["0", "1"] })], status: [] } },
];
const imou: any = { "privacy.cover.enabled": false, "detection.motion.enabled": true, "light.white.enabled": 0, "power.battery.level": 64 };
export const stato = { tuya, imou, claude: [] as number[], chiamate: [] as any[], ganci: [] as any[], alexa: [] as any[], ce: [] as any[], ws: null as any, stToken: "", rinnovi: 0, tuyaErrore: 0 };
const capab = ["privacy.cover.enabled", "detection.motion.enabled", "light.white.enabled", "ptz.aim.step", "detection.siren.start", "power.battery.level"];
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), randomBytes(4000)]);
const stDev = () => [{ deviceId: "s1", label: "Lavatrice Samsung", manufacturerName: "Samsung Electronics", roomId: "r1", type: "OCF", healthState: { state: "ONLINE" }, components: [{ id: "main", categories: [{ name: "Washer" }], capabilities: [{ id: "switch", status: { switch: { value: "on" } } }, { id: "washerOperatingState", status: { machineState: { value: "run" }, completionTime: { value: new Date(Date.now() + 36e5).toISOString() } } }, { id: "powerConsumptionReport", status: { powerConsumption: { value: { power: 320, energy: 12345 } } } }] }] },
  { deviceId: "s2", label: "Clima camera", manufacturerName: "Samsung Electronics", roomId: "r2", type: "OCF", healthState: { state: "ONLINE" }, components: [{ id: "main", categories: [{ name: "AirConditioner" }], capabilities: [{ id: "switch", status: { switch: { value: "off" } } }, { id: "thermostatCoolingSetpoint", status: { coolingSetpoint: { value: 24 } } }, { id: "temperatureMeasurement", status: { temperature: { value: 19 } } }, { id: "airConditionerMode", status: { airConditionerMode: { value: "cool" }, supportedAcModes: { value: ["auto", "cool", "heat"] } } }] }] }];
const j = (o: any, s = 200) => Response.json(o, { status: s });
Bun.serve({
  port: P,
  async fetch(req, srv) {
    const u = new URL(req.url), p = u.pathname, corpo = req.method === "POST" ? await req.text() : "";
    stato.chiamate.push([req.method, p, corpo.slice(0, 400)]);
    if (p.startsWith("/tuya-ws/")) { const ok = req.headers.get("username") === TU.id && req.headers.get("password") === md5(TU.id + md5(TU.segreto)).substr(8, 16) && p.endsWith(`/${TU.id}/out/event/${TU.id}-sub`); return ok && srv.upgrade(req) ? (undefined as any) : new Response("no", { status: 401 }); }
    if (p.startsWith("/tuya/")) {
      if (stato.tuyaErrore) return j({ success: false, code: stato.tuyaErrore, msg: "x" });
      const url = p.slice(5) + (u.search ? decodeURIComponent(u.search) : ""), t = req.headers.get("t")!, tk = req.headers.get("access_token") || "";
      const atteso = createHmac("sha256", TU.segreto).update(`${TU.id}${tk}${t}${req.method}\n${h256(corpo)}\n\n${url}`).digest("hex").toUpperCase();
      if (req.headers.get("client_id") !== TU.id) return j({ success: false, code: 1005, msg: "clientId invalid" });
      if (req.headers.get("sign") !== atteso) return j({ success: false, code: 1004, msg: "sign invalid" });
      const R = (result: any) => j({ success: true, result, t: Date.now() }), via = p.slice(5);
      if (via === "/v1.0/token") return R({ access_token: "tok1", expire_time: 7200, refresh_token: "r", uid: "u" });
      if (tk !== "tok1") return j({ success: false, code: 1010, msg: "token invalid" });
      if (via === "/v1.0/iot-01/associated-users/devices") return R({ devices: tuya.map(({ spec, status, ...d }) => ({ ...d, status: st(status) })), has_more: false, last_row_key: "" });
      let m = via.match(/iot-03\/devices\/(\w+)\/specification/); if (m) return R(tuya.find((d) => d.id === m![1]).spec);
      m = via.match(/iot-03\/devices\/(\w+)\/commands/); if (m) { const d = tuya.find((x) => x.id === m![1]); for (const c of JSON.parse(corpo).commands) d.status[c.code] = typeof c.value === "object" ? JSON.stringify(c.value) : c.value; return R(true); }
      if (via === "/v1.0/homes/77/rooms") return R({ rooms: [{ room_id: 1, name: "Soggiorno" }, { room_id: 2, name: "Camera" }] });
      if (via === "/v1.0/homes/77/rooms/1/devices") return R([{ id: "t1" }, { id: "t2" }]); if (via === "/v1.0/homes/77/rooms/2/devices") return R([{ id: "t5" }]);
      if (via === "/v1.1/homes/77/scenes") return R([{ scene_id: "sc1", name: "Relax", enabled: true }]); if (/scenes\/sc1\/trigger/.test(via)) return R(true);
      if (/stream\/actions\/allocate/.test(via)) return R({ url: "https://esempio.it/live.m3u8" });
      return j({ success: false, code: 1108, msg: "uri path invalid" });
    }
    if (p.startsWith("/imou/openapi/")) {
      const b = JSON.parse(corpo), s = b.system, me = p.slice(14), R = (data: any = {}) => j({ result: { code: "0", msg: "ok", data }, id: b.id }), E = (code: string) => j({ result: { code, msg: "x" }, id: b.id });
      if (s.appId !== IM.id) return E("SN1004"); if (s.sign !== md5(`time:${s.time},nonce:${s.nonce},appSecret:${IM.segreto}`)) return E("SN1001");
      if (me === "accessToken") return R({ accessToken: "At_1", expireTime: 259200, currentDomain: "http://x" }); if (b.params.token !== "At_1") return E("TK1002");
      if (me === "v2/device.detail.page") return R({ count: 2, deviceList: [{ deviceId: "I1", deviceName: "Giardino", deviceStatus: "online", deviceModel: "IPC-S41", brand: "imou", productId: "", deviceAbility: "PTZ,WLAN", capabilityIds: ["power.battery.level"], channelList: [{ channelId: "0", channelName: "Giardino", channelStatus: "online", channelAbility: "", capabilityIds: capab }] }, { deviceId: "I2", deviceName: "Videocitofono", deviceStatus: "online", deviceModel: "DB61i", brand: "imou", channelList: [{ channelId: "0", channelName: "", channelStatus: "online", capabilityIds: ["detection.motion.enabled"] }] }] });
      if (me === "v2/device.property.get") return R({ properties: Object.fromEntries(b.params.properties.map((x: string) => [x, imou[x]])) }); if (me === "v2/device.property.set") { Object.assign(imou, b.params.properties); return R(); }
      if (me === "v2/device.service.invoke") return R(); if (me === "setMessageCallback") { stato.ganci.push(b.params); return R(); }
      if (me === "setDeviceSnapEnhanced") return R({ url: `http://localhost:${P}/foto.jpg` }); if (me === "getLiveStreamInfo") return E("LV1002"); if (me === "bindDeviceLive") return R({ streams: [{ hls: "http://a/0.m3u8", streamId: 0 }, { hls: "https://a/1.m3u8", streamId: 1 }] });
      return E("OP1001");
    }
    if (p === "/foto.jpg") return new Response(JPG, { headers: { "Content-Type": "image/jpeg" } });
    if (p === "/st/smartapps") { if (req.headers.get("authorization") !== "Bearer 11111111-2222-3333-4444-555555555555") return j({}, 401); const b = JSON.parse(corpo); return b.appType === "API_ONLY" && b.oauth.redirectUris.length ? j({ app: { appId: "A" }, oauthClientId: "cid", oauthClientSecret: "csec" }) : j({}, 422); }
    if (p === "/st-auth/oauth/token") { const f = new URLSearchParams(corpo); if (req.headers.get("authorization") !== "Basic " + btoa("cid:csec")) return j({}, 401); if (f.get("grant_type") === "refresh_token") stato.rinnovi++; stato.stToken = "stk" + stato.rinnovi; return j({ access_token: stato.stToken, refresh_token: "rf" + stato.rinnovi, expires_in: stato.rinnovi ? 86399 : 60 }); }
    if (p.startsWith("/st/v1/")) { if (req.headers.get("authorization") !== `Bearer ${stato.stToken}`) return j({}, 401); const v = p.slice(6); if (v === "/devices") return j({ items: stDev() }); if (v === "/locations") return j({ items: [{ locationId: "L" }] }); if (v === "/locations/L/rooms") return j({ items: [{ roomId: "r1", name: "Bagno" }, { roomId: "r2", name: "Camera" }] }); if (v === "/scenes") return j({ items: [{ sceneId: "x9", sceneName: "Uscita" }] }); return j({}); }
    if (p.startsWith("/vm/")) { const b = JSON.parse(corpo); if (b.token !== "vmtok") return j({ success: false }, 401); stato.alexa.push([p, b]); return j({ success: true }); }
    if (p.startsWith("/ce/")) { const b = corpo ? JSON.parse(corpo) : {}; stato.ce.push([p, b]); if (p === "/ce/accedi") return b.password === "giusta" ? j({ ok: true }) : j({ errore: "Email o password di CloudEdge non corrette." }, 401); if (p === "/ce/dispositivi") return j({ dispositivi: [{ sn: "C1", nome: "Garage CE", tipo: "ipc", online: true, iot: { "150": 1, "154": 55, "167": 0 } }] }); return j({ ok: true, pronta: false }); }
    if (p === "/v1/messages") { const b = JSON.parse(corpo); stato.claude.push(b.messages.length); if (req.headers.get("x-api-key") !== "sk-ant-prova-1234567890abcdefghijk") return j({ error: { message: "invalid x-api-key" } }, 401); const u_ = b.messages.at(-1); if (Array.isArray(u_.content)) return j({ content: [{ type: "text", text: "Ho acceso la luce, buona lettura." }], stop_reason: "end_turn" }); if (/leggere/.test(u_.content)) return j({ content: [{ type: "tool_use", id: "z", name: "comanda", input: { id: "smartlife:t1", comando: "luminosita", valore: 80 } }], stop_reason: "tool_use" }); return j({ content: [{ type: "text", text: "Ciao!" }], stop_reason: "end_turn" }); }
    if (p === "/_stato") return j({ ...stato, ws: !!stato.ws });
    if (p === "/_evento") { const d = JSON.parse(corpo), td = tuya.find((x) => x.id === (d.devId || d.bizData?.devId)); for (const c of d.status || d.bizData?.properties || []) if (td) td.status[c.code] = c.value; const gcm = u.searchParams.has("gcm"), k = Buffer.from(TU.segreto.slice(8, 24)); let data: string; if (gcm) { const iv = randomBytes(12), c = createCipheriv("aes-128-gcm", k, iv), e = Buffer.concat([c.update(JSON.stringify(d)), c.final()]); data = Buffer.concat([iv, e, c.getAuthTag()]).toString("base64"); } else { const c = createCipheriv("aes-128-ecb", k, null); data = Buffer.concat([c.update(JSON.stringify(d)), c.final()]).toString("base64"); } stato.ws.send(JSON.stringify({ messageId: "m" + Date.now(), payload: Buffer.from(JSON.stringify({ protocol: 4, data })).toString("base64"), properties: { em: gcm ? "aes_gcm" : "aes_ecb" } })); return j({ ok: 1 }); }
    if (p === "/_metti") { Object.assign(stato, JSON.parse(corpo)); return j({ ok: 1 }); }
    if (p === "/_tuya") { const b = JSON.parse(corpo); Object.assign(tuya.find((d) => d.id === b.id).status, b.status); return j({ ok: 1 }); }
    return j({ no: p }, 404);
  },
  websocket: { open(w) { stato.ws = w; }, message(_w, m) { stato.chiamate.push(["WS", "ack", String(m)]); }, close() { stato.ws = null; } },
});
console.log("finti su", P);
