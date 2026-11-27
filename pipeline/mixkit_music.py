# Catalogo musica Mixkit (licenza gratuita anche commerciale, senza crediti):
# file diretti = https://assets.mixkit.co/music/<id>/<id>.mp3 ; il titolo è nell'header Content-Disposition.
# Uso: python3 mixkit_music.py scan            -> mixkit_titles.json (id, titolo, byte)
#      python3 mixkit_music.py analyze f.mp3.. -> percussività, alte frequenze, bpm, dinamica (scegliere tracce
#                                               da documentario: poche percussioni, niente hi-hat, durata >= video)
#      python3 mixkit_music.py loop in.mp3 out.wav secondi -> allunga ripetendo un tratto simile allineato al battito
import sys, re, json, subprocess, concurrent.futures as cf
def scan(n=1500):
    def one(i):
        r = subprocess.run(['curl', '-s', '-m', '15', '-I', f'https://assets.mixkit.co/music/{i}/{i}.mp3'], capture_output=True, text=True)
        m = re.search(r'filename="mixkit-(.+?)-\d+\.mp3"', r.stdout); s = re.search(r'content-length: (\d+)', r.stdout, re.I)
        return (i, m.group(1) if m else None, int(s.group(1)) if s else 0)
    with cf.ThreadPoolExecutor(40) as ex:
        res = [r for r in ex.map(one, range(1, n)) if r[1]]
    json.dump(res, open('mixkit_titles.json', 'w')); print(len(res), 'tracce')
def analyze(files):
    import librosa, numpy as np
    for f in files:
        y, sr = librosa.load(f, sr=22050, mono=True); H, Pp = librosa.effects.hpss(y)
        S = np.abs(librosa.stft(y)); fr = librosa.fft_frequencies(sr=sr)
        tempo = float(librosa.feature.tempo(onset_envelope=librosa.onset.onset_strength(y=Pp, sr=sr), sr=sr)[0])
        print(f, f'dur {len(y)/sr:.0f}s perc {np.sum(Pp**2)/np.sum(y**2):.3f} alte {np.mean(S[fr>7000].sum(0)/(S.sum(0)+1e-9)):.4f} bpm {tempo:.0f}')
def loop(src, out, extra):
    import librosa, numpy as np, soundfile as sf
    y, sr = librosa.load(src, sr=48000, mono=False); mono = librosa.to_mono(y); m22 = librosa.resample(mono, orig_sr=48000, target_sr=22050)
    _, beats = librosa.beat.beat_track(y=m22, sr=22050, units='time')
    F = np.vstack([librosa.feature.chroma_cqt(y=m22, sr=22050, hop_length=512), librosa.feature.mfcc(y=m22, sr=22050, hop_length=512, n_mfcc=13) / 50]); fps = 22050 / 512
    ft = lambda t: F[:, int(t*fps):int(t*fps)+int(4*fps)].flatten()
    best = max(((np.dot(ft(a), ft(b))/(np.linalg.norm(ft(a))*np.linalg.norm(ft(b))+1e-9), a, b) for a in beats[(beats > 40) & (beats < len(mono)/48000-60)] for b in beats[(beats > a+extra-1.5) & (beats < a+extra+1.5)]))
    _, a, b = best; A, B = int(a*48000), int(b*48000); x = int(0.08*48000); y = y.T; r = np.linspace(0, 1, x)[:, None]
    sf.write(out, np.concatenate([y[:B-x], y[B-x:B]*(1-r)+y[A-x:A]*r, y[A:]]).astype(np.float32), 48000, subtype='FLOAT'); print('ripetuto', round(a, 2), '->', round(b, 2))
if __name__ == '__main__':
    c = sys.argv[1]
    if c == 'scan': scan()
    elif c == 'analyze': analyze(sys.argv[2:])
    elif c == 'loop': loop(sys.argv[2], sys.argv[3], float(sys.argv[4]))
