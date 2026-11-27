# Colonna sonora "diario di bordo": chitarra pizzicata (Karplus-Strong) + basso + pad caldo nel Mediterraneo,
# koto giapponese (scala hirajoshi) quando la storia arriva in Giappone. Ducking dalla voce, riverbero a convoluzione.
# SFX: pagina che gira, timbro, boom+shimmer sul logo. Uso: python3 music_diario.py voce.wav cfg.json music.wav sfx.wav
import numpy as np, soundfile as sf, json, sys
from scipy.signal import butter, sosfilt, fftconvolve
voice_p, cfg_p, out_m, out_s = sys.argv[1:5]
cfg = json.load(open(cfg_p)); SR = 48000; T = cfg['total']; N = int(SR * T)
rng = np.random.default_rng(3); BPM = 84; beat = 60 / BPM; bar = 4 * beat
note = lambda m: 440 * 2 ** ((m - 69) / 12)
lp = lambda x, fc: sosfilt(butter(2, fc, 'low', fs=SR, output='sos'), x)
hp = lambda x, fc: sosfilt(butter(2, fc, 'high', fs=SR, output='sos'), x)
L = np.zeros(N); R = np.zeros(N)
def add(x, t, g=1.0, pan=0.5):
    i0 = int(t * SR)
    if i0 >= N or i0 < 0: return
    x = x[: N - i0]; L[i0:i0 + len(x)] += g * x * np.sqrt(1 - pan); R[i0:i0 + len(x)] += g * x * np.sqrt(pan)
def sec(t):
    for a, b, n in cfg['sections']:
        if a <= t < b: return n
    return cfg['sections'][-1][2]
def ks(f, dur, bright=0.5, decay=0.996):
    n = int(dur * SR); p = max(2, int(SR / f)); buf = rng.uniform(-1, 1, p)
    buf = lp(buf, 1500 + 6000 * bright) if p > 8 else buf
    out = np.empty(n); idx = 0
    for i in range(n):
        out[i] = buf[idx]; nxt = (idx + 1) % p
        buf[idx] = decay * 0.5 * (buf[idx] + buf[nxt]); idx = nxt
    return out * np.minimum(1, np.arange(n) / (0.002 * SR))
cache = {}
def pluck(m, dur=1.6, bright=0.5, decay=0.996):
    k = (m, dur, bright, decay)
    if k not in cache: cache[k] = ks(note(m), dur, bright, decay)
    return cache[k]
chords = [[50, 57, 62, 65], [46, 53, 58, 62], [53, 57, 60, 65], [48, 55, 60, 64]]  # Dm Bb F C
clen = 2 * bar
for ci in range(int(T / clen) + 1):  # pad caldo morbido
    s0 = ci * clen
    if s0 >= T: break
    ch = chords[ci % 4]; d = clen + 1.5; n = int(d * SR); tt = np.arange(n) / SR
    env = np.minimum(1, tt / 1.5) * np.minimum(1, np.maximum(0, (d - tt) / 1.5))
    x = sum(np.sin(2 * np.pi * note(m) * tt) + 0.3 * np.sin(2 * np.pi * 2 * note(m) * tt) for m in ch)
    nm = sec(s0 + 0.1); g = {'profondo': 0.018, 'giappone': 0.010}.get(nm, 0.013)
    add(lp(x, 1200) * env * g, s0, 1, 0.4); add(lp(x, 1200) * env * g, s0 + 0.012, 1, 0.6)
    if nm not in ('hook',):  # basso pizzicato
        for k in (0, 2):
            add(pluck(ch[0] - 12, 1.8, 0.3, 0.997), s0 + k * bar, 0.16, 0.5)
pat = [0, 2, 1, 3, 2, 1, 3, 2]; HIRA = [62, 64, 65, 69, 70, 74, 76, 77, 81]  # D hirajoshi
mel = [0, 2, 4, 3, 2, 1, 2, 0, 5, 4, 3, 2]
s = 0.0; k = 0
while s < T - 0.5:
    nm = sec(s); ch = chords[int(s / clen) % 4]
    if nm == 'giappone':
        if k % 2 == 0:  # koto: note della scala, accento ogni battuta
            m = HIRA[mel[(k // 2) % len(mel)]]
            add(pluck(m, 2.2, 0.85, 0.9975), s, 0.11 if k % 8 == 0 else 0.07, 0.3 + 0.4 * ((k // 2) % 2))
    elif nm == 'profondo':
        if k % 4 == 0: add(pluck(ch[pat[k % 8]] + 12, 2.5, 0.25, 0.998), s, 0.05, 0.5)
    elif nm != 'hook' or s > 2:
        m = ch[pat[k % 8]] + 12
        add(pluck(m, 1.4, 0.45, 0.995), s, (0.07 if k % 4 == 0 else 0.05) * (1.15 if nm in ('lift', 'finale') else 1), 0.35 if k % 2 else 0.65)
    s += beat / 2; k += 1
s = 0.0; b = 0  # battito morbido (solo basse frequenze, niente rumore)
while s < T - 0.5:
    nm = sec(s)
    if nm in ('mediterraneo', 'lift', 'finale', 'tropici') and b % 2 == 0:
        n = int(0.4 * SR); tt = np.arange(n) / SR; fr = 50 + 60 * np.exp(-tt * 30)
        add(np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-tt * 8), s, 0.16, 0.5)
    s += beat; b += 1
irn = int(2.2 * SR); it = np.arange(irn) / SR
irL = lp(rng.standard_normal(irn) * np.exp(-it * 2.8), 4500); irR = lp(rng.standard_normal(irn) * np.exp(-it * 2.8), 4500)
irL /= np.sqrt((irL ** 2).sum()); irR /= np.sqrt((irR ** 2).sum())
L = 0.75 * L + 0.38 * fftconvolve(L, irL)[:N]; R = 0.75 * R + 0.38 * fftconvolve(R, irR)[:N]
t = np.arange(N) / SR
g = np.minimum(1, t / 0.8) * np.minimum(1, np.maximum(0, (T - t) / 2.0))
mus = np.stack([hp(L, 35) * g, hp(R, 35) * g], 1)
v, vsr = sf.read(voice_p); v = v if v.ndim == 1 else v.mean(1); v = np.pad(v, (0, max(0, N - len(v))))[:N]
w = int(0.05 * SR); env = np.sqrt(np.abs(fftconvolve(v ** 2, np.ones(w) / w, 'same')))
act = (20 * np.log10(env + 1e-9) > -42).astype(float); sm = np.empty(N); st = 0.0
aa, ar = 1 - np.exp(-1 / (0.06 * SR)), 1 - np.exp(-1 / (0.45 * SR))
for i in range(0, N, 48):
    a = aa if act[i] > st else ar; st += (act[i] - st) * (1 - (1 - a) ** 48); sm[i:i + 48] = st
mus *= (10 ** (-cfg.get('duck_db', 5) * sm / 20))[:, None]
mus /= np.abs(mus).max() / 0.6
sf.write(out_m, mus.astype(np.float32), SR, subtype='FLOAT')
sfx = np.zeros((N, 2))
def addS(x, tt0, g, pan=0.5):
    i0 = int(tt0 * SR)
    if i0 < 0 or i0 >= N: return
    x = x[: N - i0]; sfx[i0:i0 + len(x), 0] += g * x * np.sqrt(1 - pan); sfx[i0:i0 + len(x), 1] += g * x * np.sqrt(pan)
for tt0 in cfg['pages']:  # pagina che gira: fruscio di carta morbido
    n = int(0.45 * SR); x = np.linspace(0, 1, n); nz = rng.standard_normal(n)
    y = sosfilt(butter(2, [900, 5000], 'band', fs=SR, output='sos'), nz) * np.sin(np.pi * x) ** 1.5 * (0.6 + 0.4 * np.sin(x * 40))
    addS(y, tt0 - 0.1, 0.05, 0.3 + 0.4 * x[0])
for tt0 in cfg['stamps']:  # timbro: colpo sordo
    n = int(0.35 * SR); tt = np.arange(n) / SR; fr = 70 + 120 * np.exp(-tt * 40)
    y = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-tt * 18) + lp(rng.standard_normal(n), 900) * np.exp(-tt * 60) * 0.3
    addS(y, tt0 + 0.12, 0.35)
LOGO = cfg['logo']; n = int(2.4 * SR); tt = np.arange(n) / SR
fr = 38 + 70 * np.exp(-tt * 12); addS(np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-tt * 3), LOGO - 0.02, 0.7)
sh = sum(np.sin(2 * np.pi * f0 * tt + ph) * np.exp(-tt * 1.3) for f0, ph in ((1760, 0), (2349, 1), (2637, 2), (3520, 3))) * 0.05 * np.minimum(1, tt / 0.12)
addS(sh, LOGO, 1, 0.35); addS(sh, LOGO + 0.07, 1, 0.65)
sf.write(out_s, sfx.astype(np.float32), SR, subtype='FLOAT'); print('ok', round(T, 1))
