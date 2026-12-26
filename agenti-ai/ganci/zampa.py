# collega gli uffici degli agenti a Dama Zampa: python3 -I zampa.py CARTELLA_APP  (si può rilanciare: salta quello che c'è già)
import sys, os, shutil
A = sys.argv[1]; qui = os.path.dirname(os.path.abspath(__file__))
def patch(f, coppie):
    p = os.path.join(A, f); s = open(p).read()
    for vecchio, nuovo in coppie:
        if nuovo in s: continue
        assert s.count(vecchio) == 1, (f, s.count(vecchio), vecchio[:110]); s = s.replace(vecchio, nuovo)
    open(p, 'w').write(s)
patch('server.ts', [
('import { gruppo } from "./gruppo.mjs";\n', 'import { gruppo } from "./gruppo.mjs";\nimport { agenti } from "./agenti.mjs"; import { squadra as squadraAgenti } from "./agenti-squadra.mjs"; // «squadra» da solo qui è già un’altra funzione\n'),
('const server = Bun.serve({\n', '''// Agenti: quattro persone nei loro uffici. agenti.mjs è lo stesso in tutte le app Dama, agenti-squadra.mjs è di questa
const cambiaAg = (c: any, chi: string) => { const r = applyChanges([c], "agente:" + chi, true); if (r.bad.length) throw Object.assign(new Error("Non riesco a salvarlo"), { stato: 409 }); };
const AGENTI: any = agenti({ db, app: "zampa", nome: "Dama Zampa", colore: ["#a8ff00", "#0c0d0b"], gruppo: Bun.env.GRUPPO_KEY || "", chiave: () => Bun.env.GEMINI_API_KEY || "", squadra: squadraAgenti({ tutte: allOf, scrivi: (c: string, id: string, p: any, chi: string) => cambiaAg({ k: id, c, id, p, full: true }, chi), togli: (c: string, id: string, chi: string) => cambiaAg({ k: id, c, id, del: true }, chi) }) });
const server = Bun.serve({
'''),
('      if (p.startsWith("/api/")) return await api(req, url, srv);\n', '''      if (p === "/api/agenti" || p.startsWith("/api/agenti/")) { const s = p === "/api/agenti/gruppo" ? null : session(req, url), r = await AGENTI.rispondi({ metodo: req.method, via: p, ip: clientIp(req, srv), cerca: url.searchParams, corpo: () => req.json(), chi: s && { uid: s.user, nome: s.nome, capo: s.ruolo === "admin" }, testa: (n: string) => req.headers.get(n) || "" }); return json(r.corpo.errore ? { ...r.corpo, error: r.corpo.errore } : r.corpo, r.stato); }
      if (/^\\/agenti\\/[a-z-]{3,24}\\.webp$/.test(p) && existsSync(join(PUB, p))) return file(join(PUB, p), "public, max-age=2592000");
      if (p.startsWith("/api/")) return await api(req, url, srv);
'''),
])
patch('index.html', [
('<script src="/gruppo.js?v=__VERSION__"></script>\n', '<script src="/gruppo.js?v=__VERSION__"></script>\n<script src="/public/agenti.js?v=__VERSION__"></script>\n<script src="/public/uffici.js?v=__VERSION__"></script>\n'),
('function render(){applyTheme();navHtml();const v=view();UI.dirty=false;', "function render(){applyTheme();Uffici.menu();navHtml();const v=view();UI.dirty=false;if(v==='agenti'&&$('#main dama-agenti')){updBadge();setCloud(CL.state);return} // gli uffici si aggiornano da soli\n"),
('\nboot();\n}\n</script>', "\nUffici.prepara({VIEWS,V,I,head,rpc,toast,capo:()=>(prof(me())||AUTH.user||{}).ruolo==='admin'});\nboot();\n}\n</script>"),
('const view=()=>{const h=location.hash.slice(1);', "const view=()=>{const h=location.hash.slice(1).split('/')[0];"),
('AUTH.user&&AUTH.user.id===id?AUTH.user:null);', "AUTH.user&&AUTH.user.id===id?AUTH.user:String(id).startsWith('agente:')?{id,nome:id.slice(7),colore:'#38c6f4'}:null);"),
])
patch('sw.js', [
('const CORE = ["/",', 'const CORE = ["/","/public/agenti.js?v="+V,"/public/uffici.js?v="+V,'),
('if (p.startsWith("/media/")) {', 'if (p.startsWith("/media/") || p.startsWith("/agenti/")) {'),
])
patch('gruppo-testi.mjs', [
('    ["Dati tecnici", "tipo di telefono', '''    ["Gli uffici degli agenti", "le cose che gli agenti preparano leggendo i dati dell’app, le risposte del responsabile e la conversazione con loro, che si può cancellare"],
    ["Dati tecnici", "tipo di telefono'''),
('Dama Group vede solo numeri sul funzionamento e le segnalazioni che le mandi."', 'Dama Group vede numeri sul funzionamento e le segnalazioni che le mandi. Il suo responsabile può anche aprire gli uffici degli agenti e leggere le cose preparate, con nomi e importi: le vede al momento, Dama Group non le salva."'),
('il numero scelto e il testo che vedi prima di mandarlo"]],', '''il numero scelto e il testo che vedi prima di mandarlo"], ["Google Gemini", "solo se il responsabile accende l’intelligenza artificiale in «Uffici»: quello che scrive agli agenti e i dati che servono per rispondere. I nomi salvati nell’app, i telefoni e le email diventano sigle prima di partire"]],'''),
])
p = os.path.join(A, 'STATO.md'); t = open(p).read()
if '## Uffici: gli agenti' not in t: open(p, 'w').write(t.rstrip('\n') + '''

## Uffici: gli agenti
- Quattro agenti con un volto e un ufficio, più quelli che il responsabile assume: Giada (segreteria), Marco (clienti), Sara (conti e scorte), Nico (addestramento).
- Ognuno ha dei compiti. Per ogni compito il responsabile sceglie: lo fa da solo, lo prepara e chiede, oppure spento; e l'ora. Cambia anche nome, volto, ufficio, carattere e orario di lavoro.
- Quello che preparano aspetta in «Per te». I messaggi WhatsApp li manda sempre la persona, con un tocco.
- Senza chiave fanno i compiti e rispondono alle domande pronte. Con una chiave Gemini, scritta dal responsabile in fondo a «Uffici», capiscono anche le frasi libere: a Google arrivano sigle al posto di nomi, telefoni ed email.
- `agenti.mjs` (motore), `agenti-squadra.mjs` (chi sono e che cosa fanno qui), `public/agenti.js` e `public/uffici.js` (pagina), `public/agenti/` (volti e uffici). Motore, pagina e immagini sono uguali in tutte le app: si cambiano in `agenti-ai/` sul ramo `claude/fervent-meitner-wyuynl` e si copiano con `node agenti-ai/porta.mjs`.
- Dama Group apre questi uffici con la chiave comune su `/api/agenti/gruppo`.
- Si vedono solo con il ruolo amministratore. Il colore del palazzo in Dama Group è l'opzione `colore` di `AGENTI` in `server.ts`.
''')
p = os.path.join(A, 'server.ts'); t = open(p).read(); open(p, 'w').write(t.replace('const RELEASE = "1.0 definitiva";', 'const RELEASE = "1.1 definitiva";'))
shutil.copy(os.path.join(qui, 'zampa-uffici.js'), os.path.join(A, 'public/uffici.js')); print('Dama Zampa: uffici collegati')
