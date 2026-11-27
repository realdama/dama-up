# Video stock Pexels (licenza gratuita, uso commerciale, senza crediti) senza API: gli ID si trovano con la ricerca web
# (pexels.com/video/...-ID/) e i file diretti hanno nomi standard su videos.pexels.com (host da aprire nella rete).
# Uso: python3 stock_pexels.py ID1 ID2 ... -> pex.json con tutte le risoluzioni + anteprima piccola prev_ID.mp4
# Trova i file diretti dei video Pexels (nomi standard) e scarica un'anteprima piccola per ogni ID
import sys, json, subprocess, concurrent.futures as cf, os
ids = sys.argv[1:]
RES = [('uhd',3840,2160),('uhd',2560,1440),('hd',1920,1080),('hd',1280,720),('sd',960,540),('sd',640,360),
       ('uhd',2160,3840),('uhd',1440,2560),('hd',1080,1920),('hd',720,1280),('sd',540,960),('sd',360,640)]
FPS = [24,25,30,50,60]
def head(u):
    r = subprocess.run(['curl','-s','-o','/dev/null','-I','-w','%{http_code}','-m','10',u],capture_output=True,text=True)
    return u if r.stdout.strip()=='200' else None
out = json.load(open('pex.json')) if os.path.exists('pex.json') else {}
jobs = {}
with cf.ThreadPoolExecutor(48) as ex:
    for i in ids:
        if i in out: continue
        for q,w,h in RES:
            for f in FPS:
                u=f'https://videos.pexels.com/video-files/{i}/{i}-{q}_{w}_{h}_{f}fps.mp4'
                jobs[ex.submit(head,u)]=(i,w,h,f,u)
    for fu in cf.as_completed(jobs):
        i,w,h,f,u=jobs[fu]
        if fu.result(): out.setdefault(i,[]).append([w,h,f,u])
for i in ids:
    if i not in out: out[i]=[]
json.dump(out,open('pex.json','w'),indent=1)
for i in ids:
    fl=sorted(out[i],key=lambda x:x[0]*x[1])
    print(i, [(w,h,f) for w,h,f,_ in fl])
    if fl and not os.path.exists(f'prev_{i}.mp4'):
        subprocess.run(['curl','-s','-m','120','-o',f'prev_{i}.mp4',fl[0][3]])
