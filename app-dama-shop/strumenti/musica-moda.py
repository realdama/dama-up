#!/usr/bin/env python3
"""I love Bags: quattro brani pop da sfilata, scritti e suonati da questo programma (nessun campione, nessuna canzone di altri).
   python3 musica-moda.py <cartella> [passerella vetrina aperitivo copertina]   ->  <nome>.wav, da codificare in AAC. Proprieta' di Dama Group."""
import sys, os
from functools import lru_cache
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, lfilter, firwin2, resample_poly
from scipy.ndimage import maximum_filter1d, uniform_filter1d
SR = 44100
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
f32 = lambda x: np.asarray(x, dtype=np.float32)
def filtro(x, tipo, f, ordine=2): return sosfilt(butter(ordine, f, tipo, fs=SR, output="sos"), x, axis=0)
def rumore(n, seme): return np.random.default_rng(seme).standard_normal(n)
def inviluppo(n, att, tau, sost, durata, ril):
    """attacco, discesa verso il sostegno, rilascio dopo «durata»"""
    t = np.arange(n) / SR; e = np.minimum(1, t / att) * (sost + (1 - sost) * np.exp(-np.maximum(0, t - att) / tau)); d = t > durata; e[d] = e[d] * np.exp(-(t[d] - durata) / ril); return e
def armoniche(f0, n, peso, fase=0.0, maxf=15000):
    """somma di armoniche: f0 = nota (numero o curva), peso(freq K x B, k K x 1, tempo B) = quanto pesa ognuna nel tempo"""
    f = np.broadcast_to(np.asarray(f0, float), (n,)); K = max(1, int(maxf / f.max())); k = np.arange(1, K + 1)[:, None]; fi = 2 * np.pi * np.cumsum(f) / SR + fase
    P = 128; tb = np.arange(0, n + P, P) / SR; fb = f[np.minimum(n - 1, (tb * SR).astype(int))]; a = peso(k * fb[None, :], k, tb); pos = np.arange(n) / P; i = pos.astype(int); q = f32(pos - i); out = np.zeros(n, np.float32)
    for j in range(K):
        w = a[j]
        if w.max() < 1e-4: continue
        out += f32(np.sin((j + 1) * fi + j * 0.7)) * f32(w[i] * (1 - q) + w[i + 1] * q)
    return out
def bassa(fc, ordine=4): return lambda f: 1 / np.sqrt(1 + (f / fc) ** ordine)

# ---------------- strumenti ----------------
@lru_cache(None)
def supersega(m, dur, alto, basso, tau, att, sost, voci, larg, seme):
    n = int((dur + 0.5) * SR); r = np.random.default_rng(seme + m); out = np.zeros((n, 2), np.float32)
    for v in range(voci):
        d = (v - (voci - 1) / 2) / max(1, (voci - 1) / 2); x = armoniche(hz(m + d * larg / 100), n, lambda f, k, t: bassa(basso + (alto - basso) * np.exp(-t / tau))(f) / k, r.uniform(0, 6.28)); p = 0.5 + 0.42 * (d if v % 2 else -d); out[:, 0] += x * np.cos(p * np.pi / 2); out[:, 1] += x * np.sin(p * np.pi / 2)
    return out * f32(inviluppo(n, att, tau * 1.6, sost, dur * 0.9, 0.07))[:, None] / np.sqrt(voci)
@lru_cache(None)
def piano(m, dur, forza):
    n = int((dur + 0.45) * SR); out = np.zeros((n, 2), np.float32)
    for lato, det in ((0, -3), (1, 3)):
        x = armoniche(hz(m + det / 100), n, lambda f, k, t: k ** -(1.35 - 0.45 * forza) * np.exp(-t * (1.6 + 0.9 * k)) * (1 + 0.5 * (k == 2)), lato, 11000); out[:, lato] += x * 0.9; out[:, 1 - lato] += x * 0.35
    c = filtro(rumore(n, m), "bandpass", [1800, 5200]) * np.exp(-np.arange(n) / SR / 0.006) * 0.25; return (out + f32(c)[:, None]) * f32(inviluppo(n, 0.002, 0.5, 0.35, dur * 0.92, 0.06))[:, None]
@lru_cache(None)
def corda(m, dur, seme):
    """chitarra funky: corda pizzicata e stoppata"""
    N = int(SR / hz(m)); n = int((dur + 0.12) * SR); e = np.zeros(n); e[:N] = filtro(rumore(N + 200, seme + m), "lowpass", 7000)[200:200 + N]; a = np.zeros(N + 2); a[0] = 1; g = 0.985; a[N] = -g * 0.55; a[N + 1] = -g * 0.45
    return f32(lfilter([1], a, e) * inviluppo(n, 0.001, 0.12, 0.25, dur, 0.02))
VOC = {"a": (860, 1420, 2900, 3900), "o": (520, 960, 2800, 3700), "e": (560, 2050, 2900, 4000), "i": (330, 2550, 3250, 4100), "u": (360, 820, 2650, 3600)}
@lru_cache(None)
def voce(m, dur, v1, v2, seme):
    """una voce fatta di armoniche che passano dalle forme della bocca: tre prese sovrapposte"""
    n = int((dur + 0.35) * SR); t = np.arange(n) / SR; out = np.zeros((n, 2), np.float32); env = f32(inviluppo(n, 0.016, 0.16, 0.62, dur * 0.88, 0.055))
    for v in range(3):
        r = np.random.default_rng(seme * 31 + v); deriva = np.interp(t, np.linspace(0, t[-1], 12), r.normal(0, 0.05, 12)); vib = np.sin(2 * np.pi * (5.4 + 0.3 * v) * t + v) * 0.16 * np.clip((t - 0.14) / 0.2, 0, 1); f = hz(m + (v - 1) * 0.07 - 1.5 * np.exp(-t / 0.028) + vib + deriva)
        def peso(fr, k, tb):
            q = np.clip(tb / 0.13, 0, 1); a = 0
            for F1, F2, g, bw in zip(VOC[v1], VOC[v2], (1, 0.62, 0.3, 0.2), (110, 150, 230, 320)): F = F1 * (1 - q) + F2 * q; a = a + g / (1 + ((fr - F) / bw) ** 2)
            return a * k ** -0.45
        x = armoniche(f, n, peso, v * 2.1, 9000); s = int(0.007 * v * SR); x = np.concatenate([np.zeros(s, np.float32), x])[:n]; p = (0.5, 0.18, 0.82)[v]; out[:, 0] += x * np.cos(p * np.pi / 2); out[:, 1] += x * np.sin(p * np.pi / 2)
    fiato = filtro(rumore(n, seme), "bandpass", [1500, 6500]) * np.exp(-t / 0.035) * 0.1; return (out * 0.55 + f32(fiato)[:, None]) * env[:, None]
@lru_cache(None)
def fischio(m, dur):
    n = int((dur + 0.3) * SR); t = np.arange(n) / SR; f = hz(m - 0.8 * np.exp(-t / 0.025) + 0.14 * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - 0.12) / 0.2, 0, 1)); x = armoniche(f, n, lambda fr, k, tb: np.where(k == 1, 1, np.where(k == 2, 0.35, np.where(k == 3, 0.18, 0.05 / k))) * np.ones_like(fr), 0, 9000) + f32(filtro(rumore(n, m), "bandpass", [2500, 6000]) * 0.03); x = x * f32(inviluppo(n, 0.022, 0.3, 0.75, dur * 0.9, 0.06)); return np.stack([x, x], 1)
@lru_cache(None)
def marimba(m, forza):
    n = int(0.75 * SR); t = np.arange(n) / SR; f = hz(m); x = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.2) + 0.34 * forza * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t / 0.05) + 0.14 * forza * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t / 0.018); x += filtro(rumore(n, m), "bandpass", [900, 3000]) * np.exp(-t / 0.004) * 0.3; x = f32(x * np.minimum(1, t / 0.0015)); return np.stack([x, x], 1)
@lru_cache(None)
def campana(m):
    n = int(0.9 * SR); t = np.arange(n) / SR; f = hz(m); x = np.sin(2 * np.pi * f * t + 2.2 * np.exp(-t / 0.09) * np.sin(2 * np.pi * f * 2.005 * t)) * np.exp(-t / 0.24) + 0.25 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t / 0.05); x = f32(x * np.minimum(1, t / 0.002)); return np.stack([x, x], 1)
@lru_cache(None)
def bassista(m, dur, tipo):
    n = int((dur + 0.15) * SR); t = np.arange(n) / SR; alto, giu, tau = {"house": (1900, 420, 0.07), "disco": (2600, 600, 0.06), "tondo": (900, 300, 0.12)}[tipo]; x = armoniche(hz(m), n, lambda f, k, tb: bassa(giu + (alto - giu) * np.exp(-tb / tau), 5)(f) * k ** -0.85, 0, 7000); x = 0.75 * x + 0.9 * f32(np.sin(2 * np.pi * hz(m) * t)); return f32(np.tanh(1.5 * x * inviluppo(n, 0.004, 0.16, 0.7, dur * 0.93, 0.018)) / 1.3)
# ---- batteria ----
def metallo(n, seme):
    t = np.arange(n) / SR; x = sum(np.sign(np.sin(2 * np.pi * f * 1.62 * t + i)) for i, f in enumerate((205.3, 304.4, 369.6, 522.7, 540.0, 800.0))); return 0.16 * x + 0.35 * rumore(n, seme)
@lru_cache(None)
def pezzo(k):
    if k == "cassa": n = int(0.42 * SR); t = np.arange(n) / SR; f = 49 + 150 * np.exp(-t / 0.018) + 46 * np.exp(-t / 0.07); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.15) * np.minimum(1, (n - np.arange(n)) / 900); x += filtro(rumore(n, 1), "bandpass", [2500, 7000]) * np.exp(-t / 0.0035) * 0.5; return np.tanh(1.9 * x) / 1.25
    if k == "mani": n = int(0.36 * SR); t = np.arange(n) / SR; e = sum(np.where(t >= d, np.exp(-(t - d) / 0.0055), 0) * g for d, g in ((0, 0.7), (0.0105, 0.6), (0.021, 0.8))) + np.where(t >= 0.03, np.exp(-(t - 0.03) / 0.075), 0) * 0.75; return filtro(filtro(rumore(n, 2), "bandpass", [850, 4200]), "highpass", 700) * e * 1.1
    if k == "rullante": n = int(0.3 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * np.cumsum(185 + 90 * np.exp(-t / 0.012)) / SR) * np.exp(-t / 0.07) * 0.7 + filtro(rumore(n, 3), "bandpass", [1500, 9000]) * np.exp(-t / 0.085) * 0.75
    if k == "chiuso": n = int(0.09 * SR); return filtro(metallo(n, 4), "highpass", 7200, 4) * np.exp(-np.arange(n) / SR / 0.017)
    if k == "aperto": n = int(0.34 * SR); return filtro(metallo(n, 5), "highpass", 6800, 4) * np.exp(-np.arange(n) / SR / 0.085)
    if k == "scossa": n = int(0.1 * SR); t = np.arange(n) / SR; return filtro(rumore(n, 6), "bandpass", [4800, 11000]) * np.minimum(1, t / 0.014) * np.exp(-np.maximum(0, t - 0.014) / 0.02)
    if k == "piatto": n = int(2.4 * SR); t = np.arange(n) / SR; return filtro(metallo(n, 7), "highpass", 4200) * np.exp(-t / 0.55) * np.minimum(1, t / 0.002)
    if k == "dita": n = int(0.16 * SR); t = np.arange(n) / SR; return filtro(rumore(n, 8), "bandpass", [1900, 3100]) * (np.exp(-t / 0.004) + 0.5 * np.where(t > 0.012, np.exp(-(t - 0.012) / 0.018), 0)) * 2.4
    if k in ("conga", "conga2"): n = int(0.3 * SR); t = np.arange(n) / SR; f = 205 if k == "conga" else 285; return np.sin(2 * np.pi * np.cumsum(f + 60 * np.exp(-t / 0.01)) / SR) * np.exp(-t / 0.075) + 0.3 * np.sin(2 * np.pi * f * 2.3 * t) * np.exp(-t / 0.02) + filtro(rumore(n, 9), "bandpass", [1200, 4000]) * np.exp(-t / 0.004) * 0.4
    if k.startswith("tom"): n = int(0.4 * SR); t = np.arange(n) / SR; f = {"tom1": 190, "tom2": 150, "tom3": 112}[k]; return np.sin(2 * np.pi * np.cumsum(f + f * 0.7 * np.exp(-t / 0.02)) / SR) * np.exp(-t / 0.13) * 0.9
    raise KeyError(k)

# ---------------- i brani: accordi, ritornelli scritti a mano, ritmi ----------------
def frase(t):
    """«E5:3a D5:2o .:3» -> [(passo, durata, midi, vocale)]: lunghezze in sedicesimi, il punto è pausa"""
    o, p, N = [], 0, {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
    for x in t.split():
        if x == "|": assert p % 16 == 0, (t, p); continue
        a, b = x.split(":"); L = int("".join(c for c in b if c.isdigit())); w = b.lstrip("0123456789") or "a"
        if a != ".": o.append((p, L, N[a[0]] + (1 if "#" in a else -1 if "b" in a else 0) + 12 * (int(a[-1]) + 1), w))
        p += L
    return o
BRANI = {
    "passerella": dict(bpm=122, swing=0.5, acc=[(45, (57, 60, 64, 67, 71)), (41, (57, 60, 64, 65, 72)), (48, (55, 59, 64, 67, 74)), (43, (55, 59, 62, 67, 69))], ponte=[(41, (57, 60, 65, 69)), (43, (55, 59, 62, 67)), (45, (57, 60, 64, 69)), (40, (55, 59, 64, 71))],
        canto="E5:3a E5:3a D5:2o C5:3o A4:2a C5:3a | C5:3o C5:3o A4:2a .:3 C5:2e D5:3e | G5:3a G5:3a E5:2e D5:3o E5:2e G5:3a | D5:3o D5:3o B4:2a .:3 D5:2e E5:3e | A5:3a G5:3a E5:2e D5:3o E5:2e G5:3a | F5:3e E5:3e C5:2o .:3 C5:2e D5:3e | G5:3a G5:3a E5:2e D5:3o C5:2o E5:3a | D5:4o B4:4o D5:4e .:4 |",
        colpi=((0, 2, 1), (3, 2, .82), (6, 2, .95), (10, 2, .9), (13, 2, .78)), strofa=((0, 3, .9), (6, 2, .8), (11, 3, .85)), bassi=((2, 2, 0), (6, 2, 0), (10, 2, 0), (13, 1, 12), (14, 2, 0)), bt="house", mano="piano", solo="voce", batt="house", arpa=0),
    "vetrina": dict(bpm=116, swing=0.53, acc=[(45, (55, 60, 64, 71)), (38, (54, 60, 64, 69)), (43, (54, 59, 62, 69)), (48, (55, 59, 64, 67))], ponte=[(40, (55, 59, 62, 66)), (45, (55, 60, 64, 67)), (47, (54, 57, 62, 66)), (38, (54, 57, 60, 64))],
        canto="E5:2 G5:2 A5:4 G5:2 E5:3 D5:3 | F#5:4 E5:2 D5:2 .:2 C5:3 D5:3 | B4:2 D5:2 G5:4 F#5:2 D5:3 B4:3 | E5:4 D5:2 B4:2 .:2 G4:3 B4:3 | E5:2 G5:2 A5:4 B5:2 A5:3 G5:3 | F#5:4 A5:2 F#5:2 .:2 D5:3 E5:3 | G5:6 F#5:2 D5:4 B4:4 | C5:4 B4:4 G4:4 .:4 |",
        colpi=((2, 1, .95), (4, 1, .45), (6, 1, 1), (7, 1, .5), (10, 1, .95), (12, 1, .45), (14, 1, 1), (15, 1, .55)), strofa=((2, 1, .8), (6, 1, .9), (7, 1, .45), (10, 1, .8), (14, 1, .9)), bassi=((0, 2, 0), (2, 2, 12), (4, 2, 0), (6, 2, 12), (8, 2, 0), (10, 2, 12), (12, 2, 0), (14, 1, 12), (15, 1, 7)), bt="disco", mano="chitarra", solo="archi", batt="disco", arpa=0),
    "aperitivo": dict(bpm=104, swing=0.52, acc=[(43, (55, 59, 62, 66)), (45, (57, 61, 64, 69)), (47, (57, 59, 62, 66)), (42, (54, 57, 61, 64))], ponte=[(40, (55, 59, 62, 64)), (43, (55, 59, 62, 66)), (47, (54, 59, 62, 66)), (45, (57, 61, 64, 69))],
        canto="D5:3 F#5:3 A5:2 F#5:3 D5:2 F#5:3 | E5:3 A5:3 E5:2 .:3 C#5:2 E5:3 | D5:3 F#5:3 B5:2 A5:3 F#5:2 D5:3 | C#5:3 E5:3 F#5:2 .:3 E5:2 C#5:3 | D5:3 F#5:3 A5:2 B5:3 A5:2 F#5:3 | E5:3 A5:3 C#6:2 B5:3 A5:2 E5:3 | F#5:3 F#5:3 D5:2 B4:3 D5:2 F#5:3 | E5:4 C#5:4 A4:4 .:4 |",
        colpi=((0, 3, 1), (3, 3, .8), (6, 2, .9), (11, 3, .8)), strofa=((0, 5, .9), (6, 4, .75), (11, 4, .8)), bassi=((0, 3, 0), (3, 3, 0), (6, 2, 12), (10, 3, 7), (14, 2, 0)), bt="tondo", mano="piano", solo="marimba", batt="isola", arpa=0),
    "copertina": dict(bpm=126, swing=0.5, acc=[(42, (57, 61, 64, 66)), (38, (57, 62, 64, 66)), (45, (57, 61, 64, 69)), (40, (56, 59, 64, 66))], ponte=[(38, (57, 62, 66, 69)), (40, (56, 59, 64, 68)), (42, (57, 61, 66, 69)), (42, (57, 61, 64, 69))],
        canto="A5:2e A5:2e F#5:4o .:2 E5:2e F#5:4a | A5:2e A5:2e B5:4o A5:2e F#5:2e E5:4o | C#5:2e E5:2e A5:4a .:2 G#5:2e A5:4a | B5:3o A5:3a G#5:2e E5:4e .:4 | A5:2e A5:2e F#5:4o .:2 E5:2e F#5:4a | A5:2e A5:2e B5:4o C#6:4a B5:4o | A5:3a A5:3a E5:2e C#5:4o E5:4e | G#5:4o F#5:4o E5:4e .:4 |",
        colpi=((0, 2, 1), (3, 3, .85), (6, 2, .9), (8, 2, .95), (11, 3, .85), (14, 2, .9)), strofa=((0, 2, .9), (3, 2, .75), (6, 2, .85), (10, 2, .8)), bassi=tuple((s, 2, 0) for s in (0, 2, 4, 6, 8, 10, 12)) + ((14, 2, 12),), bt="house", mano="sega", solo="voce", batt="house", arpa=1),
}
FORMA = [("apre", 4), ("rit", 8), ("strofa", 8), ("sale", 4), ("rit", 16), ("ponte", 8), ("sale", 4), ("rit", 16), ("fine", 2)]

def suona(nome, forma=FORMA):
    S = BRANI[nome]; ott = 30 / S["bpm"]; battuta = 8 * ott; quante = sum(n for _, n in forma); n = int((quante * battuta + 3.2) * SR)
    bus = {k: np.zeros((n, 2), np.float32) for k in ("cassa", "batt", "basso", "mano", "pad", "solo", "extra", "sala", "eco")}; pompa = np.ones(n, np.float32); mel = frase(S["canto"]); G = np.random.default_rng(5)
    def quando(b, s): return b * battuta + (s // 2) * ott + (ott * S["swing"] if s % 2 else 0)
    def metti(dove, x, t, v=1.0, pan=0.0, sala=0.0, eco=0.0):
        i = int(t * SR); x = x if x.ndim == 2 else np.stack([x * np.sqrt((1 - pan) / 2) * 1.414, x * np.sqrt((1 + pan) / 2) * 1.414], 1); m = min(len(x), n - i)
        if m <= 0: return
        y = f32(x[:m]) * v; bus[dove][i:i + m] += y
        if sala: bus["sala"][i:i + m] += y * sala
        if eco: bus["eco"][i:i + m] += y * eco
    def colpo(k, t, v, pan=0.0, sala=0.0): metti("cassa" if k == "cassa" else "batt", pezzo(k), t, v * (1 + G.normal(0, 0.03)), pan, sala)
    def cassa(t, v=1.0):
        colpo("cassa", t, 0.86 * v); i = int(t * SR); L = int(0.34 * SR); m = min(L, n - i); x = np.arange(L) / SR; pompa[i:i + m] = np.minimum(pompa[i:i + m], f32(1 - 0.78 * v * np.minimum(1, x / 0.004) * np.exp(-np.maximum(0, x - 0.03) / 0.085))[:m])
    def accordo(t, acc, d, v, luce, alto):
        note = acc[1] + ((acc[1][1] + 12, acc[1][2] + 12) if alto else ())
        for i, m in enumerate(note):
            g = v * (0.9 if i < len(acc[1]) else 0.6)
            if S["mano"] == "piano": metti("mano", piano(m, d, round(0.35 + 0.6 * luce, 2)), t, 0.15 * g, sala=0.22); metti("mano", supersega(m, d, 1400 + 5200 * luce, 500, 0.09, 0.003, 0.22, 5, 13, 3), t, 0.062 * g, sala=0.3)
            elif S["mano"] == "sega": metti("mano", supersega(m, d, 1600 + 4600 * luce, 750, 0.14, 0.003, 0.4, 7, 17, 4), t, 0.11 * g, sala=0.3)
            else: metti("mano", corda(m + 12, d * 0.8, 2), t + 0.006 * i, 0.3 * g, pan=-0.45, sala=0.12); metti("mano", corda(m + 12, d * 0.8, 9), t + 0.006 * i + 0.011, 0.26 * g, pan=0.5, sala=0.12)
    b = 0
    for q, (z, N) in enumerate(forma):
        grande = z == "rit" and N == 16
        for i in range(N):
            acc = (S["ponte"] if z == "ponte" or (z == "sale" and q < 5) else S["acc"])[i % 4]; ult = i == N - 1; T = lambda s: quando(b, s); passo = ott / 2
            if z == "fine":
                if i == 0:
                    a0 = S["acc"][0]; accordo(T(0), a0, 1.2, 1.1, 1, True); metti("basso", bassista(a0[0] - (12 if a0[0] > 45 else 0), 1.6, S["bt"]), T(0), 0.5); cassa(T(0)); colpo("piatto", T(0), 0.28, sala=0.2); metti("batt", pezzo("mani"), T(0), 0.4, sala=0.3)
                    for j, m in enumerate(a0[1]): metti("extra", campana(m + 24), T(0) + j * 0.09, 0.12, sala=0.5, eco=0.4)
                b += 1; continue
            luce = {"apre": 0.35 + 0.16 * i, "rit": 1.0, "strofa": 0.5, "sale": 0.25 + 0.24 * i, "ponte": 0.45}[z]
            if i == 0 and z in ("rit", "strofa", "ponte"): colpo("piatto", T(0), 0.3 if z == "rit" else 0.15, sala=0.25)
            # cassa
            if z in ("apre", "rit", "strofa") or (z == "sale" and i < 2):
                if S["batt"] == "isola":
                    for s, v in ((0, 1), (3, .0), (6, .7), (8, .9), (11, .6)) if z != "apre" else ((0, 1), (8, .9)):
                        if v and not (ult and s >= 12): cassa(T(s), v)
                else:
                    for s in (0, 4, 8, 12):
                        if not (ult and s == 12 and z != "apre"): cassa(T(s), 0.85 if z == "apre" and i == 0 else 1)
            # mani, piatti, percussioni
            if z == "rit" or z == "strofa" or (z == "apre" and i >= 1):
                for s in (4, 12): colpo("mani" if S["batt"] != "isola" else "dita", T(s), 0.42 if z == "rit" else 0.3, sala=0.22)
                if S["batt"] == "disco": [colpo("rullante", T(s), 0.3, sala=0.12) for s in (4, 12)]
                for s in (2, 6, 10, 14): colpo("aperto", T(s), (0.2 if S["batt"] != "isola" else 0.09) * (1 if z == "rit" else 0.7), pan=0.12)
                for s in range(0, 16): colpo("chiuso" if s % 2 == 0 else "scossa", T(s), (0.1 if s % 4 == 0 else 0.07) if s % 2 == 0 else (0.16 if z == "rit" else 0.09) * (1 if s % 4 == 3 else 0.7), pan=-0.2 if s % 2 else 0.25)
            if S["batt"] == "isola" and z != "sale":
                for s, k, v in ((3, "conga2", .2), (6, "conga", .24), (7, "conga2", .13), (11, "conga2", .2), (14, "conga", .24), (15, "conga", .14)): colpo(k, T(s), v, pan=0.35 if k == "conga" else -0.3, sala=0.15)
            if z == "ponte":
                for s in (4, 12): colpo("dita", T(s), 0.3, sala=0.4)
                for s in range(0, 16, 2): colpo("scossa", T(s), 0.1, pan=0.2)
            if z == "sale":
                ogni = (4, 4, 2, 1)[i]
                for s in range(0, 14 if ult else 16, ogni): colpo("rullante" if i > 1 else "mani", T(s), 0.14 + 0.2 * ((i + s / 16) / 4) ** 1.4, sala=0.25)
            if ult and q + 1 < len(forma) and forma[q + 1][0] in ("rit", "ponte"):
                L = round(battuta * (0.5 if z != "sale" else 0.75), 3); r = pezzo("piatto")[:int(L * SR)][::-1] * np.linspace(0, 1, int(L * SR)) ** 2; metti("extra", r, (b + 1) * battuta - L, 0.13 if forma[q + 1][0] == "rit" else 0.08, sala=0.3)
            if ult and z == "rit" and S["batt"] != "isola": [colpo(k, T(s), 0.34, pan=p) for s, k, p in ((12, "tom1", -.3), (13, "tom1", -.1), (14, "tom2", .1), (15, "tom3", .3))]
            # basso
            if z in ("rit", "strofa") or (z == "sale" and i < 3) or (z == "ponte" and i >= 4) or (z == "apre" and i >= 2):
                for s, l, x in S["bassi"]:
                    if ult and s >= 12 and z != "ponte": continue
                    r = acc[0] - (12 if acc[0] > 45 else 0); metti("basso", bassista(r + x, round(l * passo * 0.9, 4), S["bt"]), T(s), 0.44 if z != "ponte" else 0.3)
            # accordi
            if z == "ponte": accordo(T(0), acc, 3.4 * ott, 0.8, 0.35, False); accordo(T(10), acc, 1.6 * ott, 0.45, 0.3, False)
            else:
                for s, l, v in (S["colpi"] if z in ("rit", "sale", "apre") else S["strofa"]):
                    if not (ult and s >= 13 and z != "apre"): accordo(T(s), acc, round(l * passo * 0.92, 4), v, luce, z == "rit")
            if z in ("rit", "ponte", "sale"):
                for m in acc[1]: metti("pad", supersega(m + (12 if z == "rit" else 0), round(battuta * 0.97, 3), 2600 if z == "rit" else 1700, 1500, 0.8, 0.12 if z == "rit" else 0.5, 0.9, 5, 16, 11), T(0), 0.036 if z == "rit" else 0.05, sala=0.35)
            # il canto
            if z == "rit":
                for p, l, m, w in mel:
                    if p // 16 != i % 8: continue
                    t = T(p % 16); d = round(l * passo * 0.92, 4)
                    if S["solo"] == "voce": v1 = w[0]; metti("solo", voce(m, d, v1, {"a": "o", "o": "u", "e": "a"}[v1] if l > 2 else v1, p % 5), t, 0.3, sala=0.3, eco=0.3); (grande and i >= 8) and metti("solo", voce(m + 12, d, v1, v1, p % 5 + 7), t, 0.1, sala=0.4, eco=0.3)
                    elif S["solo"] == "archi": [metti("solo", supersega(m + o, d, 5200, 3600, 0.5, 0.03, 0.85, 6, 15, 21), t, g, sala=0.35, eco=0.12) for o, g in ((0, 0.15), (12, 0.06))]; metti("solo", fischio(m + 12, d), t, 0.06 if not (grande and i >= 8) else 0.11, sala=0.35, eco=0.3)
                    else: metti("solo", marimba(m, 1.0), t, 0.42, pan=-0.1, sala=0.22, eco=0.28); metti("solo", marimba(m + 12, 0.6), t, 0.12, sala=0.3, eco=0.3); (grande and i >= 8) and metti("solo", voce(m, d, "o", "a", p % 5), t, 0.15, sala=0.4, eco=0.25)
                    if grande and i >= 8: metti("extra", campana(m + 12), t, 0.055, pan=0.3, sala=0.3, eco=0.3)
            if z == "ponte" or (z == "strofa" and i % 2 == 1):
                for j, s in enumerate((0, 3, 6, 10, 12) if z == "ponte" else (6, 10, 14)): a = acc[1]; metti("extra", campana(a[(j + i) % len(a)] + 12), T(s), 0.1 if z == "ponte" else 0.06, pan=(-.4, .4)[j % 2], sala=0.45, eco=0.45)
            if S["arpa"] and z in ("rit", "sale", "apre", "ponte"):
                for s in range(16): a = acc[1]; k = (0, 1, 2, 3, 2, 1, 3, 2)[s % 8] % len(a); metti("extra", supersega(a[k] + 12, round(passo * 0.8, 4), 1300 + 2600 * luce, 650, 0.05, 0.002, 0.1, 3, 10, 30), T(s), 0.05 if z == "rit" else 0.07, pan=(-.5, .5)[s % 2], sala=0.2, eco=0.18)
            b += 1
    # ---------------- la mescola ----------------
    L = int(2.3 * SR); t = np.arange(L) / SR; ir = np.zeros((L, 2))
    for c in (0, 1):
        for (a, z2), rt in (((180, 900), 0.5), ((900, 4000), 0.42), ((4000, 11000), 0.24)): ir[:, c] += filtro(rumore(L, 100 + c * 10 + int(a)), "bandpass", [a, z2]) * np.exp(-t / rt * 1.9)
    ir *= np.minimum(1, t / 0.018)[:, None]; ir /= np.sqrt((ir ** 2).sum(0)); sala = filtro(bus["sala"], "highpass", 220); sala = np.stack([fftconvolve(sala[:, c], ir[:, c])[:n] for c in (0, 1)], 1)
    e = filtro(filtro(bus["eco"].mean(1), "bandpass", [350, 5200]), "highpass", 300); d = int(1.5 * ott * SR); eco = np.zeros((n, 2))
    for j in range(1, 6): eco[j * d:, j % 2] += e[:n - j * d] * 0.5 ** j * 1.5; eco[j * d:, 1 - j % 2] += e[:n - j * d] * 0.5 ** j * 0.35
    p = pompa[:, None]; lieve = 1 - (1 - p) * 0.4
    x = bus["cassa"] + bus["batt"] * 1.05 + filtro(bus["basso"], "highpass", 36) * (1 - (1 - p) * 0.75) + filtro(bus["mano"], "highpass", 170) * (1 - (1 - p) * 0.8) + filtro(bus["pad"], "highpass", 240) * p + filtro(bus["solo"], "highpass", 200) * lieve * 1.05 + filtro(bus["extra"], "highpass", 300) * lieve + sala * 0.5 * (1 - (1 - p) * 0.7) + eco * 0.55 * lieve
    return x, S

OTT = [(30, 60), (60, 120), (120, 250), (250, 500), (500, 1000), (1000, 2000), (2000, 4000), (4000, 8000), (8000, 16000)]; META = [-10, -5.5, -7.5, -8.5, -10, -11.5, -13.5, -16.5, -20]
def bande(x):
    m = x.mean(1); N = 1 << 14; P = sum(np.abs(np.fft.rfft(m[i:i + N] * np.hanning(N))) ** 2 for i in range(0, len(m) - N, N)); f = np.fft.rfftfreq(N, 1 / SR); tot = P[(f >= 30) & (f < 16000)].sum(); return np.array([10 * np.log10(P[(f >= a) & (f < b)].sum() / tot + 1e-9) for a, b in OTT])
def finitura(x, lufs=-18.0):
    """timbro vicino a quello dei dischi pop, colla leggera, limitatore"""
    d = np.clip((np.array(META) - bande(x)) * 0.75, -7, 9); c = [np.sqrt(a * b) for a, b in OTT]; fr = np.r_[0, 24, c, 18000, SR / 2]; g = np.r_[-30, d[0] - 2, d, d[-1], -12]; h = firwin2(2049, fr, 10 ** (g / 20), fs=SR); x = np.stack([fftconvolve(x[:, i], h, "same") for i in (0, 1)], 1)
    x /= np.abs(x).max(); r = np.sqrt(uniform_filter1d((x ** 2).mean(1), int(0.05 * SR)) + 1e-9); s = np.percentile(r, 70); gc = np.minimum(1, (s / r) ** 0.35); gc = uniform_filter1d(gc, int(0.03 * SR)); x = x * gc[:, None]
    liv = lambda y: loud(y); x *= 10 ** ((lufs - liv(x)) / 20)
    for _ in range(3): # limitatore a guardia avanti, poi si riporta il volume al punto giusto
        pk = np.abs(x).max(1); mas = maximum_filter1d(pk, int(0.006 * SR)); g = np.minimum(1, 0.82 / np.maximum(mas, 1e-9)); g = uniform_filter1d(g, int(0.005 * SR)); x = x * g[:, None]; x *= 10 ** ((lufs - liv(x)) / 20)
    return np.clip(x, -0.89, 0.89)
def loud(x):
    y = x * 1.0; w = sosfilt([[1.53512485958697, -2.69169618940638, 1.19839281085285, 1, -1.69065929318241, 0.73248077421585], [1, -2, 1, 1, -1.99004745483398, 0.99007225036621]], y, axis=0); N = int(0.4 * SR); e = (w ** 2).sum(1); q = np.add.reduceat(e, np.arange(0, len(e) - N, N // 4))[:-1]; q = np.convolve(q, np.ones(4), "valid") / N; l = -0.691 + 10 * np.log10(q + 1e-12); a = q[l > -70]; s = -0.691 + 10 * np.log10(a.mean()) - 10; return -0.691 + 10 * np.log10(q[l > s].mean())
if __name__ == "__main__":
    import scipy.io.wavfile as w, time
    dove, nomi = sys.argv[1], sys.argv[2:] or list(BRANI); os.makedirs(dove, exist_ok=True)
    for k in nomi:
        t0 = time.time(); x, S = suona(k); prima = bande(x); x = finitura(x); w.write(os.path.join(dove, k + ".wav"), SR, x.astype(np.float32)); print(k, "%.0f s di musica in %.0f s" % (len(x) / SR, time.time() - t0), "LUFS %.1f picco %.2f" % (loud(x), np.abs(x).max()), "timbro prima", np.round(prima, 0).astype(int), "dopo", np.round(bande(x), 0).astype(int), flush=True)
