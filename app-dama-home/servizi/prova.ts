// Casa di prova: dispositivi finti, dichiarati come tali, per provare l'app prima di collegare gli account veri
import type { Comando, Disp } from "./tipi";
const on: Comando = { k: "acceso", t: "interruttore", n: "Accensione" }, lum: Comando = { k: "luminosita", t: "cursore", n: "Luminosità", min: 1, max: 100, step: 1, u: "%" }, bia: Comando = { k: "bianco", t: "cursore", n: "Tono del bianco", min: 0, max: 100, step: 1, u: "%", stile: "bianco" }, col: Comando = { k: "colore", t: "colore", n: "Colore" };
const gradi = (min: number, max: number, step = 0.5): Comando => ({ k: "tempImpostata", t: "cursore", n: "Temperatura desiderata", min, max, step, u: "°", stile: "gradi" });
const sc = (k: string, n: string, o: [string, string][]): Comando => ({ k, t: "scelta", n, opz: o.map(([v, n]) => ({ v, n })) });
const d = (rif: string, nome: string, stanza: string, tipo: string, marca: string, stato: any, comandi: Comando[]): Disp => ({ id: "prova:" + rif, servizio: "prova", rif, nome, stanza, tipo, marca, online: true, stato, comandi, mappa: {} });
export const dispositiviProva = (): Disp[] => [
  d("salotto-luce", "Lampada salotto", "Salotto", "luce", "Smart Life", { acceso: true, luminosita: 70, bianco: 30, colore: { h: 28, s: 80, v: 90 }, modoLuce: "white" }, [on, lum, bia, col]),
  d("clima", "Climatizzatore", "Salotto", "clima", "Klarstein", { acceso: true, temp: 20.6, tempImpostata: 21, modalita: "hot", ventola: "auto", potenza: 640 }, [on, gradi(16, 30, 1), sc("modalita", "Modalità", [["auto", "Automatica"], ["cold", "Freddo"], ["hot", "Caldo"], ["wind", "Ventola"]]), sc("ventola", "Ventola", [["auto", "Automatica"], ["low", "Bassa"], ["mid", "Media"], ["high", "Alta"]])]),
  d("tv", "TV salotto", "Salotto", "tv", "Samsung", { acceso: false, "x:volume": 18 }, [on, { k: "x:volume", t: "cursore", n: "Volume", min: 0, max: 100, step: 1 }]),
  d("cucina-luce", "Luci cucina", "Cucina", "luce", "Smart Life", { acceso: true, luminosita: 100 }, [on, lum]),
  d("presa", "Macchina del caffè", "Cucina", "presa", "Smart Life", { acceso: true, potenza: 4.2, energia: 12.4 }, [on]),
  d("lavatrice", "Lavatrice", "Bagno", "elettrodomestico", "Samsung", { acceso: true, lavoro: "run", finisce: Date.now() + 47 * 60000, potenza: 210 }, [on]),
  d("deum", "Deumidificatore", "Bagno", "deumidificatore", "Klarstein", { acceso: false, umidita: 63, umiditaImpostata: 50 }, [on, { k: "umiditaImpostata", t: "cursore", n: "Umidità desiderata", min: 30, max: 80, step: 5, u: "%" }]),
  d("camera-luce", "Abat-jour", "Camera", "luce", "Smart Life", { acceso: false, luminosita: 35, bianco: 10 }, [on, lum, bia]),
  d("tapparella", "Tapparella camera", "Camera", "tapparella", "Smart Life", { posizione: 60 }, [{ k: "apri", t: "pulsanti", n: "Movimento", opz: [{ v: "open", n: "Apri" }, { v: "stop", n: "Ferma" }, { v: "close", n: "Chiudi" }] }, { k: "posizione", t: "cursore", n: "Apertura", min: 0, max: 100, step: 5, u: "%" }]),
  d("stufa", "Pannello riscaldante", "Studio", "riscaldamento", "Klarstein", { acceso: false, temp: 19.2, tempImpostata: 21 }, [on, gradi(5, 35)]),
  d("giardino", "Telecamera giardino", "Giardino", "telecamera", "Imou", { rileva: true, privacy: false, faro: false, batteria: 82 }, [{ k: "ptz", t: "ptz", n: "Muovi" }, { k: "privacy", t: "interruttore", n: "Privacy (telecamera coperta)" }, { k: "rileva", t: "interruttore", n: "Avvisi di movimento" }, { k: "faro", t: "interruttore", n: "Faro" }]),
  d("garage", "Telecamera garage", "Garage", "telecamera", "CloudEdge", { rileva: true, batteria: 46 }, [{ k: "rileva", t: "interruttore", n: "Avvisi di movimento" }, { k: "faro", t: "interruttore", n: "Faro" }]),
  d("citofono", "Citofono ingresso", "Ingresso", "citofono", "Imou", { rileva: true, batteria: 91 }, [{ k: "rileva", t: "interruttore", n: "Avvisi di movimento" }]),
  d("porta", "Porta d'ingresso", "Ingresso", "sensore", "Smart Life", { aperto: false, batteria: 77 }, []),
];
export async function comandaProva(_d: any, _k: string, _v: any) { await new Promise((r) => setTimeout(r, 120)); }
export function battitoProva(l: any[]): [string, any][] {
  const r = (x: number) => Math.round(x * 10) / 10;
  return l.flatMap((x): [string, any][] => {
    const s = x.stato;
    if (x.rif === "clima") return [[x.id, { temp: r(s.temp + (s.acceso ? Math.sign(s.tempImpostata - s.temp) * 0.1 : -0.05)), potenza: s.acceso ? 560 + Math.round(Math.random() * 160) : 0 }]];
    if (x.rif === "presa") return [[x.id, { potenza: s.acceso ? r(3.5 + Math.random() * 1.5) : 0 }]];
    if (x.rif === "deum") return [[x.id, { umidita: Math.max(s.umiditaImpostata, Math.min(68, s.umidita + (s.acceso ? -1 : Math.random() > 0.6 ? 1 : 0))) }]];
    if (x.rif === "stufa") return [[x.id, { temp: r(s.temp + (s.acceso ? 0.1 : -0.03)), potenza: s.acceso ? 480 : 0 }]];
    return [];
  });
}
