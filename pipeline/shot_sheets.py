# Uso: python3 shot_sheets.py video.mp4 cartella_out tagli.json  — un fotogramma per inquadratura (all'80% della durata, quando tutte le scritte sono entrate) -> fogli 4x3 leggibili
import json, subprocess, sys
from PIL import Image, ImageDraw
V, OUT = sys.argv[1], sys.argv[2]
c = json.load(open(sys.argv[3])); T = sorted(set([0.0] + c['tagli'])) + [float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',V],capture_output=True,text=True).stdout)]
pts = [round(a + 0.8 * (b - a), 2) for a, b in zip(T[:-1], T[1:]) if b - a > 0.2] + [T[-1] - 0.8]
import os; os.makedirs(OUT, exist_ok=True)
fr = []
for t in pts:
    f = f'{OUT}/f_{t:07.2f}.png'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(t), '-i', V, '-frames:v', '1', '-vf', 'scale=480:-1', f]); fr.append((t, f))
for k in range(0, len(fr), 12):
    S = Image.new('RGB', (480 * 4, 853 * 3), 'black'); d = ImageDraw.Draw(S)
    for j, (t, f) in enumerate(fr[k:k + 12]):
        x, y = (j % 4) * 480, (j // 4) * 853; S.paste(Image.open(f), (x, y)); d.rectangle((x, y, x + 120, y + 26), fill='black'); d.text((x + 6, y + 6), f'{int(t // 60)}:{t % 60:05.2f}', fill='yellow')
    S.save(f'{OUT}/sheet_{k // 12 + 1}.jpg', quality=82)
print(len(pts), 'inquadrature,', (len(fr) + 11) // 12, 'fogli')
