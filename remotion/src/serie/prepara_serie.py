# Serie "La famiglia del tonno": dalle parole della voce di ogni episodio (pipeline/voce_serie.py -> ep*_parole.json)
# alle parole per le ancore delle scene (epN_parole.json) e ai gruppi dei sottotitoli (epN_gruppi.json).
# Correzioni verificate sul segnale e con Gemini: "si è sempre" = "SAI sempre"; "il paese chiama" = "è il paese CHE AMA";
# Whisper sbaglia i nomi (ICAT, IBCD, piscato, tono/toni, shutoro). "pescivendolo" si scrive così SOLO se l'audio è corretto.
# Uso: python3 prepara_serie.py <cartella_voce> [--pescivendolo-ok]
import json, sys, os

D = sys.argv[1]
PESCI_OK = '--pescivendolo-ok' in sys.argv
HERE = os.path.dirname(os.path.abspath(__file__))
MERGE_PRE = ('l', 'all', 'c', 'dell', 'd', 'nell', 'un')
FIX = {'tono': 'tonno', 'toni': 'tonni', "e'": 'è', 'shutoro': 'chutoro', 'icat': 'ICCAT', "l'icat": "l'iccat", 'ibcd': 'eBCD',
       'ebcd': 'eBCD', 'hccp': 'HACCP', 'haccp': 'HACCP', 'piscato': 'pescato', 'tokyo': 'Tokyo', 'beso': 'obeso'}
FUN = set('il lo la i gli le un una uno di da dal del della dei delle nel nei nelle alla al a e ed che è se ma per con ha hai tu ti si '
          'in sono più sua suo suoi questi così anche non l\''.split())
PROT = {('tonno', 'rosso'), ('pinna', 'gialla'), ('tonno', 'obeso'), ('sangue', 'caldo'), ('3', 'metri'), ('600', 'kg'), ('243', 'kg'),
        ('3', 'milioni'), ('40', 'anni'), ('tre', 'tonni'), ('mari', 'tropicali'), ('carne', 'chiara'), ('occhi', 'enormi'), ('poca', 'luce'),
        ('una', 'villa'), ('gennaio', '2026'), ('il', 're'), ('del', 'mare'), ('20', 'anni'), ('tre', 'parti'), ('fino', 'a'), ('pinne', 'gialle'),
        ('nostri', 'mari'), ('carta', "d'identità"), ('antiche', 'tonnare'), ('vita', 'facile'), ('regole', 'severe'), ('sicurezza', 'alimentare')}


def prepara(n):
    P = json.load(open(f'{D}/ep{n}_parole.json'))
    out = []; i = 0
    while i < len(P):
        w = P[i]['w'].strip(); s = P[i]['s']; e = P[i]['e']; lw = w.lower().strip('.,?!:;')
        nxt = P[i + 1]['w'].strip().lower() if i + 1 < len(P) else ''
        if lw == 'pesci' and nxt.startswith('vend'): t = 'pescivendolo' if PESCI_OK else 'pescivendito'; e = P[i + 1]['e']; i += 1
        elif lw.startswith('pescivend'): t = 'pescivendolo' if PESCI_OK else lw
        elif lw in MERGE_PRE and nxt.startswith("'"): t = lw + "'" + nxt[1:]; e = P[i + 1]['e']; i += 1
        elif lw == 'dama' and nxt.startswith('reserv'): t = 'Dama Reservèe'; e = P[i + 1]['e']; i += 1
        elif lw == 'la' and nxt.strip('.,') == 'kami': t = "l'akami"; e = P[i + 1]['e']; i += 1
        elif lw == 'lo' and nxt.strip('.,') == 'toro': t = "l'otoro"; e = P[i + 1]['e']; i += 1
        else: t = w
        t = t.strip('.,?!:;'); t = FIX.get(t.lower(), t)
        wl = t if t == 'Dama Reservèe' else t.lower()
        up = 'eBCD' if t == 'eBCD' else ("L'ICCAT" if wl == "l'iccat" else t.upper())
        out.append({'w': wl, 't': up, 's': round(s, 3), 'e': round(e, 3)}); i += 1
    json.dump(out, open(f'{HERE}/ep{n}_parole.json', 'w'), ensure_ascii=False, indent=0)
    # correzioni SOLO del testo a schermo (le ancore restano su ep*_parole.json)
    Dd = [dict(x) for x in out]; k = 0
    while k < len(Dd):
        a = Dd[k]['w']; b = Dd[k + 1]['w'] if k + 1 < len(Dd) else ''; c = Dd[k + 2]['w'] if k + 2 < len(Dd) else ''
        if a == 'si' and b == 'è' and c == 'sempre':
            Dd[k:k + 2] = [{'w': 'sai', 't': 'SAI', 's': Dd[k]['s'], 'e': Dd[k + 1]['e']}]
        elif a == 'perché' and b == 'il' and c == 'paese':
            Dd[k].update(t='PERCHÉ È')
        elif a == 'chiama' and k >= 1 and Dd[k - 1]['w'] == 'paese':  # SOLO "il paese che ama" (non "si chiama così")
            Dd[k:k + 1] = [{'w': 'che', 't': 'CHE', 's': Dd[k]['s'], 'e': round((Dd[k]['s'] + Dd[k]['e']) / 2, 3)},
                           {'w': 'ama', 't': 'AMA', 's': round((Dd[k]['s'] + Dd[k]['e']) / 2, 3), 'e': Dd[k]['e']}]
        elif a == 'i' and b == 'sashimi':
            Dd[k].update(w='il', t='IL')
        elif a == 'quali' and b == 'di' and c == 'questi':
            pass
        k += 1
    G = []; k = 0; n_ = len(Dd)
    while k < n_:
        a = Dd[k]; b = Dd[k + 1] if k + 1 < n_ else None; c = Dd[k + 2] if k + 2 < n_ else None
        g1 = (b['s'] - a['e']) if b else 9; g2 = (c['s'] - b['e']) if c else 9
        if b and c and a['w'] in FUN and len(a['t']) <= 3 and (b['w'], c['w']) in PROT and g1 < 0.25 and g2 < 0.25 and len(a['t'] + b['t'] + c['t']) <= 15:
            G.append([a, b, c]); k += 3; continue
        if b and g1 < 0.25 and len(a['t']) + len(b['t']) <= 14 and ((a['w'], b['w']) in PROT or a['w'] in FUN):
            if c and (b['w'], c['w']) in PROT and (a['w'], b['w']) not in PROT and g2 < 0.25:
                G.append([a]); k += 1; continue
            G.append([a, b]); k += 2; continue
        G.append([a]); k += 1
    # 29/11 ("il testo deve essere completo"): nessun gruppo deve restare a schermo meno di MINVIS s, altrimenti le parole
    # passano troppo in fretta e sembrano saltate. Un gruppo troppo breve si unisce al successivo (o al precedente) se il
    # risultato resta corto: al massimo 3 parole e 13 lettere (es. "CHE È IL"); il carattere resta ≥ 78 px.
    MINVIS = 0.3
    def vis(i):
        nx = G[i + 1][0]['s'] if i + 1 < len(G) else 1e9
        return min(nx, G[i][-1]['e'] + 0.4) - (G[i][0]['s'] - 0.03)
    for LET in (13, 16):  # prima unioni corte; solo per i casi rimasti fino a 16 lettere (carattere ≈ 68 px)
        ok = lambda g: (len(g) <= 3 and sum(len(x['t']) for x in g) <= LET) or (len(g) == 4 and sum(len(x['t']) for x in g) <= 11)
        changed = True
        while changed:
            changed = False
            for i in range(len(G)):
                if vis(i) >= MINVIS: continue
                if i + 1 < len(G) and ok(G[i] + G[i + 1]) and G[i + 1][0]['s'] - G[i][-1]['e'] < 0.25:
                    G[i:i + 2] = [G[i] + G[i + 1]]; changed = True; break
                if i > 0 and ok(G[i - 1] + G[i]) and G[i][0]['s'] - G[i - 1][-1]['e'] < 0.25:
                    G[i - 1:i + 1] = [G[i - 1] + G[i]]; changed = True; break
                # prende in prestito la prima parola del gruppo dopo (es. "HA DUE" + "OCCHI" | "ENORMI")
                if i + 1 < len(G) and len(G[i + 1]) >= 2 and ok(G[i] + G[i + 1][:1]) and G[i + 1][0]['s'] - G[i][-1]['e'] < 0.25:
                    old = [list(G[i]), list(G[i + 1])]; G[i] = G[i] + G[i + 1][:1]; G[i + 1] = G[i + 1][1:]
                    if vis(i) >= MINVIS - 0.05 and vis(i + 1) >= MINVIS: changed = True; break
                    G[i], G[i + 1] = old
    corti = [(round(G[i][0]['s'], 2), ' '.join(x['t'] for x in G[i]), round(vis(i), 2)) for i in range(len(G)) if vis(i) < MINVIS]
    if corti: print(f'ep{n}: gruppi ancora brevi', corti)
    json.dump([[{'t': x['t'], 's': x['s'], 'e': x['e']} for x in g] for g in G], open(f'{HERE}/ep{n}_gruppi.json', 'w'), ensure_ascii=False, indent=0)
    print(f'ep{n}: {len(out)} parole, {len(G)} gruppi | ' + ' '.join(x['t'] for x in Dd)[:400])


for n in (1, 2, 3):
    prepara(n)
