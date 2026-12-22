// Meteo della casa: Open-Meteo, con MET Norway come riserva. Una lettura ogni 20 minuti.
import { metaJ, MIN, scrivi, Errore } from "./servizi/base";
import { casa } from "./motore";
const COD: [number[], string, string][] = [[[0], "sereno", "sole"], [[1, 2], "poco nuvoloso", "sole-nube"], [[3], "nuvoloso", "nube"], [[45, 48], "nebbia", "nebbia"], [[51, 53, 55, 56, 57, 61, 80], "pioggia leggera", "pioggia"], [[63, 65, 66, 67, 81, 82], "pioggia", "pioggia"], [[71, 73, 75, 77, 85, 86], "neve", "neve"], [[95, 96, 99], "temporale", "temporale"]];
const cod = (c: number) => COD.find(([l]) => l.includes(c)) || [[0], "variabile", "sole-nube"] as any;
const num = (x: number) => String(Math.round(x));
let vivo: any = metaJ("meteo", null as any), inCorso: Promise<any> | null = null, riprova = 0;
export const meteoOra = () => (vivo && vivo.di === dove() ? vivo : null);
const dove = () => { const c = casa(); return c.lat == null ? "" : `${c.lat},${c.lon}`; };
export async function meteo(): Promise<any> {
  const d = dove(); if (!d) return null;
  if (vivo?.di === d && Date.now() - vivo.t < 20 * MIN) return vivo;
  if (Date.now() < riprova) return meteoOra();
  inCorso ??= (async () => {
    const [lat, lon] = d.split(",");
    try {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Europe%2FRome&forecast_days=4`, { signal: AbortSignal.timeout(8000) });
      const j: any = await r.json(); if (!j.current) throw 0;
      const c = cod(j.current.weather_code), y = j.daily;
      vivo = { di: d, t: Date.now(), gradi: Math.round(j.current.temperature_2m), umidita: j.current.relative_humidity_2m, vento: Math.round(j.current.wind_speed_10m), testo: c[1], icona: c[2], giorni: y.time.map((g: string, i: number) => ({ g, min: Math.round(y.temperature_2m_min[i]), max: Math.round(y.temperature_2m_max[i]), pioggia: y.precipitation_probability_max[i], testo: cod(y.weather_code[i])[1], icona: cod(y.weather_code[i])[2] })) };
      const o = vivo.giorni[0]; vivo.frase = `Fuori ci sono ${num(vivo.gradi)} gradi, ${vivo.testo}. Oggi da ${o.min} a ${o.max} gradi${o.pioggia >= 30 ? `, probabilità di pioggia ${o.pioggia}%` : ""}.`;
    } catch {
      const r = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${(+lat).toFixed(3)}&lon=${(+lon).toFixed(3)}`, { headers: { "User-Agent": "DamaHome/10.0 github.com/realdama/dama-up" }, signal: AbortSignal.timeout(8000) });
      const j: any = await r.json(), s = j.properties?.timeseries; if (!s?.length) throw new Errore("Meteo non disponibile", 502);
      const i = s[0].data.instant.details, sim = s[0].data.next_1_hours?.summary?.symbol_code || "", t = /thunder/.test(sim) ? ["temporale", "temporale"] : /snow|sleet/.test(sim) ? ["neve", "neve"] : /rain/.test(sim) ? ["pioggia", "pioggia"] : /fog/.test(sim) ? ["nebbia", "nebbia"] : /clear/.test(sim) ? ["sereno", "sole"] : /fair|partly/.test(sim) ? ["poco nuvoloso", "sole-nube"] : ["nuvoloso", "nube"];
      vivo = { di: d, t: Date.now(), gradi: Math.round(i.air_temperature), umidita: Math.round(i.relative_humidity), vento: Math.round(i.wind_speed * 3.6), testo: t[0], icona: t[1], giorni: [] };
      vivo.frase = `Fuori ci sono ${num(vivo.gradi)} gradi, ${vivo.testo}.`;
    }
    scrivi("meteo", vivo); return vivo;
  })().catch((e) => { riprova = Date.now() + 5 * MIN; return meteoOra(); }).finally(() => { inCorso = null; });
  return inCorso;
}
export async function cercaCitta(q: string) {
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=it&format=json`, { signal: AbortSignal.timeout(8000) }).catch(() => null);
  const j: any = await r?.json().catch(() => null);
  if (!j || j.error) throw new Errore("La ricerca delle città non risponde: riprova tra poco, oppure usa la posizione del telefono.", 502);
  return (j.results || []).map((x: any) => ({ nome: x.name, zona: [x.admin2 || x.admin1, x.country].filter(Boolean).join(", "), lat: Math.round(x.latitude * 1000) / 1000, lon: Math.round(x.longitude * 1000) / 1000 }));
}
