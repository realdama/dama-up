# Voce per la serie "La famiglia del tonno" (28/11/2026). Dai vocali puliti con DeepFilterNet (d01_24.wav ...) e dalle
# trascrizioni Whisper large-v3 (tr01.json ...), nella cartella di lavoro:
#  1. pause: si accorciano SOLO i silenzi veri trovati sul segnale (sotto soglia per tutta la durata), mai dentro le parole;
#     durata finale secondo la punteggiatura della parola prima: fine frase 0,28 s, virgola 0,17 s, altrimenti 0,09 s;
#  2. respiri e rumori fuori dalle parole -14 dB;
#  3. velocità: ogni frase (tra due pause tenute) va verso la mediana di tutta la serie, fattore^0,7, limiti 0,92-1,10
#     (Rubber Band motore R3 "fine": atempo di ffmpeg abbassava la DNSMOS di 0,13);
#  4. volume pareggiato per frase (±6 dB, rampe 80 ms) + passata lenta su 1,2 s (±3 dB) solo sul parlato.
# Uscita: ep1.wav / ep2.wav / ep3.wav + ep*_parole.json (tempi parola rimappati) + report a schermo.
# Uso: python3 voce_serie.py <cartella_lavoro>
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf

D = sys.argv[1]
SR = 48000
EPISODI = {1: [1, 2, 3, 4], 2: [5, 6], 3: [7, 8, 9, 10, 11, 12]}
# frase tolta perché non verificabile ("supera gli 80 km orari, come un'autostrada"): dal vocale 1, dalla parola "È" dopo "anni."
TOGLI = {1: ('È', 'anche')}
STACCO_VOCALI = 0.18
STRETCH = os.environ.get('STRETCH', 'atempo')  # atempo | r3 | r2 | none (DNSMOS: atempo il migliore)
EXP, LO, HI, SOGLIA = [float(v) for v in os.environ.get('VEL', '0.6,0.94,1.08,0.04').split(',')]
P_FINE, P_VIRG, P_PAROLA = 0.28, 0.17, 0.09
N = {'600': 'seicento', '40': 'quaranta', '2026': 'duemilaventisei', '243': 'duecentoquarantatre', '3': 'tre', '20': 'venti',
     '2006': 'duemilasei', 'kg': 'chili', 'ibcd': 'ebiciddi', 'ebcd': 'ebiciddi', 'icat': 'iccat', 'iccat': 'iccat', 'haccp': 'accapiccippi'}


def syl(w):
    w = re.sub(r"[^\wàèéìòù']", '', w.lower()); w = N.get(w, w)
    return max(1, len(re.findall(r'[aeiouàèéìòù]+', w)))


def env_db(y, hop):
    e = np.sqrt(np.convolve(y ** 2, np.ones(hop) / hop, 'same')[::hop])
    return 20 * np.log10(e + 1e-9)


def nuclei(y):
    """Istanti dei nuclei sillabici: picchi dell'energia 300-3000 Hz, distanza >= 0,09 s, valle >= 2 dB tra due picchi."""
    from scipy.signal import butter, sosfiltfilt, find_peaks
    sos = butter(4, [300, 3000], 'bandpass', fs=SR, output='sos')
    b = sosfiltfilt(sos, y); hop = int(0.005 * SR)
    e = 10 * np.log10(np.convolve(b ** 2, np.hanning(int(0.03 * SR)) / int(0.03 * SR), 'same')[::hop] + 1e-12)
    thr = np.percentile(e, 95) - 18
    pk, _ = find_peaks(e, height=thr, distance=18, prominence=2.0)
    return pk * hop / SR


def velocita(y, a, b):
    """Sillabe al secondo nel tratto [a,b] (s), contando solo il tempo di parlato (silenzi interni esclusi)."""
    seg = y[int(a * SR):int(b * SR)]
    if len(seg) < SR * 0.8: return None
    hop = int(0.01 * SR); E = env_db(seg, hop); talk = np.sum(E > np.percentile(E, 95) - 30) / 100
    return len(nuclei(seg)) / max(talk, 0.3)


# parole deboli a inizio vocale che DeepFilterNet cancella: si rimette il tratto ORIGINALE (stessa durata) con guadagno.
# Vocale 1: "Il" di "Il tonno è tutto uguale?" (-22 dB dopo la pulizia; nell'originale è già 20 dB sotto "tonno").
RIMETTI = {1: (2.22, 2.50, 12.0)}


# "pescivendolo": nel vocale 5 l'utente dice "pescivendi-to". Si tiene "pescivend-" (fino a 17,88 s, dopo il rilascio della d)
# e si mette il "-lo" finale di "guardarlo" (vocale 9, 3,94-4,12 s), livello pareggiato, ripresa a 18,06 s ("e anche...").
# Scelto tra 46 prove: Whisper large-v3 sente "pescivendolo" in 6 contesti su 6 (28/11/2026).
INNESTO = {5: dict(fino=17.88, donatore=9, da=3.94, a=4.12, ripresa=18.06, gain=0.85)}


def innesta(y, n):
    c = INNESTO[n]; g, _ = sf.read(f'{D}/d{c["donatore"]:02d}_24.wav')
    S = lambda src, a, b: src[int(a * SR):int(b * SR)].copy()
    rms = lambda v: np.sqrt(np.mean(v ** 2) + 1e-12)
    lo = S(g, c['da'], c['a']); lo *= rms(S(y, c['fino'] - 0.08, c['fino'])) / rms(S(g, 3.975, 4.07)) * c['gain']
    parts, nf = [S(y, 0, c['fino']), lo, S(y, c['ripresa'], len(y) / SR)], int(0.006 * SR)
    out = parts[0]
    for q in parts[1:]:
        w = np.linspace(0, np.pi / 2, nf); out = np.concatenate([out[:-nf], out[-nf:] * np.cos(w) + q[:nf] * np.sin(w), q[nf:]])
    return out, c['ripresa'] - c['fino'] - (c['a'] - c['da']) + 2 * 0.006 * 0  # secondi tolti dopo il punto


def carica(n):
    y, sr = sf.read(f'{D}/d{n:02d}_24.wav'); assert sr == SR
    if n in RIMETTI:
        a, b, g = RIMETTI[n]; o, _ = sf.read(f'{D}/o{n:02d}.wav')
        A, B, F = int(a * SR), int(b * SR), int(0.015 * SR)
        seg = o[A:B] * 10 ** (g / 20); r = np.linspace(0, 1, F)
        y = y.copy(); y[A:A + F] = y[A:A + F] * (1 - r) + seg[:F] * r; y[A + F:B - F] = seg[F:-F]; y[B - F:B] = seg[-F:] * (1 - r) + y[B - F:B] * r
    W = [dict(w) for s in json.load(open(f'{D}/tr{n:02d}.json')) for w in s['words']]
    if n in INNESTO:
        W0 = [dict(w) for s_ in json.load(open(f'{D}/tr{n:02d}.json')) for w in s_['words']]
        y, tolto = innesta(y, n)
        fino = INNESTO[n]['fino']
        W = []
        for w in W0:
            if w['s'] > fino: w['s'] -= tolto; w['e'] -= tolto
            elif w['e'] > fino: w['e'] = max(w['s'], w['e'] - tolto); w['w'] = 'pescivendolo' if w['w'].lower().startswith('pesciv') else w['w']
            W.append(w)
        return y, W
    if n in TOGLI:
        a, b = TOGLI[n]
        k = next(i for i in range(len(W) - 1) if W[i]['w'].strip(' ,.') == a and W[i + 1]['w'].strip(' ,.').lower() == b)
        # taglio nel silenzio vero prima della frase
        hop = int(0.01 * SR); E = env_db(y, hop); thr = min(-42, np.percentile(E, 95) - 32)
        t0 = W[k - 1]['e']; t1 = W[k]['s'] + 0.05
        sil = [i for i in range(int(t0 * 100), int(t1 * 100)) if i < len(E) and E[i] < thr]
        cut = (sil[len(sil) // 2] / 100) if sil else W[k]['s'] - 0.02
        y = y[:int(cut * SR)]; W = W[:k]
    return y, W


def stringi(y, W):
    """Accorcia i silenzi veri. Ritorna audio, mappa tempi (lista di (t_orig, t_nuovo)) e confini delle frasi."""
    hop = int(0.01 * SR); E = env_db(y, hop)
    thr = min(-42, np.percentile(E, 95) - 32)
    # silenzio vero (sotto soglia, >= 0,08 s) oppure tratto debole (-24 dB sotto il parlato) lungo >= 0,22 s: le chiusure
    # delle consonanti durano meno di 0,15 s, quindi un tratto così lungo e debole è una pausa o un respiro, non una parola
    # (i tempi di Whisper non servono qui: spesso fanno iniziare la parola dentro la pausa)
    def trova(mask, minlen):
        out, s0 = [], None
        for i, q in enumerate(np.append(mask, False)):
            if q and s0 is None: s0 = i
            if not q and s0 is not None:
                if i - s0 >= minlen: out.append((s0, i))
                s0 = None
        return out
    sil = np.zeros(len(E), bool)
    for a, b in trova(E < thr, 8): sil[a:b] = True
    # tratti deboli: solo vicino a una punteggiatura (pausa vera tra frasi), mai dentro una frase
    punt = [w['e'] for w in W if re.search(r'[.,;:?!]$', w['w'])]
    for a, b in trova(E < np.percentile(E, 95) - 24, 22):
        if any(a / 100 - 0.45 <= t <= b / 100 + 0.1 for t in punt): sil[a:b] = True
    runs = [(a / 100, b / 100) for a, b in trova(sil, 8)]
    on = np.where(E > thr + 8)[0]
    st = max(0, on[0] / 100 - 0.04); en = min(len(y) / SR, on[-1] / 100 + 0.06)
    # respiri/rumori fuori dalle parole -14 dB (margini larghi: i confini di Whisper sbagliano di 0,1 s)
    m = np.zeros(len(y))
    for w in W: m[max(0, int((w['s'] - 0.10) * SR)):int((w['e'] + 0.12) * SR)] = 1
    k = int(0.03 * SR); m = np.convolve(m, np.ones(k) / k, 'same'); g0 = 10 ** (-14 / 20)
    y = y * (g0 + (1 - g0) * m)
    pezzi, cur, mappa, tnew, frasi = [], st, [], 0.0, []
    for a, b in runs:
        if b <= st or a >= en: continue
        a, b = max(a, st), min(b, en)
        mid = (a + b) / 2
        prev = [w for w in W if w['e'] <= mid + 0.15]
        if not prev or prev[-1] is W[-1] and mid > W[-1]['e']: continue
        pw = prev[-1]['w']
        tgt = P_FINE if re.search(r'[.?!]$', pw) else P_VIRG if re.search(r'[,;:]$', pw) else P_PAROLA
        if b - a <= tgt + 0.02: continue
        keep_a = a + tgt / 2; keep_b = b - tgt / 2  # si toglie il centro del silenzio
        pezzi.append((cur, keep_a)); mappa.append((cur, tnew)); tnew += keep_a - cur
        mappa.append((keep_b, tnew))
        if tgt >= P_VIRG: frasi.append(tnew)
        cur = keep_b
    pezzi.append((cur, en)); mappa.append((cur, tnew)); tnew += en - cur
    fade = int(0.008 * SR); out = []
    for a, b in pezzi:
        seg = y[int(a * SR):int(b * SR)].copy()
        if len(seg) > 2 * fade:
            seg[:fade] *= np.linspace(0, 1, fade); seg[-fade:] *= np.linspace(1, 0, fade)
        out.append(seg)
    return np.concatenate(out), mappa, frasi


def rimappa(t, mappa):
    # mappa: punti (orig, nuovo) in cui inizia un pezzo continuo
    best = mappa[0]
    for p in mappa:
        if p[0] <= t: best = p
    return best[1] + (t - best[0])


def main():
    voc = {}
    for n in range(1, 13):
        y, W = carica(n)
        z, mappa, frasi = stringi(y, W)
        for w in W: w['s'], w['e'] = rimappa(w['s'], mappa), rimappa(w['e'], mappa)
        voc[n] = (z, W, frasi)
    # velocità di ogni frase (tra pause tenute di virgola/fine frase)
    seg_rates = []
    for n, (z, W, fr) in voc.items():
        edges = [0.0] + fr + [len(z) / SR]
        for a, b in zip(edges, edges[1:]):
            r = velocita(z, a, b)
            if r: seg_rates.append(r)
    target = float(np.median(seg_rates))
    print(f'velocità obiettivo (mediana delle frasi): {target:.2f} sill/s')
    for ep, lst in EPISODI.items():
        parts, words, t0, rates_after = [], [], 0.0, []
        for n in lst:
            z, W, fr = voc[n]
            edges = [0.0] + fr + [len(z) / SR]
            # ogni parola va in UN solo tratto (quello che contiene il suo centro); tempi fuori dal file portati ai bordi
            dove = {}
            for j, w in enumerate(W):
                c = min(max((w['s'] + w['e']) / 2, 0.0), edges[-1] - 1e-3)
                dove[j] = max(i for i, e in enumerate(edges[:-1]) if e <= c)
            for si, (a, b) in enumerate(zip(edges, edges[1:])):
                seg = z[int(a * SR):int(b * SR)]
                ws = [dict(W[j], s=min(max(W[j]['s'], a), b), e=min(max(W[j]['e'], a), b)) for j in range(len(W)) if dove[j] == si]
                f = 1.0
                r = velocita(z, a, b)
                if r and STRETCH != 'none':
                    f = float(np.clip((target / r) ** EXP, LO, HI))
                    if abs(f - 1) < SOGLIA: f = 1.0
                    # la frase con la parola ricostruita resta a velocità naturale (lo stiramento indeboliva la "d")
                    if any(w['w'].lower().startswith('pescivend') for w in ws): f = 1.0
                if abs(f - 1) > 0.015:
                    sf.write(f'{D}/_s.wav', seg, SR, subtype='FLOAT')
                    if STRETCH == 'atempo':
                        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{D}/_s.wav', '-af', f'atempo={f:.4f}', '-c:a', 'pcm_f32le', f'{D}/_t.wav'], check=True)
                    else:
                        eng = ['-3'] if STRETCH == 'r3' else ['-2', '--crisp', '5']
                        subprocess.run(['rubberband', *eng, '-q', '--tempo', f'{f:.4f}', f'{D}/_s.wav', f'{D}/_t.wav'], check=True, capture_output=True)
                    seg, _ = sf.read(f'{D}/_t.wav')
                else:
                    f = 1.0
                for w in ws:
                    words.append({'w': w['w'], 's': round(t0 + (w['s'] - a) / f, 3), 'e': round(t0 + (w['e'] - a) / f, 3), 'p': round(w.get('p', 1), 3), 'voc': n})
                if r: rates_after.append(r * f)
                parts.append(seg); t0 += len(seg) / SR
            if n != lst[-1]:
                parts.append(np.zeros(int(STACCO_VOCALI * SR))); t0 += STACCO_VOCALI
        x = np.concatenate(parts)
        # volume per frase: RMS del parlato di ogni pezzo tra pause >= 0,15 s, verso la mediana, ±6 dB, rampe 80 ms
        hop = int(0.01 * SR); E = env_db(x, hop); act = E > np.percentile(E, 95) - 25
        bounds = [0]
        for a, b in zip(words, words[1:]):
            if b['s'] - a['e'] >= 0.15: bounds.append(int(((a['e'] + b['s']) / 2) * 100))
        bounds.append(len(E))
        lv = []
        for a, b in zip(bounds, bounds[1:]):
            sel = E[a:b][act[a:b]]
            lv.append(10 * np.log10(np.mean(10 ** (sel / 10))) if len(sel) > 5 else None)
        ref = np.median([v for v in lv if v is not None])
        gdb = np.zeros(len(E))
        for (a, b), v in zip(zip(bounds, bounds[1:]), lv):
            gdb[a:b] = 0 if v is None else np.clip(ref - v, -6, 6)
        k = 8; gdb = np.convolve(np.pad(gdb, k, mode='edge'), np.ones(2 * k + 1) / (2 * k + 1), 'valid')
        g = np.interp(np.arange(len(x)) / SR, np.arange(len(gdb)) / 100, 10 ** (gdb / 20))
        x = x * g
        # passata lenta: finestre di 1,2 s solo sul parlato, verso la mediana, ±3 dB, curva smussata (niente pompaggio)
        hop = int(0.01 * SR); E2 = env_db(x, hop); talk = E2 > np.percentile(E2, 95) - 25
        win = 120; lvl = np.full(len(E2), np.nan)
        for i in range(0, len(E2), 10):
            a, b = max(0, i - win // 2), min(len(E2), i + win // 2); sel = E2[a:b][talk[a:b]]
            if len(sel) > 20: lvl[i] = 10 * np.log10(np.mean(10 ** (sel / 10)))
        idx = np.where(~np.isnan(lvl))[0]; lvl = np.interp(np.arange(len(E2)), idx, lvl[idx])
        g2 = np.clip(np.median(lvl[talk]) - lvl, -3, 3)
        k2 = 25; g2 = np.convolve(np.pad(g2, k2, mode='edge'), np.hanning(2 * k2 + 1) / np.hanning(2 * k2 + 1).sum(), 'valid')
        x = x * np.interp(np.arange(len(x)) / SR, np.arange(len(g2)) / 100, 10 ** (g2 / 20))
        x = x / (np.max(np.abs(x)) + 1e-9) * 0.89
        sf.write(f'{D}/ep{ep}.wav', x, SR, subtype='FLOAT')
        json.dump(words, open(f'{D}/ep{ep}_parole.json', 'w'), ensure_ascii=False, indent=0)
        gaps = np.array([b['s'] - a['e'] for a, b in zip(words, words[1:])])
        ra = np.array(rates_after)
        print(f'ep{ep}: {len(x) / SR:.2f} s, frasi {len(ra)}, velocità {ra.mean():.2f} ± {ra.std():.2f} sill/s '
              f'(min {ra.min():.2f}, max {ra.max():.2f}), pause >0,35 s: {int(np.sum(gaps > 0.35))}')


def intero():
    import pyloudnorm as pyln
    m = pyln.Meter(SR); parti = [sf.read(f'{D}/ep{e}.wav')[0] for e in (1, 2, 3)]
    L = [m.integrated_loudness(p) for p in parti]; ref = float(np.median(L))
    parti = [p * 10 ** ((ref - l) / 20) for p, l in zip(parti, L)]
    gap = np.zeros(int(0.28 * SR)); x = np.concatenate([parti[0], gap, parti[1], gap, parti[2]])
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.89
    sf.write(f'{D}/intero.wav', x, SR, subtype='FLOAT')
    O2 = len(parti[0]) / SR + 0.28; O3 = O2 + len(parti[1]) / SR + 0.28
    json.dump({'O2': round(O2, 4), 'O3': round(O3, 4)}, open(f'{D}/intero.json', 'w'))
    print(f'intero: {len(x) / SR:.2f} s, loudness parti {[round(v, 1) for v in L]} -> {ref:.1f}, O2 {O2:.3f}, O3 {O3:.3f}')


if __name__ == '__main__':
    main()
    intero()
