// Stelvio · Calcio: squadra del cuore, calendario, risultati e classifiche dei campionati.
// Calendari: openfootball (pubblico dominio). Risultati: DataHub «football-datasets» (pubblico dominio, aggiornati ogni giorno).
// Con la chiave gratuita di football-data.org (facoltativa, la mette chi gestisce Stelvio) arrivano anche orari sicuri, risultati della sera e Champions League.
// Nessuno stemma: le maglie le disegna l'app con i colori della squadra.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const MIN = 60_000, ORA = 60 * MIN, GIORNO = 24 * ORA;
/** Una partita: t = inizio (ms) · o = 2 giorno e ora sicuri, 1 giorno sicuro, 0 giorno indicativo · r = risultato · s = "corso" | "rinviata" */
export type Gara = { g: number; c: string; f: string; t: number; o: 0 | 1 | 2; r?: [number, number]; s?: string };
export type Lega = { id: string; stagione: string; squadre: Record<string, string>; gare: Gara[]; fino: string; letto: number };
type Def = { id: string; nome: string; paese: string; bandiera: string; of?: string; dh?: string; org?: string; scontri?: boolean; fuso?: number };
export const CAMPIONATI: Def[] = [
  { id: "it1", nome: "Serie A", paese: "Italia", bandiera: "🇮🇹", of: "it.1", dh: "serie-a", org: "SA", scontri: true },
  { id: "it2", nome: "Serie B", paese: "Italia", bandiera: "🇮🇹", of: "it.2", scontri: true },
  { id: "en1", nome: "Premier League", paese: "Inghilterra", bandiera: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", of: "en.1", dh: "premier-league", org: "PL", fuso: 1 },
  { id: "es1", nome: "Liga", paese: "Spagna", bandiera: "🇪🇸", of: "es.1", dh: "la-liga", org: "PD", scontri: true },
  { id: "de1", nome: "Bundesliga", paese: "Germania", bandiera: "🇩🇪", of: "de.1", dh: "bundesliga", org: "BL1" },
  { id: "fr1", nome: "Ligue 1", paese: "Francia", bandiera: "🇫🇷", of: "fr.1", dh: "ligue-1", org: "FL1" },
  { id: "nl1", nome: "Eredivisie", paese: "Paesi Bassi", bandiera: "🇳🇱", of: "nl.1", org: "DED" },
  { id: "pt1", nome: "Primeira Liga", paese: "Portogallo", bandiera: "🇵🇹", of: "pt.1", org: "PPL", scontri: true, fuso: 1 },
  { id: "en2", nome: "Championship", paese: "Inghilterra", bandiera: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", of: "en.2", org: "ELC", fuso: 1 },
  { id: "cl", nome: "Champions League", paese: "Europa", bandiera: "⭐", org: "CL" },
];
const DEF = Object.fromEntries(CAMPIONATI.map((c) => [c.id, c])) as Record<string, Def>;

/* ---------- nomi: ogni fonte chiama le squadre a modo suo ---------- */
const semplice = (s: string) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/ø/g, "o").replace(/ı/g, "i").toLowerCase().replace(/&/g, " ").replace(/['’.]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const TOGLI = new Set("cfc clube da fc ac as ss ssc us acf afc bc cf cd ca rc rcd ud sv sc fsv vfb vfl tsg aj es ogc osc sco sbv gd cs ae pae ssd asd calcio club de del di la le the 1 03 04 05 07 09 29 65 1846 1860 1896 1899 1900 1901 1904 1907 1908 1909 1911 1912 1913 1919 1928 1963".split(" "));
/** Dal nome di una fonte alla chiave comune. A sinistra i nomi corti di football-data.co.uk, a destra quelli ufficiali. */
const ALIAS: Record<string, string> = {
  "internazionale milano": "inter", internazionale: "inter", "inter milan": "inter", "hellas verona": "verona", "sudtirol": "sudtirol", "alto adige": "sudtirol", "juve stabia": "juvestabia", "virtus entella": "entella",
  "man city": "manchester city", "man united": "manchester united", "nottm forest": "nottingham forest", "brighton hove albion": "brighton", "leeds united": "leeds", "newcastle united": "newcastle", "coventry city": "coventry", "hull city": "hull", "ipswich town": "ipswich", "tottenham hotspur": "tottenham", "west ham united": "west ham", "wolverhampton wanderers": "wolves", "leicester city": "leicester", "norwich city": "norwich", "luton town": "luton",
  "sheffield united": "sheffield united", "sheffield weds": "sheffield wednesday", "west brom": "west bromwich albion", "qpr": "queens park rangers", "birmingham city": "birmingham", "blackburn rovers": "blackburn", "bristol city": "bristol city", "cardiff city": "cardiff", "derby county": "derby", "preston north end": "preston", "stoke city": "stoke", "swansea city": "swansea", "charlton athletic": "charlton", "oxford united": "oxford", "wigan athletic": "wigan", "bolton wanderers": "bolton", "lincoln city": "lincoln", "peterboro": "peterborough united", "peterborough": "peterborough united", "huddersfield town": "huddersfield", "plymouth argyle": "plymouth", "rotherham united": "rotherham", "stockport county": "stockport", "bradford city": "bradford", "burton albion": "burton", "doncaster rovers": "doncaster", "northampton town": "northampton", "mansfield town": "mansfield", "exeter city": "exeter", "wycombe wanderers": "wycombe", "cambridge united": "cambridge", "millwall": "millwall",
  "ath bilbao": "athletic", "athletic bilbao": "athletic", "ath madrid": "atletico madrid", "atletico": "atletico madrid", alaves: "alaves", "deportivo alaves": "alaves", "celta vigo": "celta", espanol: "espanyol", "espanyol barcelona": "espanyol", "deportivo coruna": "la coruna", coruna: "la coruna", "real betis balompie": "betis", "real betis": "betis", "real racing santander": "santander", "racing santander": "santander", "real sociedad futbol": "sociedad", "real sociedad": "sociedad", "rayo vallecano madrid": "vallecano", "rayo vallecano": "vallecano", "real oviedo": "oviedo", "real valladolid": "valladolid", "real zaragoza": "zaragoza",
  "bayern munich": "bayern", "bayern munchen": "bayern", "ein frankfurt": "eintracht frankfurt", koln: "colonia", "bayer leverkusen": "leverkusen", "borussia dortmund": "dortmund", "borussia monchengladbach": "gladbach", mgladbach: "gladbach", "hamburger": "hamburg", "union berlin": "union berlin", "werder bremen": "werder", "st pauli": "st pauli", heidenheim: "heidenheim",
  "paris sg": "psg", "paris saint germain": "psg", "olympique lyonnais": "lyon", "olympique marseille": "marseille", "racing lens": "lens", "stade brestois": "brest", "stade rennais": "rennes", "strasbourg alsace": "strasbourg", "st etienne": "saint etienne", "stade reims": "reims",
  "sp lisbon": "sporting", "sporting portugal": "sporting", "sporting lisbon": "sporting", "sport lisboa e benfica": "benfica", "sp braga": "braga", "sporting braga": "braga", "vitoria guimaraes": "guimaraes", "vitoria": "guimaraes", "estrela amadora": "estrela", estrela: "estrela", "estoril praia": "estoril", "academico viseu": "viseu",
  "psv eindhoven": "psv", "feyenoord rotterdam": "feyenoord", "az alkmaar": "az", az: "az", "for sittard": "fortuna sittard", nijmegen: "nec", "nec nijmegen": "nec", "pec zwolle": "zwolle", "willem ii tilburg": "willem ii", "cambuur leeuwarden": "cambuur", "den haag": "ado den haag", "twente enschede": "twente", telstar: "telstar", "nac breda": "nac breda",
};
export function chiave(nome: string) {
  const s = semplice(nome); if (ALIAS[s]) return ALIAS[s].replace(/ /g, "-");
  const p = s.split(" ").filter((x) => !TOGLI.has(x)), q = p.join(" ") || s; return (ALIAS[q] || q).replace(/ /g, "-");
}
/** Nome da mostrare, primo colore, secondo colore, disegno: "" tinta unita · s strisce · m metà e metà · f fascia al petto · d diagonale · o righe orizzontali · c croce · v maniche diverse */
const SQ: Record<string, string> = Object.fromEntries(`
atalanta|Atalanta|14213D|1E71B8|s;bologna|Bologna|A4161A|1B2A49|s;cagliari|Cagliari|B01028|12284C|m;como|Como|0F52A5|FFFFFF|;fiorentina|Fiorentina|5B2A86|FFFFFF|;frosinone|Frosinone|FFD400|0B4DA2|v;genoa|Genoa|A6192E|10243F|m;inter|Inter|0A1A2F|0068A8|s;juventus|Juventus|111111|FFFFFF|s;lazio|Lazio|87CEEB|FFFFFF|v;lecce|Lecce|FFD100|C8102E|s;milan|Milan|C8102E|111111|s;monza|Monza|D0021B|FFFFFF|f;napoli|Napoli|12A0D7|FFFFFF|;parma|Parma|FFFFFF|111111|c;roma|Roma|8E1F2F|F0BC42|v;sassuolo|Sassuolo|00A651|111111|s;torino|Torino|7B1E2B|FFFFFF|;udinese|Udinese|FFFFFF|111111|s;venezia|Venezia|111111|F47B20|v
verona|Verona|003DA5|FFD100|v;cremonese|Cremonese|C8102E|B5B8BD|s;pisa|Pisa|111111|0057B8|s;empoli|Empoli|0057B8|FFFFFF|;salernitana|Salernitana|6E1F2E|FFFFFF|;palermo|Palermo|F5A3C7|111111|v;sampdoria|Sampdoria|0B4DA2|FFFFFF|f;bari|Bari|FFFFFF|C8102E|v;spezia|Spezia|FFFFFF|111111|v;catanzaro|Catanzaro|FFD100|C8102E|s;cesena|Cesena|FFFFFF|111111|v;modena|Modena|FFD100|0B2F6B|v;reggiana|Reggiana|7B1E2B|FFFFFF|;avellino|Avellino|0B7A3B|FFFFFF|;carrarese|Carrarese|FFD100|0057B8|v;juvestabia|Juve Stabia|FFD100|1B2A6B|s;mantova|Mantova|FFFFFF|C8102E|d;padova|Padova|FFFFFF|C8102E|v;pescara|Pescara|FFFFFF|0072CE|s;sudtirol|Südtirol|FFFFFF|C8102E|v;entella|Virtus Entella|9BD3F0|FFFFFF|;benevento|Benevento|FFD100|C8102E|s;vicenza|Vicenza|C8102E|FFFFFF|s;brescia|Brescia|0057B8|FFFFFF|c;ascoli|Ascoli|111111|FFFFFF|s;arezzo|Arezzo|6E1F2E|FFFFFF|
arsenal|Arsenal|DB0007|FFFFFF|v;aston-villa|Aston Villa|670E36|95BFE5|v;bournemouth|Bournemouth|DA291C|111111|s;brentford|Brentford|E30613|FFFFFF|s;brighton|Brighton|0057B8|FFFFFF|s;chelsea|Chelsea|034694|FFFFFF|;coventry|Coventry|7CC0E8|FFFFFF|;crystal-palace|Crystal Palace|1B458F|C4122E|s;everton|Everton|003399|FFFFFF|;fulham|Fulham|FFFFFF|111111|v;hull|Hull City|F5A12D|111111|s;ipswich|Ipswich|0044A9|FFFFFF|v;leeds|Leeds|FFFFFF|1D428A|;liverpool|Liverpool|C8102E|FFFFFF|;manchester-city|Manchester City|6CABDD|FFFFFF|;manchester-united|Manchester United|DA291C|111111|;newcastle|Newcastle|241F20|FFFFFF|s;nottingham-forest|Nottingham Forest|DD0000|FFFFFF|;sunderland|Sunderland|EB172B|FFFFFF|s;tottenham|Tottenham|FFFFFF|132257|;burnley|Burnley|6C1D45|99D6EA|v;west-ham|West Ham|7A263A|1BB1E7|v;wolves|Wolverhampton|FDB913|231F20|;leicester|Leicester|003090|FDBE11|;southampton|Southampton|D71920|FFFFFF|s
blackburn|Blackburn|0057B8|FFFFFF|m;bolton|Bolton|FFFFFF|0B2F6B|;preston|Preston|FFFFFF|0B2F6B|;norwich|Norwich|FFF200|00A650|;west-bromwich-albion|West Bromwich|0B2F6B|FFFFFF|s;bristol-city|Bristol City|E3141B|FFFFFF|;millwall|Millwall|0B2F6B|FFFFFF|;middlesbrough|Middlesbrough|E11B22|FFFFFF|f;lincoln|Lincoln|D2122E|FFFFFF|s;stoke|Stoke City|E03A3E|FFFFFF|s;swansea|Swansea|FFFFFF|111111|;charlton|Charlton|D2122E|FFFFFF|;derby|Derby County|FFFFFF|111111|v;portsmouth|Portsmouth|0B4DA2|FFFFFF|;queens-park-rangers|Queens Park Rangers|0057B8|FFFFFF|o;sheffield-united|Sheffield United|EE2737|FFFFFF|s;birmingham|Birmingham|0B3DB8|FFFFFF|;watford|Watford|FBEE23|111111|s;cardiff|Cardiff|0070B5|FFFFFF|;wrexham|Wrexham|D2122E|FFFFFF|
athletic|Athletic Bilbao|EE2523|FFFFFF|s;osasuna|Osasuna|C8102E|0A346F|;atletico-madrid|Atlético Madrid|CB3524|FFFFFF|s;alaves|Alavés|0761AF|FFFFFF|s;elche|Elche|FFFFFF|05642C|f;barcelona|Barcellona|004D98|A50044|s;getafe|Getafe|005999|FFFFFF|;levante|Levante|B4053F|005CA5|s;malaga|Málaga|6CB4EE|FFFFFF|s;celta|Celta Vigo|8AC3EE|FFFFFF|;la-coruna|Deportivo La Coruña|1E5FA8|FFFFFF|s;espanyol|Espanyol|007FC8|FFFFFF|s;vallecano|Rayo Vallecano|FFFFFF|E53027|d;betis|Betis|0BB363|FFFFFF|s;real-madrid|Real Madrid|FFFFFF|C9A84A|;santander|Racing Santander|FFFFFF|006B3F|v;sociedad|Real Sociedad|0067B1|FFFFFF|s;sevilla|Siviglia|FFFFFF|D4021D|v;valencia|Valencia|FFFFFF|111111|;villarreal|Villarreal|FFE667|005187|;girona|Girona|CD2534|FFFFFF|s;mallorca|Maiorca|E20613|111111|;oviedo|Oviedo|0057B8|FFFFFF|
colonia|Colonia|FFFFFF|ED1C24|;union-berlin|Union Berlino|EB1923|FFFFFF|v;mainz|Mainz|C3141E|FFFFFF|;leverkusen|Leverkusen|E32221|111111|s;dortmund|Borussia Dortmund|FDE100|111111|v;gladbach|Mönchengladbach|FFFFFF|111111|v;eintracht-frankfurt|Eintracht Francoforte|111111|E1000F|s;augsburg|Augusta|FFFFFF|BA3733|f;bayern|Bayern Monaco|DC052D|FFFFFF|v;schalke|Schalke 04|004D9D|FFFFFF|;hamburg|Amburgo|FFFFFF|0A3F86|;leipzig|Lipsia|FFFFFF|DD0741|v;rb-leipzig|Lipsia|FFFFFF|DD0741|v;freiburg|Friburgo|C8102E|111111|v;paderborn|Paderborn|005CA8|111111|v;elversberg|Elversberg|FFFFFF|111111|s;werder|Werder Brema|1D9053|FFFFFF|v;hoffenheim|Hoffenheim|1C63B7|FFFFFF|;stuttgart|Stoccarda|FFFFFF|E32219|f;wolfsburg|Wolfsburg|65B32E|FFFFFF|;heidenheim|Heidenheim|E2001A|003B79|;st-pauli|St. Pauli|5B3A29|FFFFFF|
auxerre|Auxerre|FFFFFF|0B4DA2|v;monaco|Monaco|FFFFFF|E51B22|d;angers|Angers|111111|FFFFFF|s;troyes|Troyes|0066B3|FFFFFF|;lorient|Lorient|F58113|111111|;le-havre|Le Havre|7CC0E8|0B2F6B|m;havre|Le Havre|7CC0E8|0B2F6B|m;le-mans|Le Mans|C8102E|FFD100|v;mans|Le Mans|C8102E|FFD100|v;lille|Lille|E01E13|24216A|v;nice|Nizza|CC0000|111111|s;lyon|Lione|FFFFFF|DA001A|f;marseille|Marsiglia|FFFFFF|2FAEE0|v;paris|Paris FC|0B2F6B|8EC6E6|;psg|Paris Saint-Germain|0A2342|DA291C|f;strasbourg|Strasburgo|009FE3|FFFFFF|;lens|Lens|FFD100|D2001C|s;brest|Brest|ED1C24|FFFFFF|;rennes|Rennes|E13327|111111|v;toulouse|Tolosa|5B2C83|FFFFFF|;nantes|Nantes|FCD405|00843D|v;metz|Metz|6E0F12|FFFFFF|;saint-etienne|Saint-Étienne|00894F|FFFFFF|
ado-den-haag|ADO Den Haag|FFD100|00843D|s;ajax|Ajax|FFFFFF|D2122E|f;az|AZ Alkmaar|DB0021|FFFFFF|;groningen|Groningen|FFFFFF|00843D|s;twente|Twente|E30613|FFFFFF|;utrecht|Utrecht|FFFFFF|D2122E|m;feyenoord|Feyenoord|D2122E|FFFFFF|m;fortuna-sittard|Fortuna Sittard|FFD100|00843D|v;go-ahead-eagles|Go Ahead Eagles|D2122E|FFD100|s;nec|NEC Nimega|C8102E|00843D|v;zwolle|Zwolle|0072CE|FFFFFF|;psv|PSV Eindhoven|ED1C24|FFFFFF|s;excelsior|Excelsior|D2122E|111111|s;cambuur|Cambuur|FFD100|0057B8|;heerenveen|Heerenveen|0057B8|FFFFFF|s;sparta-rotterdam|Sparta Rotterdam|D2122E|FFFFFF|s;telstar|Telstar|FFFFFF|111111|v;willem-ii|Willem II|C8102E|1B2A6B|s;heracles|Heracles|111111|FFFFFF|s;volendam|Volendam|F58113|111111|;nac-breda|NAC Breda|FFD100|111111|v
viseu|Académico Viseu|111111|FFFFFF|s;nacional|Nacional|111111|FFFFFF|s;santa-clara|Santa Clara|D2122E|FFFFFF|;estrela|Estrela Amadora|00843D|D2122E|o;maritimo|Marítimo|00843D|D2122E|s;casa-pia|Casa Pia|111111|FFFFFF|;alverca|Alverca|0057B8|C8102E|;arouca|Arouca|FFD100|0057B8|;famalicao|Famalicão|FFFFFF|0057B8|;porto|Porto|00428C|FFFFFF|s;estoril|Estoril|FFD100|0057B8|;gil-vicente|Gil Vicente|D2122E|0057B8|;moreirense|Moreirense|00843D|FFFFFF|c;rio-ave|Rio Ave|FFFFFF|00843D|s;benfica|Benfica|E83030|FFFFFF|;braga|Braga|D2122E|FFFFFF|v;sporting|Sporting Lisbona|00805A|FFFFFF|o;guimaraes|Vitória Guimarães|FFFFFF|111111|
celtic|Celtic|00843D|FFFFFF|o;rangers|Rangers|0057B8|FFFFFF|;galatasaray|Galatasaray|A90432|FDB912|m;fenerbahce|Fenerbahçe|FFED00|163962|s;besiktas|Beşiktaş|111111|FFFFFF|s;olympiakos|Olympiacos|C8102E|FFFFFF|s;panathinaikos|Panathinaikos|00843D|FFFFFF|;aek|AEK Atene|FFD100|111111|;club-brugge|Club Bruges|0057B8|111111|s;anderlecht|Anderlecht|4B2683|FFFFFF|`.split(/[;\n]/).filter(Boolean).map((x) => [x.slice(0, x.indexOf("|")), x.slice(x.indexOf("|") + 1)]));
/** Le voci qui sopra usano la stessa forma di chiave(): «Le Havre» → «havre», «La Coruña» → «la-coruna» solo se c'è nell'elenco dei nomi. */
export const squadra = (k: string, nome = ""): [string, string, string, string] => { const x = SQ[k]; if (x) { const [n, a, b, d] = x.split("|"); return [n, a, b, d || ""]; } const n = nome.replace(/\b(?:FC|AC|AS|SS|SSC|US|ACF|AFC|BC|CF|CD|SC|SV|FK|SK|JK)\b/g, "").replace(/\s+/g, " ").trim() || nome || k; return [n, "7C8AA5", "FFFFFF", ""]; };

/* ---------- lettura delle fonti ---------- */
export const roma = (giorno: string, ora: string, piu = 0) => { // da ora italiana (o del Paese, con `piu` ore) a millisecondi
  const [h, m] = (ora || "15:00").split(":").map(Number), base = Date.parse(`${giorno}T00:00:00Z`) + ((h + piu) * 60 + m) * MIN, f = (t: number) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(t).map((x) => [x.type, x.value])); return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`) - t; };
  let t = base - f(base); t = base - f(t); return t;
};
export const giornoDi = (t: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(t);
export const oraDi = (t: number) => new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit" }).format(t);
export const stagioneDi = (g: string) => { const a = +g.slice(0, 4) - (+g.slice(5, 7) < 7 ? 1 : 0); return { anno: a, lunga: `${a}-${String(a + 1).slice(2)}`, corta: String(a).slice(2) + String(a + 1).slice(2), nome: `${a}/${String(a + 1).slice(2)}` }; };
const punti = (v: any): [number, number] | undefined => { const l = Array.isArray(v) ? v : v?.ft; return Array.isArray(l) && l.length === 2 && l.every((x) => Number.isInteger(x) && x >= 0 && x < 40) ? [l[0], l[1]] : undefined; };
/** Calendario di openfootball. Le giornate lontane hanno un giorno solo, uguale per tutti: è indicativo finché la lega non decide. */
export function leggiCalendario(j: any, fuso = 0): { gare: Gara[]; squadre: Record<string, string> } {
  const squadre: Record<string, string> = {}, gare: Gara[] = [], giorni = new Map<number, Map<string, number>>(), giornata = (m: any) => Number(/(\d+)\s*$/.exec(String(m.round || ""))?.[1] || 0), posto = (m: any) => m.date + " " + (m.time || "");
  for (const m of j?.matches || []) { const g = giornata(m), q = giorni.get(g) || giorni.set(g, new Map()).get(g)!; q.set(posto(m), (q.get(posto(m)) || 0) + 1); }
  for (const m of j?.matches || []) {
    if (!/^\d{4}-\d\d-\d\d$/.test(m.date || "") || !m.team1 || !m.team2) continue;
    const g = giornata(m), c = chiave(m.team1), f = chiave(m.team2), ora = /^\d\d:\d\d$/.test(m.time || "") ? m.time : ""; squadre[c] ||= String(m.team1); squadre[f] ||= String(m.team2);
    const q = giorni.get(g)!, r = punti(m.score), certa = ora ? q.size > 1 : q.get(posto(m))! * 2 < [...q.values()].reduce((a, b) => a + b, 0); // tutte alla stessa ora dello stesso giorno = ancora da decidere
    gare.push({ g, c, f, t: roma(m.date, ora || "15:00", ora ? fuso : 0), o: r || certa ? (ora ? 2 : 1) : 0, ...(r ? { r } : {}), ...(/postpon|rinvi/i.test(m.status || "") && !r ? { s: "rinviata" } : {}) });
  }
  return { gare, squadre };
}
/** CSV semplice: niente virgole nei campi che ci servono, ma le virgolette le toglie. */
export function righeCsv(t: string) {
  const l = t.replace(/^\uFEFF|^ï»¿/, "").split(/\r?\n/).filter((x) => x.trim()), T = (l.shift() || "").split(",").map((x) => x.trim().replace(/^"|"$/g, ""));
  return l.map((x) => { const v = x.split(","); return Object.fromEntries(T.map((k, i) => [k, (v[i] ?? "").trim().replace(/^"|"$/g, "")])) as Record<string, string>; });
}
const giornoCsv = (s: string) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s); if (m) return s; const q = /^(\d\d)\/(\d\d)\/(\d{2}|\d{4})$/.exec(s); return q ? `${q[3].length === 2 ? "20" + q[3] : q[3]}-${q[2]}-${q[1]}` : ""; };
type Riga = { d: string; c: string; f: string; nc: string; nf: string; r?: [number, number] };
/** Risultati di DataHub: c'è il giorno, non l'ora. */
export const leggiRisultati = (t: string): Riga[] => righeCsv(t).map((x) => { const r = [x.FTHG, x.FTAG].map((n) => (/^\d+$/.test(n || "") ? +n : -1)); return { d: giornoCsv(x.Date || ""), nc: x.HomeTeam || "", nf: x.AwayTeam || "", c: chiave(x.HomeTeam || ""), f: chiave(x.AwayTeam || ""), ...(r[0] >= 0 && r[1] >= 0 ? { r: r as [number, number] } : {}) }; }).filter((x) => x.d && x.nc && x.nf);
/** Partite di football-data.org (v4). */
export function leggiOrg(j: any): { gare: Gara[]; squadre: Record<string, string> } {
  const squadre: Record<string, string> = {}, gare: Gara[] = [];
  for (const m of j?.matches || []) {
    if (!m?.homeTeam?.name || !m?.awayTeam?.name || !m.utcDate) continue; const c = chiave(m.homeTeam.name), f = chiave(m.awayTeam.name), st = String(m.status || ""), ft = m.score?.fullTime; squadre[c] ||= m.homeTeam.shortName || m.homeTeam.name; squadre[f] ||= m.awayTeam.shortName || m.awayTeam.name;
    const r = ["FINISHED", "AWARDED", "IN_PLAY", "PAUSED"].includes(st) && Number.isInteger(ft?.home) && Number.isInteger(ft?.away) ? [ft.home, ft.away] as [number, number] : undefined;
    gare.push({ g: Number(m.matchday) || 0, c, f, t: Date.parse(m.utcDate), o: st === "SCHEDULED" ? (/T00:00/.test(m.utcDate) ? 0 : 1) : 2, ...(r ? { r } : {}), ...(st === "IN_PLAY" || st === "PAUSED" ? { s: "corso" } : ["POSTPONED", "SUSPENDED", "CANCELLED"].includes(st) ? { s: "rinviata" } : {}) });
  }
  return { gare, squadre };
}
/** Mette risultati e orari dentro il calendario; se il calendario non c'è lo ricostruisce dalle partite giocate. */
export function unisci(base: { gare: Gara[]; squadre: Record<string, string> }, righe: Riga[], conCalendario: boolean) {
  const gare = base.gare.map((g) => ({ ...g })), squadre = { ...base.squadre }, per = new Map(gare.map((g) => [g.c + " " + g.f, g])); let perse = 0;
  for (const x of righe) {
    let g = per.get(x.c + " " + x.f); if (!g) { if (conCalendario) { perse++; continue; } g = { g: 0, c: x.c, f: x.f, t: 0, o: 1 }; gare.push(g); per.set(x.c + " " + x.f, g); squadre[x.c] ||= x.nc; squadre[x.f] ||= x.nf; }
    if (!g.t || giornoDi(g.t) !== x.d) { g.t = roma(x.d, "15:00"); g.o = 1; } else if (!g.o) g.o = 1;
    if (x.r) { g.r = x.r; delete g.s; }
  }
  return { gare: gare.sort((a, b) => a.t - b.t || a.g - b.g), squadre, perse };
}
/** Per i campionati senza calendario: la giornata è la partita numero N della squadra che ne ha giocate di più. */
export function giornate(gare: Gara[]) { const n = new Map<string, number>(); for (const g of [...gare].sort((a, b) => a.t - b.t)) { if (g.g) continue; const k = Math.max(n.get(g.c) || 0, n.get(g.f) || 0) + 1; g.g = k; n.set(g.c, (n.get(g.c) || 0) + 1); n.set(g.f, (n.get(g.f) || 0) + 1); } return gare; }

/* ---------- classifica ---------- */
export type Posto = { k: string; p: number; g: number; v: number; n: number; s: number; gf: number; gs: number; forma: string };
const conta = (gare: Gara[], chi: string[]) => { const m = new Map<string, Posto>(chi.map((k) => [k, { k, p: 0, g: 0, v: 0, n: 0, s: 0, gf: 0, gs: 0, forma: "" }]));
  for (const x of [...gare].sort((a, b) => a.t - b.t)) { if (!x.r || x.s === "corso") continue; const a = m.get(x.c), b = m.get(x.f); if (!a || !b) continue; const [i, j] = x.r; a.g++; b.g++; a.gf += i; a.gs += j; b.gf += j; b.gs += i;
    if (i > j) { a.v++; b.s++; a.p += 3; a.forma += "V"; b.forma += "P"; } else if (i < j) { b.v++; a.s++; b.p += 3; a.forma += "P"; b.forma += "V"; } else { a.n++; b.n++; a.p++; b.p++; a.forma += "N"; b.forma += "N"; } }
  return [...m.values()]; };
/** Punti, poi scontri diretti (dove valgono, e solo se si sono giocati tutti), poi differenza reti e gol fatti. */
export function classifica(l: Pick<Lega, "gare" | "squadre">, scontri = false): Posto[] {
  const tutti = conta(l.gare, Object.keys(l.squadre)).map((x) => ({ ...x, forma: x.forma.slice(-5) })), dr = (a: Posto) => a.gf - a.gs, base = (a: Posto, b: Posto) => dr(b) - dr(a) || b.gf - a.gf || a.k.localeCompare(b.k), per = new Map<number, Posto[]>();
  for (const x of tutti) per.set(x.p, [...(per.get(x.p) || []), x]);
  return [...per.keys()].sort((a, b) => b - a).flatMap((p) => { const q = per.get(p)!; if (q.length < 2) return q; if (!scontri) return q.sort(base); const chi = new Set(q.map((x) => x.k)), tra = l.gare.filter((g) => chi.has(g.c) && chi.has(g.f)); if (tra.length < q.length * (q.length - 1) || tra.some((g) => !g.r || g.s)) return q.sort(base); const d = new Map(conta(tra, [...chi]).map((x) => [x.k, x])); return q.sort((a, b) => d.get(b.k)!.p - d.get(a.k)!.p || dr(d.get(b.k)!) - dr(d.get(a.k)!) || base(a, b)); });
}

/* ---------- parole ---------- */
const LA = new Set("roma lazio juventus fiorentina cremonese salernitana sampdoria reggiana carrarese juvestabia sociedad".split(" "));
const art = (k: string, n: string) => (LA.has(k) ? "la " : /^[aeiouàèéìòùhö]/i.test(n) ? "l’" : k !== "st-pauli" && /^(?:s[^aeiouü]|z)/i.test(n) ? "lo " : "il ");
const con = (prep: "di" | "a", k: string, n: string) => { const a = art(k, n), p = prep === "di" ? "del" : "al"; return (a === "il " ? p + " " : a === "lo " ? p + "lo " : a === "la " ? p + "la " : p + "l’") + n; };
const piega = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’`]/g, "'").replace(/\s+/g, " ").trim(), maius = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const piu = (g: string, n: number) => giornoDi(Date.parse(g + "T12:00:00Z") + n * GIORNO);
/** «domenica 3 gennaio alle 20:45» · «oggi alle 18:00» · senza ora sicura lo dice */
export function quandoGioca(g: Pick<Gara, "t" | "o">, ora = Date.now()) {
  const d = giornoDi(g.t), o = giornoDi(ora), n = Math.round((Date.parse(d) - Date.parse(o)) / GIORNO), l = new Date(d + "T12:00:00Z").toLocaleDateString("it-IT", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }), x = n === 0 ? "oggi" : n === 1 ? "domani" : n === -1 ? "ieri" : l;
  return g.o === 2 ? `${x} alle ${oraDi(g.t)}` : g.o === 1 ? `${x}, ora da confermare` : `${l}, giorno e ora da confermare`;
}

/* ---------- il servizio ---------- */
const BASI = { of: "https://raw.githubusercontent.com/openfootball/football.json/master", dh: "https://raw.githubusercontent.com/datasets/football-datasets/main/datasets", org: "https://api.football-data.org/v4" };
const UA = { "User-Agent": "StelvioConcierge/1 (assistente personale, poche richieste)" };
type Fonte = { t: number; e?: string; st?: string; gare?: Gara[]; sq?: Record<string, string>; righe?: Riga[] };
type Pref = { k?: string; l?: string; prima?: number; dopo?: boolean; cal?: boolean; da?: number };
type Opz = { cartella: string; leggi: (k: string, d: any) => any; scrivi: (k: string, v: any) => void; persone: () => string[]; basi?: Partial<typeof BASI>; adesso?: () => number };
export type Avviso = { chiave: string; title: string; body: string; url: string; tag: string };
const errore = (m: string, stato = 400) => Object.assign(new Error(m), { stato });

export function calcio({ cartella, leggi, scrivi, persone, basi, adesso = Date.now }: Opz) {
  mkdirSync(cartella, { recursive: true });
  const B = { ...BASI, ...basi }, FILE = join(cartella, "calcio.json"); let A: { f: Record<string, Record<string, Fonte>>; visto: number } = { f: {}, visto: 0 }, L: Record<string, Lega & { fermi: boolean; cl: Posto[] }> = {}, pronto: { json: string; gz: Uint8Array; e: string } | null = null, inCorso: Promise<void> | null = null, guasti = 0, ultimo = 0;
  try { const j = JSON.parse(readFileSync(FILE, "utf8")); if (j?.f) A = { f: j.f, visto: Number(j.visto) || 0 }; } catch {}
  const salva = () => { try { writeFileSync(FILE + ".tmp", JSON.stringify(A)); renameSync(FILE + ".tmp", FILE); } catch (e: any) { console.warn("Calcio: non riesco a salvare", e?.message); } };
  const chiaveOrg = () => String(leggi("calcio_org", "") || ""), pref = (uid: string): Pref => leggi("calcio:" + uid, {}) || {};
  function monta(id: string) {
    const d = DEF[id], x = A.f[id] || {}, base = chiaveOrg() && x.org?.gare?.length ? x.org : x.of?.gare?.length ? x.of : null; if (!base && !x.dh?.righe?.length) return delete L[id];
    const u = unisci({ gare: base?.gare || [], squadre: base?.sq || {} }, x.dh?.righe && (!base || x.dh.st === base.st) ? x.dh.righe : [], !!base); if (!base) giornate(u.gare);
    const fatti = u.gare.filter((g) => g.r && g.s !== "corso"), sq = Object.keys(u.squadre).length, vecchie = u.gare.filter((g) => !g.r && !g.s && g.t < adesso() - 8 * GIORNO).length;
    L[id] = { id, stagione: (base || x.dh)!.st || "", squadre: u.squadre, gare: u.gare, fino: fatti.length ? giornoDi(Math.max(...fatti.map((g) => g.t))) : "", letto: Math.max(x.of?.t || 0, x.dh?.t || 0, x.org?.t || 0), fermi: vecchie >= sq / 2, cl: classifica(u, d.scontri) }; return true;
  }
  const rifai = (ids: string[]) => { for (const id of ids) monta(id); pronto = null; };
  rifai(CAMPIONATI.map((c) => c.id));
  async function prendi(url: string, e = "", capi: Record<string, string> = {}) {
    const r = await fetch(url, { headers: { ...UA, ...capi, ...(e ? { "If-None-Match": e } : {}) }, signal: AbortSignal.timeout(20_000) });
    if (r.status !== 200) { await r.body?.cancel().catch(() => {}); return { s: r.status, x: "", e }; }
    const x = await r.text(); if (x.length > 3e6) throw new Error("troppo grande"); return { s: 200, x, e: r.headers.get("etag") || "" };
  }
  const pausa = (ms: number) => new Promise((ok) => setTimeout(ok, ms)), scaduta = (f: Fonte | undefined, ogni: number) => !f || adesso() - f.t > ogni;
  /** Una passata su tutte le fonti: chiede solo quello che è scaduto, e quasi sempre la risposta è «niente di nuovo» (304). */
  async function passa() {
    const st = stagioneDi(giornoDi(adesso())), ch = chiaveOrg(), cambiati = new Set<string>(); let mosso = false; ultimo = adesso();
    for (const d of CAMPIONATI) {
      const x = (A.f[d.id] ||= {});
      const una = async (k: "of" | "dh" | "org", ogni: number, url: string, leggo: (t: string) => Partial<Fonte>, capi = {}) => {
        const f = x[k], stessa = f?.st === st.lunga; if (!scaduta(f, f && !f.gare && !f.righe ? 3 * GIORNO : ogni)) return; mosso = true;
        try {
          const r = await prendi(url, stessa ? f!.e : "", capi);
          if (r.s === 200) { const n = leggo(r.x); if (n.gare?.length || n.righe?.length) { x[k] = { ...n, t: adesso(), e: r.e, st: st.lunga }; cambiati.add(d.id); } else x[k] = { ...f, t: adesso() }; }
          else if (r.s === 304 || r.s === 404) x[k] = { ...f, t: adesso() }; // 404: la stagione nuova non c'è ancora, si tiene quella che c'è
          else { if (k === "org" && [400, 401, 403].includes(r.s)) scrivi("calcio_org_no", r.s); x[k] = { ...f, t: adesso() - ogni + ORA }; guasti++; }
        } catch { x[k] = { ...f, t: adesso() - ogni + ORA }; guasti++; } // rete giù: si riprova fra un'ora, intanto restano i dati di prima
      };
      if (d.of) await una("of", GIORNO, `${B.of}/${st.lunga}/${d.of}.json`, (t) => { const c = leggiCalendario(JSON.parse(t), d.fuso); return { gare: c.gare, sq: c.squadre }; });
      if (d.dh) await una("dh", 3 * ORA, `${B.dh}/${d.dh}/season-${st.corta}.csv`, (t) => ({ righe: leggiRisultati(t) }));
      if (d.org && ch && scaduta(x.org, 12 * ORA)) { await una("org", 12 * ORA, `${B.org}/competitions/${d.org}/matches?season=${st.anno}`, (t) => { const c = leggiOrg(JSON.parse(t)); return { gare: c.gare, sq: c.squadre }; }, { "X-Auth-Token": ch }); await pausa(basi ? 5 : 7000); } // al massimo 10 richieste al minuto
    }
    if (cambiati.size) rifai([...cambiati]); if (mosso) salva();
  }
  /** Le partite di adesso, con la chiave: una richiesta sola per tutti i campionati. */
  async function vive() {
    const ch = chiaveOrg(), t = adesso(); if (!ch || !Object.entries(L).some(([id, l]) => DEF[id].org && l.gare.some((g) => g.o === 2 && g.t < t && g.t > t - 2.6 * ORA && (!g.r || g.s === "corso")))) return;
    const g = giornoDi(t), r = await prendi(`${B.org}/matches?competitions=${CAMPIONATI.filter((c) => c.org).map((c) => c.org).join(",")}&dateFrom=${piu(g, -1)}&dateTo=${piu(g, 1)}`, "", { "X-Auth-Token": ch }); if (r.s !== 200) return;
    const j = JSON.parse(r.x), mossi = new Set<string>();
    for (const m of j.matches || []) { const d = CAMPIONATI.find((c) => c.org === m.competition?.code), o = d && A.f[d.id]?.org; if (!o?.gare) continue; const n = leggiOrg({ matches: [m] }).gare[0], v = n && o.gare.find((x) => x.c === n.c && x.f === n.f); if (v && (String(v.r) !== String(n.r) || v.s !== n.s || v.t !== n.t)) { Object.assign(v, { t: n.t, o: n.o }); n.r ? (v.r = n.r) : delete v.r; n.s ? (v.s = n.s) : delete v.s; mossi.add(d!.id); } }
    if (mossi.size) { rifai([...mossi]); salva(); }
  }
  const giro = () => (inCorso ||= passa().catch((e) => console.warn("Calcio:", e?.message)).finally(() => { inCorso = null; }));
  const tifosi = () => persone().filter((u) => pref(u).k).length, serve = () => adesso() - A.visto < 3 * GIORNO || tifosi() > 0; // se non lo guarda nessuno non si chiede niente a nessuno
  const di = (k: string) => Object.values(L).filter((l) => l.squadre[k]).flatMap((l) => l.gare.filter((g) => g.c === k || g.f === k).map((g) => ({ g, l }))).sort((a, b) => a.g.t - b.g.t);
  const nome = (l: Lega, k: string) => squadra(k, l.squadre[k])[0], lega = (k: string) => Object.values(L).filter((l) => l.id !== "cl" && l.squadre[k])[0];
  const prossima = (k: string) => di(k).find(({ g }) => !g.s?.startsWith("r") && ((!g.r && g.t > adesso() - 2.6 * ORA) || g.s === "corso")), fatte = (k: string) => di(k).filter(({ g }) => g.r && g.s !== "corso");
  /** per la pagina Oggi: poche cose, sempre pronte */
  function breve(uid: string) {
    const p = pref(uid), l = p.k ? lega(p.k) : undefined; if (!p.k) return null; if (!l) return { k: p.k, nome: squadra(p.k)[0], m: squadra(p.k).slice(1) };
    const x = prossima(p.k), u = fatte(p.k).at(-1), pos = l.cl.findIndex((c) => c.k === p.k), altra = (q: { g: Gara; l: Lega }) => { const casa = q.g.c === p.k, a = casa ? q.g.f : q.g.c; return { t: q.g.t, o: q.g.o, casa, con: nome(q.l, a), cm: squadra(a).slice(1), l: DEF[q.l.id].nome, ...(q.g.r ? { r: casa ? q.g.r : [q.g.r[1], q.g.r[0]] } : {}), ...(q.g.s ? { s: q.g.s } : {}) }; };
    return { k: p.k, nome: nome(l, p.k), m: squadra(p.k).slice(1), ...(l.fermi || !l.cl[pos]?.g ? {} : { posto: pos + 1, punti: l.cl[pos].p }), ...(x ? { pross: altra(x) } : {}), ...(u ? { ult: altra(u) } : {}) };
  }
  /** avvisi sul telefono: chi chiama li manda una volta sola, con la chiave */
  function avvisi(uid: string): Avviso[] {
    const p = pref(uid), ora = adesso(), out: Avviso[] = []; if (!p.k || (!p.prima && !p.dopo)) return out;
    for (const { g, l } of di(p.k)) {
      if (g.t < ora - 5 * GIORNO || g.t > ora + 2 * GIORNO || g.s === "rinviata") continue; const casa = g.c === p.k, k = `${uid}:${g.c}:${g.f}:${l.stagione}`, noi = nome(l, p.k), loro = casa ? g.f : g.c, url = "/#calcio", tag = `calcio-${g.c}-${g.f}`;
      if (p.prima && !g.r && g.o === 2 && ora >= g.t - p.prima * MIN && ora < g.t) out.push({ chiave: `calcio:prima:${k}:${giornoDi(g.t)}`, title: `⚽ ${nome(l, g.c)} – ${nome(l, g.f)}`, body: `Si gioca alle ${oraDi(g.t)}. ${DEF[l.id].nome}, giornata ${g.g}.`, url, tag });
      if (p.prima && !g.r && g.o === 1 && giornoDi(g.t) === giornoDi(ora) && oraDi(ora) >= "09:00" && oraDi(ora) < "13:00") out.push({ chiave: `calcio:prima:${k}:${giornoDi(g.t)}`, title: `⚽ Oggi gioca ${art(p.k, noi)}${noi}`, body: `Contro ${art(loro, nome(l, loro))}${nome(l, loro)}, ${casa ? "in casa" : "in trasferta"}. L’ora non è ancora nel mio calendario.`, url, tag });
      if (p.dopo && g.r && g.s !== "corso" && g.t > (p.da || 0) - 3 * ORA) { const [a, b] = casa ? g.r : [g.r[1], g.r[0]]; out.push({ chiave: `calcio:dopo:${k}`, title: `⚽ ${nome(l, g.c)} – ${nome(l, g.f)} ${g.r[0]}-${g.r[1]}`, body: `${maius(art(p.k, noi))}${noi} ${a > b ? "ha vinto" : a < b ? "ha perso" : "ha pareggiato"}. ${DEF[l.id].nome}, giornata ${g.g}.`, url, tag }); }
    }
    return out;
  }
  /** le partite della squadra del cuore per l'agenda e per il calendario dell'iPhone: solo quelle con il giorno sicuro */
  function eventi(uid: string, da = 0, anche = false) {
    const p = pref(uid); if (!p.k || (!anche && p.cal === false)) return [];
    return di(p.k).filter(({ g }) => g.t >= da && g.o > 0 && g.s !== "rinviata").map(({ g, l }) => ({ id: `calcio-${l.id}-${g.c}-${g.f}-${l.stagione}`, titolo: `${nome(l, g.c)} – ${nome(l, g.f)}${g.r && g.s !== "corso" ? ` ${g.r[0]}-${g.r[1]}` : ""}`, giorno: giornoDi(g.t), ora: g.o === 2 ? oraDi(g.t) : "", fine: g.o === 2 ? oraDi(g.t + 115 * MIN) : "", note: `${DEF[l.id].nome}, giornata ${g.g}${g.o === 1 && !g.r ? ". Ora da confermare" : ""}`, casa: g.c === p.k }));
  }

  /* ---------- quello che si può chiedere in chat e a Siri ---------- */
  const SOPRANNOMI: Record<string, string> = { juve: "juventus", viola: "fiorentina", toro: "torino", barca: "barcelona", barcellona: "barcelona", "manchester city": "manchester-city", city: "manchester-city", united: "manchester-united", "real madrid": "real-madrid", real: "real-madrid", "atletico madrid": "atletico-madrid", bayern: "bayern", psg: "psg", "paris saint germain": "psg", marsiglia: "marseille", nizza: "nice", siviglia: "sevilla", dortmund: "dortmund", lipsia: "leipzig", francoforte: "eintracht-frankfurt" };
  function qualeSquadra(t: string, no = "") { // la prima squadra nominata, dal nome più lungo
    const v = new Map<string, string>(); for (const l of Object.values(L)) for (const k of Object.keys(l.squadre)) v.set(piega(nome(l, k)), k); for (const [n, k] of Object.entries(SOPRANNOMI)) if (lega(k)) v.set(n, k);
    for (const [n, k] of [...v].sort((a, b) => b[0].length - a[0].length)) if (new RegExp(`(?:^|[^a-z0-9])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9])`).test(t) && k !== no) return k; return "";
  }
  const qualeLega = (t: string) => (/\bserie b\b/.test(t) ? "it2" : /\bserie a\b|\bcampionato italiano\b/.test(t) ? "it1" : /\bpremier\b|\bcampionato inglese\b/.test(t) ? "en1" : /\bliga\b(?! portugal| portoghese)|\bcampionato spagnolo\b/.test(t) ? "es1" : /\bbundesliga\b|\bcampionato tedesco\b/.test(t) ? "de1" : /\bligue 1\b|\bcampionato francese\b/.test(t) ? "fr1" : /\beredivisie\b|\bcampionato olandese\b/.test(t) ? "nl1" : /\bprimeira\b|\bcampionato portoghese\b/.test(t) ? "pt1" : /\bchampionship\b/.test(t) ? "en2" : /\bchampions\b/.test(t) ? "cl" : "");
  const ris = (l: Lega, g: Gara) => `${nome(l, g.c)} – ${nome(l, g.f)}${g.r ? ` ${g.r[0]}-${g.r[1]}${g.s === "corso" ? " (in corso)" : ""}` : g.s ? ` (${g.s})` : g.o === 2 ? ` alle ${oraDi(g.t)}` : ""}`;
  const alGiorno = (g: string) => new Date(g + "T12:00:00Z").toLocaleDateString("it-IT", { timeZone: "UTC", day: "numeric", month: "long" });
  function comeE(k: string, q: { g: Gara; l: Lega }) { const [a, b] = q.g.c === k ? q.g.r! : [q.g.r![1], q.g.r![0]], n = nome(q.l, k), av = q.g.c === k ? q.g.f : q.g.c, an = nome(q.l, av), d = quandoGioca({ t: q.g.t, o: 1 }, adesso()).replace(", ora da confermare", ""); return `${maius(art(k, n))}${n} ${a > b ? "ha vinto" : a < b ? "ha perso" : "ha pareggiato"} ${a}-${b} ${q.g.c === k ? "in casa contro" : "in trasferta contro"} ${art(av, an)}${an}, ${d}.`; }
  function chat(uid: string, testo: string): { testo: string; azioni: string[] } | null {
    const t = piega(testo).replace(/^(?:ehi |ciao |ok )?stelvio[,:!]?\s*/, ""), p = pref(uid), R = (x: string) => ({ testo: x, azioni: [] as string[] });
    if (/^(?:segna(?!no)|aggiungi|metti|ricorda|crea|sposta|cancella|elimina|prenota|compra|annota|fissa|scrivi|manda)/.test(t)) return null;
    const scelta = /^(?:io )?(?:tifo|sono tifoso|sono tifosa|sono un tifoso|sono una tifosa|la mia squadra(?: del cuore)? e|il mio cuore batte per)\b(.*)$/.exec(t);
    if (scelta) { const k = qualeSquadra(scelta[1]); if (!k) return scelta[1].trim() ? R("Questa squadra non la trovo. Apri Calcio e sceglila dall’elenco.") : null; const l = lega(k); scrivi("calcio:" + uid, { prima: 60, dopo: true, cal: true, ...p, k, l: l.id, da: adesso() }); const x = prossima(k), n = nome(l, k); return { testo: `Segnato: tifi ${art(k, n)}${n}.${x ? ` Prossima partita: ${nome(x.l, x.g.c)} – ${nome(x.l, x.g.f)}, ${quandoGioca(x.g, adesso())}.` : ""}`, azioni: ["Squadra del cuore: " + n] }; }
    const parla = /\b(?:gioca(?:no|to)?|giochiamo|partit[ae]|risultat[oi]|classifica|campionat[oi]|calcio|giornata|serie [ab]|premier|bundesliga|ligue 1|champions|finit[ao]|vinto|perso|pareggiato|punti|posto|posizione|prim[ao]|calendario|squadra del cuore)\b/.test(t); if (!parla) return null;
    const k0 = qualeSquadra(t), l0 = qualeLega(t), mia = /\b(?:la mia squadra|squadra del cuore|giochiamo|abbiamo (?:vinto|perso|pareggiato|giocato)|siamo (?:in classifica|primi))\b/.test(t), k = k0 || (mia || (!l0 && /\b(?:quando (?:gioca|si gioca)|prossima partita|a che ora (?:e|c'e) la partita)\b/.test(t)) ? p.k || "" : "");
    if (mia && !p.k && !k0) return R("Non so ancora per chi tifi. Apri Calcio e scegli la squadra, oppure dimmi «tifo» e il nome.");
    if (/\bclassifica\b/.test(t) || ((k || l0) && /\bchi e (?:prim[ao]|in testa)\b|\b(?:quanti punti|a che posto|che posizione)\b/.test(t))) {
      const l = L[l0 || (k ? lega(k)?.id : "") || (p.k && lega(p.k)?.id) || "it1"]; if (!l) return /\bclassifica\b/.test(t) && (k || l0) ? R("Questa classifica non ce l’ho ancora: apri Calcio, così la carico.") : null; if (l.fermi || !l.cl.some((x) => x.g)) return R(`Di ${DEF[l.id].nome} ho solo il calendario, non tutti i risultati.`);
      const i = k ? l.cl.findIndex((x) => x.k === k) : -1; if (i >= 0 && !/^\s*classifica\b/.test(t)) { const n = nome(l, k); return R(`${maius(art(k, n))}${n} è al ${i + 1}° posto in ${DEF[l.id].nome} con ${l.cl[i].p} punti in ${l.cl[i].g} partite.${i ? ` Prima: ${nome(l, l.cl[0].k)} con ${l.cl[0].p}.` : ""} Risultati fino al ${alGiorno(l.fino)}.`); }
      return R(`${DEF[l.id].nome}, risultati fino al ${alGiorno(l.fino)}: ${l.cl.slice(0, 6).map((x, j) => `${j + 1} ${nome(l, x.k)} ${x.p}`).join(", ")}.${i >= 6 ? ` ${maius(art(k, nome(l, k)))}${nome(l, k)} è al ${i + 1}° posto con ${l.cl[i].p}.` : ""}`);
    }
    const k1 = k0 && qualeSquadra(t, k0), tra = k1 ? di(k0).filter(({ g }) => g.c === k1 || g.f === k1) : [], ora = adesso();
    if (tra.length) { const u = tra.filter(({ g }) => g.r).at(-1), x = tra.find(({ g }) => !g.r && g.s !== "rinviata"), fi = u && `${ris(u.l, u.g)}, ${quandoGioca({ t: u.g.t, o: 1 }, ora).replace(", ora da confermare", "")}`, pr = x && `${nome(x.l, x.g.c)} – ${nome(x.l, x.g.f)}, ${quandoGioca(x.g, ora)}`; return R(/\b(?:quando|prossim[ae]|gioca(?:no)?)\b/.test(t) && pr ? `${pr}.` : [fi, pr && `${fi ? "La prossima: " : ""}${pr}`].filter(Boolean).join(". ") + "."); }
    if (k && /\b(?:finit[ao]|risultat[oi]|vinto|perso|pareggiato|quanto (?:ha|hanno) fatto|com'e andata|ultima partita|giocato)\b/.test(t)) { const c = di(k).find(({ g }) => g.s === "corso"); if (c) return R(`Si sta giocando: ${ris(c.l, c.g)}.`); const u = fatte(k).at(-1); return u ? R(comeE(k, u)) : null; }
    if (k && /\b(?:gioca(?:no)?|giochiamo|prossim[ae]|partit[ae]|calendario|quando|contro chi)\b/.test(t)) {
      const x = prossima(k), l = lega(k), n = l ? nome(l, k) : ""; if (!x) return l ? R(`Non vedo altre partite ${con("di", k, n)} in calendario.`) : null; const av = x.g.c === k ? x.g.f : x.g.c, an = nome(x.l, av); if (x.g.s === "corso") return R(`Si sta giocando: ${ris(x.l, x.g)}.`);
      const breveQ = (g: Gara) => quandoGioca(g, ora).replace(", giorno e ora da confermare", ""), poi = /\bcalendario\b|\bprossime\b/.test(t) ? di(k).filter(({ g }) => g.t > x.g.t && !g.r).slice(0, 3) : [], forse = [x, ...poi].filter((y) => !y.g.o).length, dove = `${x.g.c === k ? "in casa contro" : "in trasferta contro"} ${art(av, an)}${an}, ${DEF[x.l.id].nome}`;
      return R(`${maius(art(k, n))}${n} ${x.g.o ? "gioca" : "dovrebbe giocare"} ${breveQ(x.g)}, ${dove}.${poi.length ? ` Poi ${poi.map((y) => `${nome(y.l, y.g.c)} – ${nome(y.l, y.g.f)}, ${breveQ(y.g)}`).join("; ")}.` : ""}${forse ? (forse > 1 ? " Giorni e ore sono da confermare." : " Giorno e ora sono da confermare.") : ""}`);
    }
    if (/\b(?:partite|risultati|chi gioca|giornata)\b/.test(t) && (l0 || /\b(?:oggi|stasera|domani|ieri|calcio|campionat[oi])\b/.test(t))) {
      const oggi = giornoDi(ora), d = /\bieri\b/.test(t) ? piu(oggi, -1) : /\bdomani\b/.test(t) ? piu(oggi, 1) : /\b(?:oggi|stasera)\b/.test(t) ? oggi : "", ll = Object.values(L).filter((l) => !l0 || l.id === l0);
      if (d) { const r = ll.map((l) => [l, l.gare.filter((g) => giornoDi(g.t) === d && g.o > 0 && (!/\bstasera\b/.test(t) || (g.o === 2 && oraDi(g.t) >= "18:00")))] as const).filter((x) => x[1].length), q = /\bieri\b/.test(t) ? "Ieri" : /\bdomani\b/.test(t) ? "Domani" : /\bstasera\b/.test(t) ? "Stasera" : "Oggi"; return R(r.length ? `${q}: ${r.slice(0, 4).map(([l, g]) => `${DEF[l.id].nome}, ${g.slice(0, 10).map((x) => ris(l, x)).join(", ")}`).join(". ")}.` : `${q} non vedo partite${l0 ? " di " + DEF[l0].nome : ""} con il giorno confermato.`); }
      const l = L[l0]; if (!l) return l0 ? R(l0 === "cl" ? "Per la Champions League serve la chiave gratuita di football-data.org: la aggiunge chi gestisce Stelvio, in Calcio." : "Questo campionato non ce l’ho ancora.") : null; const f = l.gare.filter((g) => g.r), n = f.at(-1)?.g; return n && !l.fermi ? R(`${DEF[l.id].nome}, giornata ${n}: ${l.gare.filter((g) => g.g === n).map((g) => ris(l, g)).join(", ")}.`) : null;
    }
    return null;
  }

  /* ---------- per la pagina ---------- */
  function tutto() {
    if (pronto) return pronto;
    const l = CAMPIONATI.filter((c) => L[c.id]).map((c) => { const x = L[c.id], k = Object.keys(x.squadre).sort((a, b) => nome(x, a).localeCompare(nome(x, b), "it")), n = new Map(k.map((y, i) => [y, i])); return { id: c.id, nome: c.nome, paese: c.paese, bandiera: c.bandiera, stagione: x.stagione, fino: x.fino, letto: x.letto, ...(x.fermi ? { fermi: 1 } : {}), sq: k.map((y) => [y, ...squadra(y, x.squadre[y])]), g: x.gare.map((g) => [g.g, n.get(g.c), n.get(g.f), Math.round(g.t / MIN), g.o, ...(g.r || (g.s ? [null, null] : [])), ...(g.s ? [g.s] : [])]), cl: x.fermi ? [] : x.cl.map((p) => [n.get(p.k), p.p, p.g, p.v, p.n, p.s, p.gf, p.gs, p.forma]) }; });
    const json = JSON.stringify({ leghe: l, org: !!chiaveOrg() }); return (pronto = { json, gz: Bun.gzipSync(Buffer.from(json)), e: `"c${Bun.hash(json).toString(36)}"` });
  }
  return {
    aggiorna: giro, vive, breve, avvisi, eventi, chat, tifosi,
    stato: () => ({ campionati: Object.keys(L).length, aggiornato: Math.max(0, ...Object.values(L).map((l) => l.letto)), guasti, chiave: !!chiaveOrg() }),
    mia: pref, dimentica: (uid: string) => scrivi("calcio:" + uid, {}),
    avvia() { const g = () => { if (serve() && adesso() - ultimo > 9 * MIN) giro(); }; setTimeout(g, 20_000); setInterval(g, 10 * MIN); setInterval(() => { if (serve()) vive().catch(() => {}); }, 2 * MIN); },
    /** tutti i campionati in una volta, compressi: il telefono li tiene e funzionano anche senza rete */
    async dati(req: Request, h: Record<string, string>) {
      const prima = adesso() - A.visto > 3 * GIORNO; if (adesso() - A.visto > ORA) { A.visto = adesso(); salva(); } const p = giro(); if (!Object.keys(L).length || prima) await Promise.race([p, pausa(18_000)]);
      const x = tutto(), c = { ...h, "Cache-Control": "private, no-cache", ETag: x.e, "Content-Type": "application/json; charset=utf-8", Vary: "Accept-Encoding" }; if (req.headers.get("if-none-match") === x.e) return new Response(null, { status: 304, headers: c });
      return /\bgzip\b/.test(req.headers.get("accept-encoding") || "") ? new Response(x.gz, { headers: { ...c, "Content-Encoding": "gzip" } }) : new Response(x.json, { headers: c });
    },
    async api(via: string, m: string, b: any, u: { uid: string; admin: boolean }) {
      if (via === "mia" && m === "GET") return { mia: pref(u.uid), ...(u.admin ? { gestisce: true, chiave: chiaveOrg() ? (leggi("calcio_org_no", 0) ? "no" : "si") : "" } : {}) };
      if (via === "mia" && m === "POST") {
        const p = pref(u.uid), n: Pref = { prima: 60, dopo: true, cal: true, ...p };
        if ("squadra" in b) { const k = String(b.squadra || ""); if (!k) { scrivi("calcio:" + u.uid, {}); return { mia: {} }; } const l = lega(k); if (!l) throw errore("Questa squadra non la trovo: aggiorna la pagina e riprova."); if (k !== p.k) n.da = adesso(); n.k = k; n.l = l.id; }
        if ("prima" in b) n.prima = [0, 15, 30, 60, 120, 180].includes(Number(b.prima)) ? Number(b.prima) : 60; if ("dopo" in b) n.dopo = !!b.dopo; if ("cal" in b) n.cal = !!b.cal; if (!n.k) throw errore("Prima scegli la squadra."); scrivi("calcio:" + u.uid, n); return { mia: n };
      }
      if (via === "chiave" && m === "POST") {
        if (!u.admin) throw errore("Può farlo solo chi gestisce Stelvio.", 403); const c = String(b.chiave || "").trim(); if (!c) { scrivi("calcio_org", ""); scrivi("calcio_org_no", 0); for (const x of Object.values(A.f)) delete x.org; salva(); rifai(CAMPIONATI.map((y) => y.id)); return { chiave: "" }; }
        if (!/^[A-Za-z0-9]{20,64}$/.test(c)) throw errore("Questa non sembra una chiave di football-data.org: è una fila di lettere e numeri."); let s = 0; try { s = (await prendi(`${B.org}/competitions/SA`, "", { "X-Auth-Token": c })).s; } catch { throw errore("football-data.org non risponde: riprova tra poco.", 502); }
        if (s !== 200) throw errore([400, 401, 403].includes(s) ? "football-data.org non riconosce questa chiave." : "football-data.org non risponde: riprova tra poco."); scrivi("calcio_org", c); scrivi("calcio_org_no", 0); for (const x of Object.values(A.f)) delete x.org; if (inCorso) await inCorso; giro(); return { chiave: "si" };
      }
      throw errore("Non trovato", 404);
    },
  };
}
