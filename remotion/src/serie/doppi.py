# Sottotitoli DOPPI (29/11, l'utente: "molto spesso ci sono sottotitoli doppi"): un gruppo di sottotitoli si nasconde quando
# tutte le sue parole "di contenuto" sono già scritte a schermo nella stessa inquadratura (etichetta, numero grande, scritta
# piccola, righe dell'identikit, timbri, segnaposti della mappa...). Scrive intero_doppi.json (intervalli da nascondere).
# Uso: python3 doppi.py   (nella cartella remotion/src/serie)
import json, re
O = json.load(open('intero.json')); OFF = {1: 0.0, 2: O['O2'], 3: O['O3']}
STOP = set('il lo la i gli le l un una uno un\' di da dal dalla dalle del della dei delle nel nella nei nelle al alla alle ai a e ed è che se '
           'ma per con ha hai sua suo sue suoi tu ti si ci c\'è in è non sono più così anche proprio quando come dove questo'.split())
SPECIE = {'rosso': 'TONNO ROSSO', 'gialla': 'PINNA GIALLA', 'obeso': 'TONNO OBESO'}
norm = lambda t: re.sub(r"[^A-ZÀ-Ü0-9']", ' ', t.upper().replace('’', "'"))
def parole_di(t): return [x.strip("'") for x in norm(t).split() if x.strip("'")]

def carica(n):
    P = json.load(open(f'ep{n}_parole.json'))
    def w(word, k=1): return [x for x in P if x['w'] == word][k - 1]['s']
    def wa(word, t): return next(x['s'] for x in P if x['w'] == word and x['s'] >= t)
    def T(word, k=1): return w(word, k) - 0.08
    src = open(f'Ep{n}.tsx').read(); body = src[src.index('const SHOTS'):src.index('\n];', src.index('const SHOTS'))]
    starts = [m for m in re.finditer(r"\{a: ([^,]+?(?:\([^)]*\)[^,]*?)*?), (?:flash|render)", body)]
    shots = []
    for i, m in enumerate(starts):
        blk = body[m.start():starts[i + 1].start() if i + 1 < len(starts) else len(body)]
        a = float(eval(m.group(1), {}, {'w': w, 'wa': wa, 'T': T}))
        # SOLO le scritte che stanno nella parte centrale/bassa, vicino ai sottotitoli (le etichette in alto restano:
        # nel video di successo "Rosso o viola?" etichetta + sottotitolo c'erano sempre). Ogni scritta ha il SUO istante di
        # comparsa (at(w('parola')) nel codice): un sottotitolo si nasconde solo se la scritta è GIÀ a schermo.
        ENV = {'w': w, 'wa': wa, 'T': T}
        def quando(txt_prima):
            m3 = re.findall(r"at\(((?:w|wa|T)\([^)]*\))\)", txt_prima)
            return float(eval(m3[-1], {}, ENV)) if m3 else a
        testi = []
        for m2 in re.finditer(r"(\{f >= at\([^&]*&& )?<(Big3D|Small)\b([^>]*)>(.*?)</\2>", blk, re.S):
            inner = m2.group(4)
            nums = ' '.join(re.findall(r"to=\{(\d+)\}", inner))                       # contatori <Count to={600}>
            testo = re.sub(r"<[^>]*>", " ", inner)
            while re.search(r"\{[^{}]*\}", testo): testo = re.sub(r"\{[^{}]*\}", " ", testo)
            testi.append((nums + ' ' + testo, quando((m2.group(1) or '') + m2.group(3))))
        for t_, e_ in re.findall(r"\[\s*'([^']+)', ((?:w|wa)\([^)]*\))", blk):          # righe identikit, timbri
            testi.append((t_, float(eval(e_, {}, ENV))))
        for m2 in re.finditer(r"<(TimbroSolo|Stamp)\b([^>]*)text=\"([^\"]+)\"", blk): testi.append((m2.group(3), quando(m2.group(2))))
        for mm in re.findall(r"main=\"([^\"]+)\"", blk): testi.append((mm, a))
        for mm in re.findall(r"<Scale3D[^>]*meters=\{(\d+)\}", blk): testi.append((f'OLTRE {mm} METRI', a))
        for k, v in SPECIE.items():
            if '<Identikit' in blk and f's="{k}"' in blk: testi.append((v, a))
        if '<Gancio3' in blk: testi += [(x, a) for x in ['IL TONNO È TUTTO UGUALE', 'ASSOLUTAMENTE NO'] + list(SPECIE.values())]
        if '<Team3' in blk: testi += [(x, a) for x in ['E TU QUALE HAI ASSAGGIATO', 'SCRIVILO NEI COMMENTI'] + ['TEAM ' + v for v in SPECIE.values()]]
        shots.append((a, testi))
    return shots

S = []
s1 = carica(1); S += [(a, t) for a, t in s1]
s2 = carica(2); S += [(0.0 + OFF[2], [])] + [(a + OFF[2], [(x, q + OFF[2]) for x, q in t]) for a, t in s2[1:]]
s3 = carica(3); S += [(0.0 + OFF[3], [(x, OFF[3]) for x, q in s3[1][1]])] + [(a + OFF[3], [(x, q + OFF[3]) for x, q in t]) for a, t in s3[2:]]
S.sort()
G = []
for n in (1, 2, 3):
    G += [[dict(x, s=x['s'] + OFF[n], e=x['e'] + OFF[n]) for x in g] for g in json.load(open(f'ep{n}_gruppi.json'))]
hide, righe = [], []
for i, g in enumerate(G):
    t0 = g[0]['s']
    sh = [x for x in S if x[0] <= t0 + 0.05]
    if not sh: continue
    cont = [w for x in g for w in parole_di(x['t']) if w.lower() not in STOP]
    if not cont: continue
    nx = G[i + 1][0]['s'] if i + 1 < len(G) else 1e9
    fine = min(nx, g[-1]['e'] + 0.4) - 0.01
    # istante in cui TUTTE le parole del gruppo sono già scritte a schermo (scritte ordinate per comparsa)
    viste, quando_ok = set(), None
    for t, q in sorted(sh[-1][1], key=lambda z: z[1]):
        viste |= set(parole_di(t))
        if all(w in viste for w in cont): quando_ok = q; break
    if quando_ok is None or quando_ok > fine - 0.1: continue
    da = max(t0, quando_ok) - 0.05
    hide.append([round(da, 3), round(fine, 3)])
    righe.append(f"{t0:7.2f}  {' '.join(x['t'] for x in g):28s} nascosto da {da:7.2f} <- {' | '.join(t for t, q in sh[-1][1])[:70]}")
json.dump(hide, open('intero_doppi.json', 'w'))
print('\n'.join(righe)); print(f'{len(hide)} gruppi doppi su {len(G)}, {sum(b - a for a, b in hide):.1f} s nascosti')
