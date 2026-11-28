# Mix del video virale: voce -16 LUFS + musica con più ritmo (Mixkit, niente hi-hat) che parte già nel vivo e chiude
# col suo colpo finale sul logo, ducking sotto la voce, whoosh MORBIDI sui tagli, colpo basso sulle rivelazioni,
# luccichio sul logo. Totale -13 LUFS, limiter 0,87 (TP -1,2 anche dopo l'AAC). Vietati click, pop, riser e hi-hat.
# Uso: python3 mix_virale.py <voce.wav> <musica.mp3> <offset_musica_s> <durata_s> <tagli.json> <uscita.wav>
#   tagli.json: {"tagli": [s...], "colpi": [s...], "logo": s}
import sys, json, subprocess, numpy as np, soundfile as sf, pyloudnorm as pyln
SR = 48000
MUS_LUFS = -27.0   # musica (con -24,5 Whisper sul mix sbagliava "buio", "obeso", "caldo")
DUCK_DB = 12.0     # sotto la voce la musica scende molto: le parole restano sempre chiare

def load_music(path, off, dur):
    tmp = '/tmp/_mv_mus.wav'
    subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-ss', str(off), '-t', str(dur + 0.5), '-i', path, '-ar', str(SR), '-ac', '2',
                    '-af', 'equalizer=f=2500:t=q:w=1.2:g=-7,equalizer=f=1200:t=q:w=1:g=-3,equalizer=f=5000:t=q:w=1:g=-3', '-c:a', 'pcm_f32le', tmp], check=True)
    m, _ = sf.read(tmp); n = int(dur * SR)
    return m[:n] if len(m) >= n else np.vstack([m, np.zeros((n - len(m), 2))])

def whoosh(rng, dur=0.42):
    n = int(dur * SR); x = rng.standard_normal(n)
    # rumore filtrato passa-banda che sale e scende di frequenza (morbido, niente transitori)
    X = np.fft.rfft(x); f = np.fft.rfftfreq(n, 1 / SR)
    band = np.exp(-0.5 * ((np.log(f + 1) - np.log(1400)) / 0.55) ** 2); x = np.fft.irfft(X * band, n)
    t = np.linspace(0, 1, n); env = np.sin(np.pi * t) ** 2 * (1 - 0.35 * t)
    y = x * env; return y / (np.abs(y).max() + 1e-9)

def thump(dur=0.6):
    n = int(dur * SR); t = np.arange(n) / SR
    fr = 62 - 22 * (t / dur); ph = 2 * np.pi * np.cumsum(fr) / SR
    env = np.minimum(1, t / 0.006) * np.exp(-t / 0.16)
    y = np.sin(ph) * env + 0.25 * np.sin(2 * ph) * env; return y / np.abs(y).max()

def shimmer(dur=1.8):
    n = int(dur * SR); t = np.arange(n) / SR
    y = sum(np.sin(2 * np.pi * f0 * t + i) * np.exp(-t / (0.5 + 0.15 * i)) for i, f0 in enumerate([1568, 2093, 2637, 3136]))
    y *= np.minimum(1, t / 0.04); return y / np.abs(y).max()

def add(bus, sig, t, g):
    a = int(t * SR); b = min(len(bus), a + len(sig))
    if a < len(bus) and b > max(a, 0): bus[max(a, 0):b] += g * sig[max(0, -a):b - a]

def main():
    vp, mp, off, dur, cj, out = sys.argv[1:7]; off = float(off); dur = float(dur)
    meter = pyln.Meter(SR)
    v, sr = sf.read(vp); assert sr == SR
    if v.ndim > 1: v = v.mean(1)
    v = np.concatenate([v, np.zeros(max(0, int(dur * SR) - len(v)))])[:int(dur * SR)]
    v *= 10 ** ((-16 - meter.integrated_loudness(v)) / 20)
    C = json.load(open(cj)); mus_lufs = C.get('mus_lufs', MUS_LUFS); duck_db = C.get('duck_db', DUCK_DB)
    m = load_music(mp, off, dur)
    m *= 10 ** ((mus_lufs - meter.integrated_loudness(m)) / 20)
    m[:int(0.12 * SR)] *= np.linspace(0, 1, int(0.12 * SR))[:, None]
    f = int(1.6 * SR); m[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
    # ducking guidato dalla voce
    hop = int(0.01 * SR); e = np.sqrt(np.convolve(v ** 2, np.ones(int(0.05 * SR)) / int(0.05 * SR), 'same'))[::hop]
    act = (20 * np.log10(e + 1e-9) > -38).astype(float); g = np.zeros_like(act); aa, ar = 1 - np.exp(-1 / 5), 1 - np.exp(-1 / 40)
    for i in range(len(act)):
        p = g[i - 1] if i else 0; g[i] = p + (act[i] - p) * (aa if act[i] > p else ar)
    duck = np.repeat(10 ** (-duck_db * g / 20), hop)[:len(v)]; duck = np.pad(duck, (0, len(v) - len(duck)), 'edge')
    # musica quasi muta sotto parole delicate (es. "tonno obeso": con la musica Whisper sentiva "tono peso")
    duck_v = duck.copy(); dip = np.ones(len(duck)); dipf = np.ones(len(duck)); dipn = np.ones(len(duck)); boost = np.ones(len(duck))
    for mu in json.load(open(sys.argv[5])).get('muto', []):
        a, b = mu[0], mu[1]; q = mu[2] if len(mu) > 2 else 0.06  # terzo valore: livello della musica (0 = silenzio)
        A, B, R = int(a * SR), int(b * SR), int((mu[3] if len(mu) > 3 else 0.08) * SR)  # quarto valore: rampa (s)
        dd = np.ones(len(duck)); dd[A:B] = q; dd[A - R:A] = np.linspace(1, q, R); dd[B:B + R] = np.linspace(q, 1, R)
        dip *= dd
        if len(mu) > 4 and mu[4]: dipf *= dd  # quinto valore: il calo vale anche per i bassi (ducking per bande)
        else: dipn *= dd
    duck = duck * dip
    # coda senza voce (cartolina dell'episodio successivo, logo): musica più alta, così il volume resta costante (LRA)
    for a, b, db in json.load(open(sys.argv[5])).get('boost', []):
        A, B, R = int(a * SR), min(len(duck), int(b * SR)), int(0.3 * SR)
        gg = np.ones(len(duck)); gg[A:B] = 10 ** (db / 20); gg[A:A + R] = np.linspace(1, 10 ** (db / 20), R)
        duck = duck * gg; boost *= gg
    # effetti
    cj = json.load(open(cj)); fx = np.zeros(len(v)); rng = np.random.default_rng(7)
    # whoosh sui tagli, ma MAI sopra le parole delicate (un whoosh sul "-lo" faceva sentire "pescivennilo")
    for t in cj.get('whoosh', cj['tagli']):
        if t > 0.3: add(fx, whoosh(rng), t - 0.26, 0.10)
    for t in cj['colpi']: add(fx, thump(), t, 0.30)
    add(fx, thump(0.9), cj['logo'] + 0.05, 0.38); add(fx, shimmer(), cj['logo'] + 0.55, 0.07)
    fx_st = np.stack([fx, fx], 1)
    if C.get('split'):
        # ducking PER BANDE (29/11): sotto la voce scendono solo le frequenze del parlato; bassi e colpi restano quasi
        # pieni, così la musica si sente sempre senza coprire le parole. duck (calcolato sopra con duck_db) vale per
        # la banda alta; la banda bassa usa lo stesso inviluppo ma con lo_db, e nei cali (muto) scende la metà in dB.
        from scipy.signal import butter, sosfiltfilt
        lo = sosfiltfilt(butter(4, C.get('xover', 300), 'low', fs=SR, output='sos'), m, axis=0); hi = m - lo
        # bassi: stesso andamento della voce ma meno profondo; nei cali scendono di metà dei dB (o del tutto se 'full')
        dl = np.clip(duck_v, 1e-4, None) ** (C['lo_db'] / duck_db) * np.sqrt(dipn) * dipf * boost
        mm = lo * dl[:, None] + hi * duck[:, None]
    else:
        mm = m * duck[:, None]
    mix = mm + v[:, None] + fx_st
    assert np.isfinite(mix).all(), 'mix con valori non validi'
    L = meter.integrated_loudness(mix); mix *= 10 ** ((-13 - L) / 20)
    import os
    if os.environ.get('DUMP_MUS'):  # per il controllo: musica e voce come stanno nel mix
        gk = 10 ** ((-13 - L) / 20); sf.write(out + '.mus.wav', (mm * gk).astype(np.float32), SR, subtype='FLOAT')
        sf.write(out + '.voc.wav', (v * gk).astype(np.float32), SR, subtype='FLOAT')
    sf.write(out + '.raw.wav', mix.astype(np.float32), SR, subtype='FLOAT')
    subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', out + '.raw.wav', '-af', 'alimiter=limit=0.87:attack=5:release=50:level=disabled', '-c:a', 'pcm_s24le', out], check=True)
    print(f'mix: voce -16, musica {mus_lufs} con ducking {duck_db} dB (offset {off}s), effetti: {len(cj["tagli"])} whoosh, {len(cj["colpi"])} colpi, logo {cj["logo"]:.2f}s; prima del limiter {L:.1f} LUFS')

if __name__ == '__main__':
    main()
