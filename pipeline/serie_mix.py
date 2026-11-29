# Mix dei 3 episodi della serie: legge i tempi dei tagli direttamente da remotion/src/serie/Ep{n}.tsx (stesse ancore
# sulle parole), mette i whoosh morbidi sui tagli, i colpi bassi sulle cifre, la musica quasi muta sotto le parole delicate
# e fa cadere il colpo finale del brano ("Uplift Me", Mixkit 35, versione estesa) sul logo di ogni episodio.
# Uso: python3 serie_mix.py <cartella_voce (ep1.wav...)> <musica_estesa.flac> <cartella_uscita> [intero]
import json, os, re, subprocess, sys

VOCE, MUS, OUT = sys.argv[1:4]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SERIE = os.path.join(ROOT, 'remotion/src/serie')
HIT = 223.771  # colpo finale nella musica estesa (logo del Tonno completo 208,891 s + offset 14,88 s)
COLPI = {1: [('assolutamente', 1), ('kg', 1), ('40', 1), ('2006', 1)], 2: [('piccolo', 1), ('enormi', 1)], 3: [('243', 1), ('milioni', 1), ('record', 1), ('haccp', 1)]}
DELICATE = {1: ['sangue', 'caldo', 'superpotere', 'tonnare'], 2: ['obeso', 'buio', 'fredda', 'pescivendito', 'pescivendolo', 'pinna'], 3: ['obeso', 'sushi', 'tartare', 'chutoro', "l'otoro", "l'akami"]}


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
    cuts, flash = [], []
    for m in re.finditer(r"\{a: ([^,]+?(?:\([^)]*\)[^,]*?)*?), (flash|render)", src):
        try:
            c = round(float(eval(m.group(1), {}, env)), 3); cuts.append(c)
            if m.group(2) == 'flash': flash.append(c)
        except Exception as e: print('ancora non valutata:', m.group(1), e)
    if n in (1, 2): logo = last + 0.35; total = logo + 2.5
    else: logo = w('Dama Reservèe') - 0.12; total = logo + 2.6
    colpi = [w(a, k) for a, k in COLPI[n]]
    # 29/11: l'utente "la musica non si sente sempre" -> musica più alta e niente buchi: sotto le parole delicate solo
    # un leggero calo (DIP), a zero solo sotto la parola ricostruita, con rampe lunghe (non si sente il buco)
    DIP = float(os.environ.get('DIP', '0.3'))
    DIPW = {'obeso': 0.12}  # "obeso": con la musica Whisper sente "peso" (la giunzione tra le vocali è debole)
    muto = [(x['s'] - 0.06, x['e'] + 0.08, DIPW.get(x['w'], DIP), 0.15, x['w'] in DIPW) for x in P if x['w'] in DELICATE[n]]
    # parola ricostruita: la sua "d" è debole e la musica la copriva
    muto += [(x['s'] - 0.12, x['e'] + 0.15, float(os.environ.get('PESCI', '0.0')), 0.25, True) for x in P if x['w'] == 'pescivendolo']
    # niente whoosh a meno di 0,4 s da una parola delicata
    wh = [c for c in sorted(set(flash)) if c > 0.3 and not any(m[0] - 0.4 < c < m[1] + 0.3 for m in muto)]
    boost = [[P[-1]['e'] + 0.15, total, 9.0]]
    return dict(tagli=sorted(set(cuts)), whoosh=wh, colpi=colpi, logo=logo, muto=muto, boost=boost), total


if len(sys.argv) > 4 and sys.argv[4] == 'intero':
    OFF = json.load(open(f'{SERIE}/intero.json')); O = {1: 0.0, 2: OFF['O2'], 3: OFF['O3']}
    J = {}
    for n in (1, 2, 3): J[n], _ = carica(n)
    sh = lambda L, o: [round(x + o, 3) for x in L]
    t3 = sorted(J[3]['tagli'])
    cj = dict(tagli=sorted(set(J[1]['tagli'] + sh(J[2]['tagli'], O[2]) + sh([0.0] + t3[2:], O[3]))),
              whoosh=sorted(set(J[1]['whoosh'] + sh(J[2]['whoosh'], O[2]) + sh([c for c in J[3]['whoosh'] if c > t3[1] + 0.01], O[3]))),
              colpi=J[1]['colpi'] + sh(J[2]['colpi'], O[2]) + sh(J[3]['colpi'], O[3]),
              muto=[[m[0] + O[n], m[1] + O[n], *m[2:]] for n in (1, 2, 3) for m in J[n]['muto']], logo=J[3]['logo'] + O[3])
    total = cj['logo'] + 2.6
    last = json.load(open(f'{SERIE}/ep3_parole.json'))[-1]['e'] + O[3]
    cj['boost'] = [[last + 0.15, total, float(os.environ.get('CODA', '6.0'))]]
    cj['mus_lufs'] = float(os.environ.get('MUS_LUFS', '-23.5')); cj['duck_db'] = float(os.environ.get('DUCK_DB', '10'))
    cj['split'] = True; cj['lo_db'] = float(os.environ.get('LO_DB', '3')); cj['xover'] = 300
    jp = f'{OUT}/intero_tagli.json'; json.dump(cj, open(jp, 'w'), indent=1)
    off = HIT - cj['logo']
    print(f'intero: {len(cj["tagli"])} tagli, {len(cj["whoosh"])} whoosh, logo {cj["logo"]:.2f}s, totale {total:.2f}s, musica da {off:.2f}s')
    subprocess.run(['python3', f'{ROOT}/pipeline/mix_virale.py', f'{VOCE}/intero.wav', MUS, f'{off:.3f}', f'{total:.3f}', jp, f'{OUT}/intero_mix.wav'], check=True)
    sys.exit()

for n in (1, 2, 3):
    cj, total = carica(n)
    os.makedirs(OUT, exist_ok=True)
    jp = f'{OUT}/ep{n}_tagli.json'; json.dump(cj, open(jp, 'w'), indent=1)
    off = HIT - cj['logo']
    print(f'ep{n}: {len(cj["tagli"])} tagli, logo {cj["logo"]:.2f}s, totale {total:.2f}s, musica da {off:.2f}s')
    subprocess.run(['python3', f'{ROOT}/pipeline/mix_virale.py', f'{VOCE}/ep{n}.wav', MUS, f'{off:.3f}', f'{total:.3f}', jp, f'{OUT}/ep{n}_mix.wav'], check=True)
