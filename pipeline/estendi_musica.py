# Allunga un brano ripetendo un blocco di N battute (64 colpi = 16 battute) nella parte centrale, con tagli sul battito:
# il fraseggio resta intatto e il finale originale del brano resta in fondo (da far cadere sul logo).
# Uso: python3 estendi_musica.py <brano.mp3> <uscita.wav> <inizio_blocco_s> <colpi_per_blocco> <ripetizioni>
import sys, numpy as np, soundfile as sf, librosa

src, out, t0, nb, rep = sys.argv[1], sys.argv[2], float(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5])
y, sr = librosa.load(src, sr=48000, mono=False); y = y.T
m22 = librosa.resample(librosa.to_mono(y.T), orig_sr=48000, target_sr=22050)
_, beats = librosa.beat.beat_track(y=m22, sr=22050, units='time')
i = int(np.argmin(np.abs(beats - t0))); a, b = beats[i], beats[i + nb]
A, B = int(a * 48000), int(b * 48000)
F = librosa.feature.chroma_cqt(y=m22, sr=22050, hop_length=512); fps = 22050 / 512
fa, fb = F[:, int(a * fps):int(a * fps) + int(4 * fps)].flatten(), F[:, int(b * fps):int(b * fps) + int(4 * fps)].flatten()
sim = float(np.dot(fa, fb) / (np.linalg.norm(fa) * np.linalg.norm(fb) + 1e-9))
x = int(0.06 * 48000); r = np.linspace(0, 1, x)[:, None]
blk = y[A:B]
parts = [y[:B - x]]
for _ in range(rep):
    parts += [y[B - x:B] * (1 - r) + y[A - x:A] * r, y[A:B - x]]
parts += [y[B - x:B] * (1 - r) + y[A - x:A] * r if False else y[B - x:B], y[B:]]
z = np.concatenate(parts)
sf.write(out, z.astype(np.float32), 48000, subtype='FLOAT')
print(f'blocco {a:.2f}-{b:.2f} s ({b - a:.2f} s, somiglianza attacchi {sim:.2f}) ripetuto {rep} volte: +{rep * (b - a):.2f} s, durata {len(z) / 48000:.2f} s')
