# Versione corta (virale) di una voce già montata: tiene solo le frasi scelte, taglia SOLO dentro silenzi veri misurati
# sul segnale (mai sui confini parola di Whisper), mette pause corte e accelera leggermente ogni tratto (atempo).
# Scrive anche i tempi parola della nuova voce (mappati dai tempi originali: niente nuova trascrizione da correggere).
# Uso: python3 voce_virale.py <voce.wav> <wt.json> <frasi.txt> <tempo> <uscita.wav> <uscita_parole.json>
#   frasi.txt: una riga per tratto "prime parole | ultime parole [| pausa_dopo_s [| tempo_del_tratto]]"
#   Ogni tratto è accelerato da solo con atempo (qualità migliore: DNSMOS 3,08 contro 2,92 del WSOLA di pytsmod);
#   se atempo impasta una parola importante (es. "sangue caldo" -> "d'alto"), quel tratto si lascia a tempo 1.
import sys, json, re, subprocess, numpy as np, soundfile as sf

def atempo(x, sr, t):
    if abs(t - 1) < 1e-6: return x
    sf.write('/tmp/_vv_in.wav', x.astype(np.float32), sr, subtype='FLOAT')
    subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', '/tmp/_vv_in.wav', '-af', f'atempo={t}', '-c:a', 'pcm_f32le', '/tmp/_vv_out.wav'], check=True)
    return sf.read('/tmp/_vv_out.wav')[0]

def norm(w):
    w = w.lower().replace("e'", "è")
    w = re.sub(r"\btono\b", "tonno", w); w = re.sub(r"\btoni\b", "tonni", w)
    return re.sub(r"[^\wàèéìòù']", "", w)

def main():
    voce, wtp, selp, tempo, out_wav, out_json = sys.argv[1:7]; tempo = float(tempo)
    V, sr = sf.read(voce); assert V.ndim == 1
    wt = json.load(open(wtp)); W = [norm(x['w']) for x in wt]

    def find(seq, start=0):
        s = [norm(t) for t in seq.split()]
        for i in range(start, len(W) - len(s) + 1):
            if W[i:i + len(s)] == s: return i
        raise SystemExit('frase non trovata: ' + seq)

    def cut_point(t_lo, t_hi):
        """centro del tratto più lungo sotto -40 dB tra t_lo e t_hi (passo 5 ms); errore se non c'è silenzio vero"""
        h = int(0.005 * sr); n = int(0.010 * sr); ks = list(range(int(t_lo * sr), int(t_hi * sr) - n, h))
        e = np.array([10 * np.log10(np.mean(V[k:k + n] ** 2) + 1e-12) for k in ks])
        best = (0, None); run = 0
        for i, v in enumerate(e):
            run = run + 1 if v < -40 else 0
            if run and run > best[0]: best = (run, (ks[i - run + 1] + ks[i] + n) // 2)
        dur = (best[0] * h + n - h) / sr if best[0] else 0
        assert dur >= 0.03, f'nessun silenzio vero tra {t_lo:.2f} e {t_hi:.2f} s ({dur*1000:.0f} ms): scegliere un altro taglio'
        return best[1]

    righe = [l for l in open(selp).read().split('\n') if l.strip() and not l.startswith('#')]
    pos = 0; pezzi = []; parole = []; t_out = 0.0
    fade = int(0.008 * sr)
    for r in righe:
        p = [x.strip() for x in r.split('|')]
        a, b = p[0], p[1]; pausa = float(p[2]) if len(p) > 2 and p[2] else 0.20
        tseg = float(p[3]) if len(p) > 3 and p[3] else tempo
        i = find(a, pos); j = find(b, i) + len(b.split()) - 1; pos = j + 1
        prev_e = wt[i - 1]['e'] if i > 0 else 0.0
        next_s = wt[j + 1]['s'] if j + 1 < len(wt) else len(V) / sr
        A = cut_point(max(prev_e - 0.10, 0), wt[i]['s'] + 0.10)
        B = cut_point(wt[j]['e'] - 0.10, min(next_s + 0.10, len(V) / sr))
        seg = V[A:B].copy(); seg[:fade] *= np.linspace(0, 1, fade); seg[-fade:] *= np.linspace(1, 0, fade)
        seg = atempo(seg, sr, tseg)
        for k in range(i, j + 1):
            parole.append({'w': wt[k]['w'].strip(), 's': round(t_out + (wt[k]['s'] - A / sr) / tseg, 3), 'e': round(t_out + (wt[k]['e'] - A / sr) / tseg, 3)})
        pz = pausa / tempo
        pezzi += [seg, np.zeros(int(pz * sr))]
        print(f'{A/sr:7.2f}-{B/sr:7.2f} s -> {t_out:6.2f} s  x{tseg} pausa {pz:.2f} | {" ".join(W[i:j+1])}')
        t_out += len(seg) / sr + pz
    y = np.concatenate(pezzi)
    sf.write(out_wav, y.astype(np.float32), sr, subtype='FLOAT')
    json.dump(parole, open(out_json, 'w'), ensure_ascii=False, indent=0)
    print(f'durata {len(y)/sr:.2f} s, parole {len(parole)}')

if __name__ == '__main__':
    main()
