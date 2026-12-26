import json,os,io,re,urllib.request,concurrent.futures as CF,numpy as np,cv2
from PIL import Image
UA={'User-Agent':'enciclopedia-pesci/1.0'}; R='../passa/pesci'; os.makedirs(R+'/foto',exist_ok=True); os.makedirs(R+'/carte',exist_ok=True); os.makedirs('grandi',exist_ok=True)
J=lambda f:json.load(open(f))
prima=J('provini/scelte-prima.json'); f0,f1,f2=J('provini/scelte-0.json'),J('provini/scelte-1.json'),J('provini/scelte-2.json'); vivi=J('provini/scelte-vivi.json'); a,b,c=J('provini/scelte-cat0.json'),J('provini/scelte-cat1.json'),J('provini/scelte-cat2.json'); V=J('provini/vivi-oss.json'); att=J('dati/attuali.json')
def idf(k,t):
    n=int(re.sub(r'^\D','',t)) if t[0].isalpha() else int(t[1:])
    s={'S':lambda:prima if k!='corvina' else c,'V':lambda:{k:vivi['vivo-'+k]},'W':lambda:vivi,'0':lambda:f0,'1':lambda:f1,'2':lambda:f2,'a':lambda:a,'b':lambda:b,'c':lambda:c}[t[0]]()
    return s[k][n]
def info(k,p):
    for L in (V.get(k,[]),J(f'dati/oss/{k}.json'),J(f'dati/oss-prima-{k}.json') if os.path.exists(f'dati/oss-prima-{k}.json') else []):
        for x in L:
            if x['p']==p: return x
    raise KeyError((k,p))
def autore(s):
    s=re.sub(r'^\(c\)\s*','',s or '').strip(); s=re.split(r', (some|no|all) rights reserved',s)[0].strip(); return s if s and s.lower()!='no rights reserved' else ''
VECCHIE='/tmp/claude-0/s/866451060960/scratchpad/app/trade/app-dama-sea-trade/public/pesci/'
LI={'cc0':'CC0','cc-by':'CC BY','cc-by-sa':'CC BY-SA'}
F={l.split()[0]:l.split()[1:] for l in open('finali.txt') if l.strip()}
lav=[]; out={}
CATALOGO={c[0]:c for c in (json.loads(l.strip().rstrip(',')) for l in open(VECCHIE+'../js/catalogo.js') if re.match(r'^\s*\["[a-z-]+", "',l)) if len(c)>8}
for k,t in list(F.items())+[(k,['-']) for k in att if k not in F]:
    out[k]=[]
    visti=set()
    for i,x in enumerate(t):
        if x=='-':
            v=att.get(k)
            if not v:
                o=dict(p='vecchia-'+k,u='',l={'CC0':'cc0','CC BY':'cc-by','CC BY-SA':'cc-by-sa'}[CATALOGO[k][7]],a='(c) '+CATALOGO[k][6],o=CATALOGO[k][8]); Image.open(VECCHIE+k+'.webp').convert('RGB').save(f'grandi/vecchia-{k}.jpg',quality=95); out[k].append(o); lav.append((k,len(out[k]),o)); continue
            o=dict(p=v[1],u=v[6],l=v[2],a=v[3],o=v[7])
        else: o=info(k,idf(k,x))
        if o['p'] in visti: continue
        visti.add(o['p']); out[k].append(o); lav.append((k,len(out[k]),o))
def giu(j):
    k,n,o=j; f=f"grandi/{o['p']}.jpg"
    if not os.path.exists(f):
        for g in ('large','medium'):
            for prova in range(2):
                try: d=urllib.request.urlopen(urllib.request.Request(o['u'].replace('/medium.',f'/{g}.'),headers=UA),timeout=30).read(); open(f,'wb').write(d); break
                except Exception as e: err=e
            if os.path.exists(f): break
        else: return (k,o['p'],str(err)[:60])
RIT={'storione-beluga':(.08,.46,.92,.82),'seppiolina':(.2,.14,.78,.82)}
def fuoco(im,r):
    g=cv2.cvtColor(np.asarray(im),cv2.COLOR_RGB2GRAY); h,w=g.shape; s=240/max(w,h); q=cv2.resize(g,(max(8,round(w*s)),max(8,round(h*s)))); e=cv2.GaussianBlur(np.abs(cv2.Laplacian(q.astype(np.float32),cv2.CV_32F)),(0,0),5); H,W=e.shape
    e*=np.exp(-(((np.mgrid[0:H,0:W][0]/H-.5)**2)+((np.mgrid[0:H,0:W][1]/W-.5)**2))/.18); I=cv2.integral(e)
    cw,ch=(W,min(H,W/r)) if W/H<r else (min(W,H*r),H); cw,ch=int(cw),int(ch); best=max(((I[y+ch,x+cw]-I[y,x+cw]-I[y+ch,x]+I[y,x],x,y) for y in range(0,H-ch+1,2) for x in range(0,W-cw+1,2)))
    return best[1]/s,best[2]/s,(best[1]+cw)/s,(best[2]+ch)/s
def fai(j):
    k,n,o=j; f=f"grandi/{o['p']}.jpg"
    if not os.path.exists(f): return
    im=Image.open(f).convert('RGB'); 
    if k=='coccio' and n==2: im=im.crop((0,0,im.width,round(im.height*.86)))
    z=RIT.get(k)
    if z and n==1: W0,H0=im.size; im=im.crop((round(W0*z[0]),round(H0*z[1]),round(W0*z[2]),round(H0*z[3])))
    m=760 if n==1 else 520; q=im.copy(); q.thumbnail((m,m),Image.LANCZOS); nome=k if n==1 else f'{k}-{n}'; q.save(f'{R}/foto/{nome}.webp',quality=76 if n==1 else 72,method=6); o['f']=nome; o['w'],o['h']=q.size
    if n==1 and os.path.exists(VECCHIE+k+'.webp') and k!='orata': Image.open(VECCHIE+k+'.webp').convert('RGB').resize((360,270),Image.LANCZOS).save(f'{R}/carte/{k}.webp',quality=78,method=6)
    elif n==1: x0,y0,x1,y1=fuoco(im,4/3); im.crop((int(x0),int(y0),int(x1),int(y1))).resize((360,270),Image.LANCZOS).save(f'{R}/carte/{k}.webp',quality=74,method=6)
if __name__=='__main__':
    with CF.ThreadPoolExecutor(14) as ex: print('non scaricate',[x for x in ex.map(giu,lav) if x])
    with CF.ThreadPoolExecutor(3) as ex: list(ex.map(fai,lav))
    J2={k:[[o['f'],autore(o['a']) or 'autore su iNaturalist',LI[o['l']],o['o'],o['w'],o['h']] for o in v if 'f' in o] for k,v in out.items()}
    json.dump(J2,open(R+'/foto.json','w'),ensure_ascii=False,separators=(',',':'))
    import collections; print(len(J2),'specie',sum(map(len,J2.values())),'foto',collections.Counter(x[2] for v in J2.values() for x in v),'senza',[k for k,v in J2.items() if not v],sum(os.path.getsize(f'{R}/foto/{f}') for f in os.listdir(R+'/foto'))//1024,'KB foto',sum(os.path.getsize(f'{R}/carte/{f}') for f in os.listdir(R+'/carte'))//1024,'KB carte')
