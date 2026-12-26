# scarica le foto (medium, 500 px) in parallelo: tutte quelle di pesci pescati/morti, poi le altre, fino a 230 per specie
import json,glob,os,urllib.request,concurrent.futures as F,sys,time
os.makedirs('foto',exist_ok=True); MAX=230
def una(a):
    u,f=a
    if os.path.exists(f): return 0
    for t in range(3):
        try:
            b=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'enciclopedia-pesci/1.0'}),timeout=30).read()
            open(f+'.p','wb').write(b); os.rename(f+'.p',f); return len(b)
        except Exception as e: time.sleep(1+t)
    return -1
fatti=set()
while True:
    L=[g for g in sorted(glob.glob('dati/oss/*.json')) if g not in fatti]
    for g in L:
        k=os.path.basename(g)[:-5]; os.makedirs('foto/'+k,exist_ok=True); P=json.load(open(g)); P=sorted(P,key=lambda p:(-p['m'],p['i']))[:MAX]
        with F.ThreadPoolExecutor(24) as ex: r=list(ex.map(una,[(p['u'],f"foto/{k}/{p['p']}.jpg") for p in P]))
        fatti.add(g); print(k,len(P),'errori',sum(x<0 for x in r),round(sum(max(x,0) for x in r)/1e6,1),'MB',flush=True)
    if 'FINE' in open('dati/raccogli.log').read() and len(fatti)==len(glob.glob('dati/oss/*.json')): break
    time.sleep(5)
print('FINITO')
