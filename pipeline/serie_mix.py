# Mix dei 3 episodi della serie: legge i tempi dei tagli direttamente da remotion/src/serie/Ep{n}.tsx (stesse ancore
# sulle parole), mette i whoosh morbidi sui tagli, i colpi bassi sulle cifre, la musica quasi muta sotto le parole delicate
# e fa cadere il colpo finale del brano ("Uplift Me", Mixkit 35, versione estesa) sul logo di ogni episodio.
# Uso: python3 serie_mix.py <cartella_voce (ep1.wav...)> <musica_estesa.flac> <cartella_uscita>
import json, os, re, subprocess, sys

VOCE, MUS, OUT = sys.argv[1:4]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SERIE = os.path.join(ROOT, 'remotion/src/serie')
HIT = 223.771  # colpo finale nella musica estesa (logo del Tonno completo 208,891 s + offset 14,88 s)
COLPI = {1: [('kg', 1), ('40', 1), ('2006', 1)], 2: [('piccolo', 1), ('enormi', 1)], 3: [('243', 1), ('milioni', 1), ('record', 1), ('haccp', 1)]}
DELICATE = {1: ['sangue', 'caldo', 'superpotere', 'tonnare'], 2: ['obeso', 'buio', 'pescivendito', 'pescivendolo', 'pinna'], 3: ['obeso', 'sushi', 'chutoro', "l'otoro", "l'akami"]}


def carica(n):
    P = json.load(open(f'{SERIE}/ep{n}_parole.json'))
    def w(word, k=1):
        m = [x for x in P if x['w'] == word]
        return m[k - 1]['s']
    def wa(word, t):
        return next(x['s'] for x in P if x['w'] == word and x['s'] >= t)
    def T(word, k=1):
        return w(word, k) - 0.08
    last = P[-1]['e']
    env = {'w': w, 'wa': wa, 'T': T, 'E1_NEXT': last + 0.35, 'E2_NEXT': last + 0.35}
    src = open(f'{SERIE}/Ep{n}.tsx').read()
    cuts = []
    for m in re.finditer(r"\{a: ([^,]+?(?:\([^)]*\)[^,]*?)*?), (?:flash|render)", src):
        try: cuts.append(round(float(eval(m.group(1), {}, env)), 3))
        except Exception as e: print('ancora non valutata:', m.group(1), e)
    if n in (1, 2): logo = last + 0.35; total = logo + 2.5
    else: logo = w('Dama Reservèe') - 0.12; total = logo + 2.6
    colpi = [w(a, k) for a, k in COLPI[n]]
    muto = [(x['s'] - 0.06, x['e'] + 0.08) for x in P if x['w'] in DELICATE[n]]
    # niente whoosh a meno di 0,4 s da una parola delicata
    wh = [c for c in sorted(set(cuts)) if c > 0.3 and not any(a - 0.4 < c < b + 0.1 for a, b in muto)]
    boost = [[P[-1]['e'] + 0.15, total, 9.0]]
    return dict(tagli=sorted(set(cuts)), whoosh=wh, colpi=colpi, logo=logo, muto=muto, boost=boost), total


for n in (1, 2, 3):
    cj, total = carica(n)
    os.makedirs(OUT, exist_ok=True)
    jp = f'{OUT}/ep{n}_tagli.json'; json.dump(cj, open(jp, 'w'), indent=1)
    off = HIT - cj['logo']
    print(f'ep{n}: {len(cj["tagli"])} tagli, logo {cj["logo"]:.2f}s, totale {total:.2f}s, musica da {off:.2f}s')
    subprocess.run(['python3', f'{ROOT}/pipeline/mix_virale.py', f'{VOCE}/ep{n}.wav', MUS, f'{off:.3f}', f'{total:.3f}', jp, f'{OUT}/ep{n}_mix.wav'], check=True)
