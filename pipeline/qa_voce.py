# Controllo automatico della voce/mix: Whisper large-v3 su finestre corte (14 s, sovrapposte) confrontato con il testo
# atteso (parole.json). Segnala parole mancanti o in più e lo stato di ogni punto di taglio.
# Uso: python3 qa_voce.py <audio.wav|mp4> <parole.json> [secondi_di_taglio,...]
import sys, json, re, difflib, subprocess, numpy as np, soundfile as sf
from faster_whisper import WhisperModel

def norm(w):
    w = w.lower().replace("e'", "è")
    w = re.sub(r"\btono\b", "tonno", w); w = re.sub(r"\btoni\b", "tonni", w)
    return re.sub(r"[^\wàèéìòù]", "", w)

NUM = {'600': 'seicento', '40': 'quaranta', '2026': 'duemilaventisei', '243': 'duecentoquarantatre', '3': 'tre', 'kg': 'chili'}

def words(ws):
    out = []
    for w in ws:
        n = norm(w)
        n = NUM.get(n, n)
        if n: out.append(n)
    return out

def main():
    src, pj = sys.argv[1:3]; cuts = [float(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 else []
    tmp = '/tmp/_qa16.wav'
    subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', src, '-ac', '1', '-ar', '16000', tmp], check=True)
    x, sr = sf.read(tmp); x = x.astype(np.float32); dur = len(x) / sr
    P = json.load(open(pj))
    m = WhisperModel('large-v3', device='cpu', compute_type='int8', cpu_threads=4)
    rec = []  # (t, parola, prob)
    t0 = 0.0
    while t0 < dur:
        a, b = t0, min(t0 + 14, dur)
        seg, _ = m.transcribe(x[int(a * sr):int(b * sr)], language='it', word_timestamps=True, beam_size=5, temperature=0)
        for s in seg:
            for w in s.words:
                t = a + w.start
                # tieni solo la parte centrale della finestra (ai bordi Whisper inventa)
                if (a == 0 or t >= a + 2) and (b >= dur or t < b - 2):
                    rec.append((t, w.word, w.probability))
        t0 += 10
    exp = words([p['w'] for p in P]); got = words([r[1] for r in rec])
    sm = difflib.SequenceMatcher(a=exp, b=got, autojunk=False)
    err = 0
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op != 'equal':
            err += max(i2 - i1, j2 - j1)
            t = P[min(i1, len(P) - 1)]['s']
            print(f'  {op:8s} @{t:6.2f}s atteso: {" ".join(exp[i1:i2]) or "-"} | sentito: {" ".join(got[j1:j2]) or "-"}')
    print(f'PAROLE attese {len(exp)}, differenze {err} ({100*err/len(exp):.1f}%), prob media {np.mean([r[2] for r in rec]):.3f}')
    for c in cuts:
        near = [r for r in rec if abs(r[0] - c) < 1.2]
        print(f'  taglio {c:6.2f}s: ' + ' '.join(f'{r[1].strip()}({r[2]:.2f})' for r in near))

if __name__ == '__main__':
    main()
