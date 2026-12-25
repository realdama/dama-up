# collega gli uffici degli agenti a DamaLog Logistics: python3 -I damalog.py CARTELLA_APP  (si può rilanciare: salta quello che c'è già)
import sys, os, re, shutil
A = sys.argv[1]; qui = os.path.dirname(os.path.abspath(__file__))
def patch(f, coppie):
    p = os.path.join(A, f); s = open(p).read()
    for vecchio, nuovo in coppie:
        if nuovo in s: continue
        assert s.count(vecchio) == 1, (f, s.count(vecchio), vecchio[:110]); s = s.replace(vecchio, nuovo)
    open(p, 'w').write(s)
V = re.search(r'const VERSIONE = "([^"]+)"', open(os.path.join(A, 'server.ts')).read()).group(1)
# 1. il server: la scrittura di un documento diventa una funzione, così la usano la sincronizzazione e gli agenti
CORPO = '''        const autore = prima?.autore || c.id, s = ++SEQ;
'''
s = open(os.path.join(A, 'server.ts')).read()
if 'function mettiDoc(' not in s:
    a = s.index("        const autore = prima?.autore || c.id, s = ++SEQ;\n"); fine = "        dopo.push(() => reagisci(c, x.tipo, x.id, dati, vecchio, autore, per, perPrima));\n"; b = s.index(fine) + len(fine); blocco = s[a:b]
    assert blocco.count('continue;') == 2, blocco.count('continue;')
    f = '/** scrive (o toglie) un documento già controllato: la usano la sincronizzazione dei telefoni e gli agenti */\nfunction mettiDoc(c: Chi, x: any, prima: Riga | null | undefined, agg: number, dopo: (() => void)[]) {\n' + ''.join(r[6:] if r.startswith('        ') else r for r in blocco.replace('continue;', 'return;').splitlines(True)) + '}\n'
    s = s[:a] + '        mettiDoc(c, x, prima, agg, dopo);\n' + s[b:]; i = s.index('/* ---------------- sincronizzazione ---------------- */\n'); s = s[:i] + f + '\n' + s[i:]; open(os.path.join(A, 'server.ts'), 'w').write(s)
patch('server.ts', [
('import { dati } from "./dati.ts";\n', 'import { dati } from "./dati.ts";\nimport { agenti } from "./agenti.mjs"; import { squadra } from "./agenti-squadra.mjs";\n'),
('const servi = (hostname: string) => Bun.serve({\n', '''/* ---------------- uffici degli agenti: agenti.mjs è lo stesso in tutte le app Dama, agenti-squadra.mjs è di questa ---------------- */
function cambiaAg(x: { id: string; tipo: string; dati?: any; via?: boolean }, nome: string) {
  const dopo: (() => void)[] = [], capi = uno<{ id: string }>("SELECT id FROM utenti WHERE ruolo='capo' ORDER BY creato LIMIT 1")?.id || ""; // chi firma i documenti nuovi: chi gestisce
  db.transaction(() => mettiDoc({ id: capi, nome, ruolo: "capo" } as Chi, x, uno<Riga>("SELECT autore, per, agg, tipo, via, dati FROM doc WHERE id=?", x.id), Date.now(), dopo))();
  for (const f of dopo) try { f(); } catch (e) { console.error(e); } B.registra("", "agente " + nome + (x.via ? ": tolto " : ": ") + x.tipo, x.id); return x.id;
}
const AGENTI: any = agenti({ db, app: "damalog", nome: "DamaLog Logistics", colore: ["#ccff00", "#0a0c00"], gruppo: process.env.GRUPPO_KEY || "", gruppoHash: process.env.GRUPPO_HASH || "", chiave: () => process.env.GEMINI_API_KEY || "", avvisa: (t: string, x: string, dove: string) => B.avvisaCapi(t, x, dove), squadra: squadra({
  docs: (tipo: string) => tutti<any>("SELECT id, autore, per, dati FROM doc WHERE tipo=? AND via=0", tipo).map((r) => ({ ...JSON.parse(r.dati), id: r.id, autore: r.autore, per: r.per })), persone: () => tutti<any>("SELECT id, nome, ruolo FROM utenti"),
  scrivi: (id: string | null, tipo: string, d: any, nome: string) => cambiaAg({ id: id || "ag-" + randomBytes(8).toString("hex"), tipo, dati: d }, nome), togli: (id: string, nome: string) => { const r = uno<Riga>("SELECT tipo FROM doc WHERE id=? AND via=0", id); if (r) cambiaAg({ id, tipo: r.tipo, via: true }, nome); },
  avvisa: (uid: string, titolo: string, corpo: string, link: string) => B.avvisa(uid, titolo, corpo, link), conta, orario: orarioLavoro, scadenzaPrev, SCADENZE, MOTIVI, PROBLEMI, RICHIESTE, VOCI }) });
async function uffici(req: Request, via: string, ip: string): Promise<Response | null> {
  if (via !== "/api/agenti" && !via.startsWith("/api/agenti/")) return null; const c = via === "/api/agenti/gruppo" ? null : B.serveCapo(req); // Dama Group entra con la sua chiave, controllata dal motore
  const r = await AGENTI.rispondi({ metodo: req.method, via, ip, cerca: new URL(req.url).searchParams, corpo: () => B.corpo(req, 60_000), chi: c && { uid: c.id, nome: c.nome, capo: true }, testa: (n: string) => req.headers.get(n) }); return json(r.corpo, r.stato);
}

const servi = (hostname: string) => Bun.serve({
'''),
('      if (via === "/api/integrazioni/turni") {', '      if (via === "/api/agenti/gruppo") { const r = await uffici(req, via, ip); if (r) return r; } // Dama Group: come sopra, ha la sua chiave\n      if (via === "/api/integrazioni/turni") {'),
('(await B.comuni(req, via, ip)) || (await sync(req, via)) ||', '(await B.comuni(req, via, ip)) || (await uffici(req, via, ip)) || (await sync(req, via)) ||'),
])
# 2. la pagina
patch('public/index.html', [
('  <section class="vista" id="v-altro" aria-labelledby="t-altro"></section>\n', '  <section class="vista" id="v-altro" aria-labelledby="t-altro"></section>\n  <section class="vista" id="v-agenti" aria-labelledby="t-agenti"></section>\n'),
(f'<script src="/js/avvio.js?v={V}"></script>\n', f'<script src="/js/avvio.js?v={V}"></script>\n<script src="/js/agenti.js?v={V}" defer></script>\n'),
])
patch('public/js/base.js', [('const P = {\n', "const P = {\n  cuffie: '<path d=\"M4 13a8 8 0 0 1 16 0\"/><rect x=\"3\" y=\"13\" width=\"4\" height=\"6\" rx=\"1.500\"/><rect x=\"17\" y=\"13\" width=\"4\" height=\"6\" rx=\"1.500\"/><path d=\"M19 19v.5a2 2 0 0 1-2 2h-4\"/>',\n")])
patch('public/js/app.js', [
('import { vistaMappamondo } from "./mappamondo.js";\n', 'import { vistaMappamondo } from "./mappamondo.js";\nimport { vistaUffici, conUffici } from "./v-uffici.js";\n'),
('const VISTE = { turno: vistaTurno,', 'const VISTE = { agenti: vistaUffici, turno: () => conUffici("#v-turno", vistaTurno),'),
('const LIBERE = ["entra", "installa"], FISSE = ["entra",', 'const LIBERE = ["entra", "installa"], FISSE = ["agenti", "entra",'),
('const SOLO_CAPO = ["preventivi",', 'const SOLO_CAPO = ["agenti", "preventivi",'),
('let k = k0 || "turno"; const q', 'let k = (k0 || "turno").split("/")[0]; const q'),
('...(capo() ? [["#preventivi", "euro",', '...(capo() ? [["#agenti", "cuffie", "Uffici", "I tuoi agenti"], ["#preventivi", "euro",'),
])
patch('public/privacy.html', [
('<h3>Tempi di guida</h3>\n', '''<h3>Uffici degli agenti</h3>
<p>Chi gestisce ha degli agenti che leggono giri, temperature, mezzi, piano dei turni e preventivi per preparare messaggi e promemoria: niente parte senza il suo tocco, tranne i compiti che sceglie di lasciar fare da soli. Le cose preparate e la conversazione restano qui e la conversazione si può cancellare. Se chi gestisce accende l’intelligenza artificiale, quello che scrive agli agenti e i dati che servono per rispondere passano da Google Gemini: i nomi salvati nell’app, i telefoni e le email diventano sigle prima di partire. Buste paga, documenti e posizioni non passano mai. Il responsabile di Dama Group può aprire questi uffici: vede le cose al momento e non le salva.</p>
<h3>Tempi di guida</h3>
'''),
])
patch('public/sw.js', [('"/js/v-anag.js", ', '"/js/v-anag.js", "/js/agenti.js" + V, "/js/v-uffici.js", ')])
shutil.copy(os.path.join(qui, 'damalog-uffici.js'), os.path.join(A, 'public/js/v-uffici.js')); shutil.copy(os.path.join(qui, 'damalog-prova.js'), os.path.join(A, 'prove/uffici.test.js')); print('DamaLog: uffici collegati')
