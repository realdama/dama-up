# legge i testi scritti a mano e li controlla: restituisce schede, prodotti, feste, qualita, difetti
import json, re, os
Q = os.path.dirname(os.path.abspath(__file__))
with open(Q + '/dati/specie.json', encoding='utf8') as fp:
    SPECIE = json.load(fp)
K = {s['k'] for s in SPECIE}
ERR = []
def ap(t):  # apostrofi e virgolette da tipografia
    return re.sub(r"\s+", " ", t.strip()).replace("'", "’")
def righe(f):
    with open(Q + '/schede/' + f, encoding='utf8') as fp:
        for n, r in enumerate(fp, 1):
            r = r.rstrip('\n')
            if r.strip() and not r.startswith('#'): yield n, r
FORME = 'fuso lungo alto testone piatto squalo razza gambero aragosta granchio tentacoli bivalve chiocciola altro'.split()
SEGNI = 'punti righe fasce onde oro macchia macchia-coda barbigli spine pinnule becco occhio denti pinna scudi ali chele antenne pinne-lunghe pinne-corte puntini due-file una-fila barba grata liscio lungo coste scaglie ventaglio'.split()
FONTI = {'C': 'Coldiretti Pesca', 'B': 'BMTI', 'M': 'Milano, Sogemi', 'N': 'Napoli, CAAN', 'R': 'Roma, CAR', 'G': 'asta di Giulianova', 'V': 'Vibo Valentia', 'F': 'asta di Fiumicino', 'S': 'San Benedetto del Tronto', 'K': 'Comacchio', 'D': 'banco, Napoli Porta Nolana'}
def schede():
    out = {}
    for f in ('1.txt', '2.txt', '3.txt'):
        k = None
        for n, r in righe(f):
            if r.startswith('@'):
                k = r[1:].strip(); assert k in K, (f, n, k); assert k not in out, ('doppia', k); out[k] = {}; continue
            m = re.match(r'([a-z]):\s*(.*)$', r)
            if not m: ERR.append((f, n, 'riga strana', r[:80])); continue
            c, v = m.groups(); s = out[k]
            if c in s: ERR.append((f, n, 'campo doppio', k, c))
            if c == 'r': s['r'] = [ap(x) for x in v.split(' / ')]
            elif c == 'x':
                l = []
                for x in v.split(' / '):
                    a, _, b = x.partition('=')
                    if a.strip() not in K: ERR.append((f, n, 'simile che non esiste', k, a)); continue
                    l.append([a.strip(), ap(b)])
                s['x'] = l
            elif c in 'qtzcun': s[c] = ap(v)
            elif c == 's':
                mm = []
                for x in v.split(','):
                    x = x.strip()
                    if x == '0': mm = list(range(1, 13)); break
                    a, _, b = x.partition('-'); a = int(a); b = int(b or a)
                    if not (1 <= a <= 12 and 1 <= b <= 12):
                        raise ValueError(f'{f} riga {n} · intervallo mensile non valido per {k} ({x})')
                    i = a
                    while True:
                        mm.append(i)
                        if i == b: break
                        i = i % 12 + 1
                assert all(1 <= i <= 12 for i in mm), (k, v); s['s'] = sorted(set(mm))
            elif c == 'p':
                l = []
                for x in v.split(' / '):
                    p = x.split('|')
                    if len(p) != 5: ERR.append((f, n, 'prezzo', k, x)); continue
                    a, mn, mx, fo, q = [y.strip() for y in p]
                    if not re.match(r'^[A-Z]+$', fo) or any(y not in FONTI for y in fo): ERR.append((f, n, 'fonte', k, fo))
                    if not re.fullmatch(r'20\d{2}-(?:0[1-9]|1[0-2])', q): ERR.append((f, n, 'mese', k, q))
                    mn, mx = float(mn), float(mx); assert mn <= mx, (k, x); l.append([ap(a), mn, mx, fo, q])
                s['p'] = l
            elif c == 'e': s['e'] = int(v)
            elif c == 'f':
                a, b, d = (v.split(',') + ['', ''])[:3]
                a = a.strip(); b = [y for y in b.strip().split('+') if y]; d = [y for y in d.strip().split('+') if y]
                if a not in FORME: ERR.append((f, n, 'forma', k, a))
                for y in d:
                    if y not in SEGNI: ERR.append((f, n, 'segno', k, y))
                s['f'] = [a, b, d]
            else: ERR.append((f, n, 'campo sconosciuto', c))
    for k in K:
        if k not in out: ERR.append(('manca', k)); continue
        for c in 'rqtszcuf':
            if c not in out[k]: ERR.append(('manca campo', k, c))
        if 'p' not in out[k] and 'e' not in out[k]: ERR.append(('senza prezzo', k))
    return out
def prodotti():
    out = []; p = None
    for n, r in righe('prodotti.txt'):
        if r.startswith('@'):
            k, nome, sp = r[1:].split('|'); p = {'k': k.strip(), 'nome': ap(nome), 'sp': [x.strip() for x in sp.split(',') if x.strip()]}
            for x in p['sp']:
                if x not in K: ERR.append(('prodotti', n, k, x))
            out.append(p); continue
        c, v = re.match(r'(\w+):\s*(.*)$', r).groups()
        if c == 'tg': p['tg'] = [[ap(y) for y in x.split('=', 1)] for x in v.split(' / ')]; [ERR.append(('taglia', n, x)) for x in p['tg'] if len(x) != 2]
        elif c == 'pr': p['pr'] = [[ap(y) for y in x.split('|')] for x in v.split(' / ')]; [ERR.append(('prov', n, x)) for x in p['pr'] if len(x) != 3]
        elif c in ('c', 'oc', 'ft', 'pz'): p[c] = ap(v)
        else: ERR.append(('prodotti campo', n, c))
    return out
def feste(prod):
    out = []; P = {p['k'] for p in prod}; c = None
    for n, r in righe('feste.txt'):
        if r.startswith('@'):
            k, nome, zona = r[1:].split('|'); c = {'k': k.strip(), 'nome': ap(nome), 'zona': ap(zona), 'piatti': []}; out.append(c); continue
        if r.startswith('t:'): c['t'] = ap(r[2:]); continue
        a = r.split('|')
        if len(a) != 4: ERR.append(('feste', n, r[:70])); continue
        sp = [x.strip() for x in a[1].split(',') if x.strip()]; pr = a[2].strip()
        for x in sp:
            if x not in K: ERR.append(('feste specie', n, x))
        if pr and pr not in P: ERR.append(('feste prodotto', n, pr))
        c['piatti'].append([ap(a[0]), sp, pr, ap(a[3])])
    return out
def qualita():
    out = []; c = None
    for n, r in righe('qualita.txt'):
        if r.startswith('@'):
            k, nome, es = r[1:].split('|'); c = {'k': k.strip(), 'nome': ap(nome), 'es': ap(es), 'd': []}; out.append(c); continue
        a = r.split('|')
        if len(a) != 6: ERR.append(('qualita', n, len(a), r[:80])); continue
        c['d'].append([a[0].strip()] + [ap(x) for x in a[1:]])
    return out
def difetti(qual):
    out = []; T = {q['k'] for q in qual}; visti = set()
    for n, r in righe('difetti.txt'):
        a = r.split('|')
        if len(a) != 6: ERR.append(('difetti', n, r[:80])); continue
        t = a[0].strip().split(',')
        for x in t:
            if x not in T and x != 'tutti': ERR.append(('difetti tipo', n, x))
        if (a[0], a[1]) in visti: ERR.append(('difetto doppio', n, a[1]))
        visti.add((a[0], a[1])); out.append([a[0].strip(), a[1].strip(), ap(a[2]), ap(a[3]), ap(a[4]), int(a[5])])
    return out
if __name__ == '__main__':
    s = schede(); p = prodotti(); f = feste(p); q = qualita(); d = difetti(q)
    print(len(s), 'schede', len(p), 'prodotti', len(f), 'cucine', sum(len(x['piatti']) for x in f), 'piatti', len(q), 'tipi', len(d), 'difetti')
    print(len(ERR), 'errori'); [print(' ', e) for e in ERR[:60]]
    if ERR: raise SystemExit(1)
    j = lambda x: len(json.dumps(x, ensure_ascii=False, separators=(',', ':')).encode())
    print('byte', j(s), j(p), j(f), j(q), j(d))
    from collections import Counter
    print(Counter(x['f'][0] for x in s.values())); print(Counter(y for x in s.values() for y in x['f'][1])); print(Counter(y for x in s.values() for y in x['f'][2]))
    print('piu lunghi:', sorted(((len(v.get(c, '')), k, c) for k, v in s.items() for c in 'qtzcun'), reverse=True)[:12])
