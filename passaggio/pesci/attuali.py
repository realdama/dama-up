# foto già nel catalogo: ritrova la foto giusta dell'osservazione (confronto con la miniatura) per averla grande
import json,re,io,time,urllib.request,urllib.parse,numpy as np,concurrent.futures as CF
from PIL import Image
P='/tmp/claude-0/s/866451060960/scratchpad/app/trade/app-dama-sea-trade/public/'
src=open('correggi.py').read(); a=src.index("UA={"); b=src.index("T=json.load(open('dati/taxa.json'))"); exec(src[a:b])
C=[json.loads(l.strip().rstrip(',')) for l in open(P+'js/catalogo.js') if re.match(r'^\s*\["[a-z-]+", "',l)]
C=[c for c in C if len(c)>8]; ids=[c[8] for c in C]; print(len(C))
R={}
for i in range(0,len(ids),30):
    for r in api('observations',id=','.join(map(str,ids[i:i+30])),per_page=30)['results']: R[r['id']]=r
def fig(im): return np.asarray(im.convert('L').resize((24,18)),np.float32)
def una(c):
    r=R.get(c[8]); 
    if not r: return c[0],None
    t=Image.open(P+f'pesci/{c[0]}.webp'); tv=fig(t); tv=(tv-tv.mean())/tv.std(); best=None
    for p in r['photos']:
        if p.get('license_code') not in('cc0','cc-by','cc-by-sa'): continue
        try: im=Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(p['url'].replace('square','medium'),headers=UA),timeout=30).read())).convert('RGB')
        except Exception: continue
        w,h=im.size; m=-1
        for z in (1,.85,.7,.55):
            cw=min(w,h*4/3)*z; ch=cw*3/4
            for gx in (0,.25,.5,.75,1):
                for gy in (0,.25,.5,.75,1):
                    x=(w-cw)*gx; y=(h-ch)*gy; v=fig(im.crop((int(x),int(y),int(x+cw),int(y+ch)))); v=(v-v.mean())/(v.std()+1e-6); s=float((v*tv).mean())
                    if s>m: m=s
        if best is None or m>best[0]: best=(m,p['id'],p['license_code'],p.get('attribution',''),(p.get('original_dimensions') or {}).get('width'),(p.get('original_dimensions') or {}).get('height'),p['url'].replace('square','medium'))
    return c[0],best and [round(best[0],3),*best[1:],c[8]]
with CF.ThreadPoolExecutor(10) as ex: O=dict(ex.map(una,C))
json.dump(O,open('dati/attuali.json','w'),ensure_ascii=False)
print('sicure',sum(1 for v in O.values() if v and v[0]>.8)); print([(k,v and v[0]) for k,v in O.items() if not v or v[0]<=.8])
