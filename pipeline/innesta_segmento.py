# Innesta nella voce finale un tratto preso da un'altra versione della stessa voce (es. una parola venuta meglio),
# tagliando SOLO dentro silenzi veri misurati sul segnale (chiusure delle occlusive o pause), mai sui tempi di Whisper
# (sbagliano di 50-150 ms: con quelli la v8 aveva perso la vocale di "più" e ripeteva una "a-" prima di "anche").
# La durata totale resta identica: la differenza di lunghezza va nella pausa finale (silenzio), così video e
# sottotitoli dopo l'innesto restano allineati.
# Uso: python3 innesta_segmento.py <voce.wav> <donatrice.wav> <uscita.wav> a8,b8 a7,b7 c8,d8 c7,d7
#   a8,b8 = finestra (s) dove cercare il silenzio d'inizio nella voce;  a7,b7 = idem nella donatrice
#   c8,d8 = finestra del silenzio di fine nella voce;                    c7,d7 = idem nella donatrice
import sys, numpy as np, soundfile as sf

def quiet(v, sr, a, b, h=0.005):
    """centro della finestra di 10 ms più silenziosa (passo 5 ms) tra a e b"""
    n = int(0.010 * sr); st = int(h * sr)
    ks = range(int(a * sr), int(b * sr) - n, st)
    e = [np.mean(v[k:k + n] ** 2) for k in ks]
    k = list(ks)[int(np.argmin(e))]
    return (k + n // 2), 10 * np.log10(min(e) + 1e-12)

def main():
    voce, don, out = sys.argv[1:4]
    a8, b8 = map(float, sys.argv[4].split(',')); a7, b7 = map(float, sys.argv[5].split(','))
    c8, d8 = map(float, sys.argv[6].split(',')); c7, d7 = map(float, sys.argv[7].split(','))
    v8, sr = sf.read(voce); v7, sr7 = sf.read(don); assert sr == sr7 and v8.ndim == 1 and v7.ndim == 1
    s8, e_s8 = quiet(v8, sr, a8, b8); s7, e_s7 = quiet(v7, sr, a7, b7)
    f8, e_f8 = quiet(v8, sr, c8, d8); f7, e_f7 = quiet(v7, sr, c7, d7)
    for nome, e in (('inizio voce', e_s8), ('inizio donatrice', e_s7), ('fine voce', e_f8), ('fine donatrice', e_f7)):
        print(f'{nome}: {e:.0f} dB'); assert e < -38, f'{nome}: il punto di taglio non è un silenzio ({e:.0f} dB)'
    seg7 = v7[s7:f7].copy(); n8 = f8 - s8
    seg7 *= np.sqrt(np.mean(v8[s8:f8] ** 2)) / np.sqrt(np.mean(seg7 ** 2) + 1e-12)   # stesso livello del tratto sostituito
    diff = n8 - len(seg7)
    if diff > 0:   # donatrice più corta: allungo la pausa finale con il silenzio della voce subito prima della ripresa
        z = np.concatenate([seg7, v8[f8 - diff:f8]])
    else:          # donatrice più lunga: accorcio la sua pausa finale (deve essere silenzio)
        tail = seg7[len(seg7) + diff:]
        assert 10 * np.log10(np.mean(tail ** 2) + 1e-12) < -38, 'la donatrice è più lunga e la coda non è silenzio'
        z = seg7[:n8].copy()
    x = int(0.010 * sr); r = np.linspace(0, 1, x)
    z[:x] = v8[s8:s8 + x] * (1 - r) + z[:x] * r                 # dissolvenze di 10 ms dentro il silenzio
    z[-x:] = z[-x:] * (1 - r) + v8[f8 - x:f8] * r
    o = v8.copy(); o[s8:f8] = z
    sf.write(out, o.astype(np.float32), sr, subtype='FLOAT')
    print(f'innesto voce {s8/sr:.3f}-{f8/sr:.3f} s <- donatrice {s7/sr:.3f}-{f7/sr:.3f} s, pausa finale {diff/sr*1000:+.0f} ms, '
          f'durata invariata: {len(o) == len(v8)}')
    print(f'MAPPA tempi donatrice -> voce: t_voce = t_don {s8/sr - s7/sr:+.4f}  (valida tra {s8/sr:.3f} e {f8/sr:.3f})')

if __name__ == '__main__':
    main()
