# Controllo finale di un MP4 consegnabile (sez. 9 della skill).
# Uso: python3 qa_finale.py video.mp4 cartella_out [mix_voluto.flac|wav]
# Stampa: formato, loudness (I, LRA, TP), stabilità del volume (short-term 3 s nei tratti con voce),
# correlazione secondo per secondo con il mix voluto, e crea le griglie 1 fotogramma/s (6x5 = 30 s per foglio).
import json, os, subprocess, sys
import numpy as np, soundfile as sf


def sh(*a):
    return subprocess.run(a, capture_output=True, text=True)


def main():
    mp4, out = sys.argv[1], sys.argv[2]
    mix = sys.argv[3] if len(sys.argv) > 3 else None
    os.makedirs(out, exist_ok=True)
    p = json.loads(sh('ffprobe', '-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height,r_frame_rate,sample_rate',
                      '-of', 'json', mp4).stdout)
    v = [s for s in p['streams'] if s['codec_type'] == 'video'][0]
    dur = float(p['format']['duration'])
    print(f"formato: {v['width']}x{v['height']} {v['r_frame_rate']} fps, durata {dur:.2f} s")
    ok = v['width'] == 1080 and v['height'] == 1920 and v['r_frame_rate'] == '30/1'
    # loudness
    r = sh('ffmpeg', '-nostdin', '-i', mp4, '-af', 'ebur128=peak=true', '-f', 'null', '-').stderr
    tail = r[r.rfind('Summary:'):]
    def val(key):
        for line in tail.splitlines():
            if line.strip().startswith(key + ':'):
                return float(line.split(':')[1].split()[0])
    I, LRA, TP = val('I'), val('LRA'), val('Peak')
    print(f'loudness: I {I} LUFS, LRA {LRA} LU, true peak {TP} dBTP')
    ok &= -13.7 <= I <= -12.9 and LRA <= 2.5 and TP <= -1.0
    # audio a 48 kHz mono
    wav = os.path.join(out, '_mp4.wav')
    sh('ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', mp4, '-ac', '1', '-ar', '48000', wav)
    x, sr = sf.read(wav)
    # stabilità: RMS su finestre di 3 s, solo dove c'è segnale (> -35 dBFS)
    w = 3 * sr
    rms = np.array([20 * np.log10(np.sqrt(np.mean(x[i:i + w] ** 2)) + 1e-9) for i in range(0, len(x) - w, sr // 2)])
    act = rms[rms > -35]
    print(f'volume (finestre 3 s): dev {act.std():.2f} dB, min {act.min():.1f}, max {act.max():.1f} dBFS')
    ok &= act.std() <= 1.5
    if mix:
        y, sr2 = sf.read(mix)
        if y.ndim > 1:
            y = y.mean(1)
        if sr2 != sr:
            m16 = os.path.join(out, '_mix.wav')
            sh('ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', mix, '-ac', '1', '-ar', str(sr), m16)
            y, _ = sf.read(m16)
        # allineamento (AAC aggiunge un ritardo): cerca lo scarto migliore entro ±0,1 s sui primi 20 s
        best, lag = -1, 0
        for L in range(-4800, 4801, 48):
            a = x[max(0, L):max(0, L) + 20 * sr]; b = y[max(0, -L):max(0, -L) + 20 * sr]
            n = min(len(a), len(b)); c = np.corrcoef(a[:n], b[:n])[0, 1]
            if c > best:
                best, lag = c, L
        xs, ys = x[max(0, lag):], y[max(0, -lag):]
        n = min(len(xs), len(ys)); bad = []
        cs = []
        for s in range(n // sr):
            a, b = xs[s * sr:(s + 1) * sr], ys[s * sr:(s + 1) * sr]
            if np.std(a) < 1e-4 and np.std(b) < 1e-4:
                continue
            c = np.corrcoef(a, b)[0, 1]; cs.append(c)
            if c < 0.999:
                bad.append((s, round(c, 4)))
        print(f'MP4 vs mix: scarto {lag / sr * 1000:.1f} ms, correlazione min {min(cs):.5f}, secondi < 0,999: {bad[:10]}')
        ok &= not bad
    # griglie
    sh('ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', mp4, '-vf',
       "fps=1,scale=216:-1,drawtext=text='%{pts\\:hms}':x=4:y=4:fontsize=18:fontcolor=yellow:box=1:boxcolor=black@0.6,tile=6x5",
       os.path.join(out, 'griglia_%02d.jpg'))
    print('griglie:', sorted(f for f in os.listdir(out) if f.startswith('griglia')))
    print('ESITO:', 'OK' if ok else 'DA CONTROLLARE')


if __name__ == '__main__':
    main()
