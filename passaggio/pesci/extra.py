# misure in più: animali interi di seppia, astice americano, spada, tonno rosso; via gli ossi di seppia
import json,os,numpy as np,time
src=open('estrai.py').read(); a=src.index('M,S=np.array'); b=src.index('Q={}'); import glob,onnxruntime as ort
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
exec(src[a:b])
V=json.load(open('provini/vivi-oss.json')); sc=json.load(open('provini/scelte-vivi.json')); t=time.time()
with ThreadPoolExecutor(3) as ex:
    for k in ('astice-americano','pesce-spada','tonno-rosso','seppia'):
        gia=set()
        for g in (0,1,2):
            if os.path.exists(f'feat/{k}-{g}.npz'): gia|=set(np.load(f'feat/{k}-{g}.npz')['i'][:,0].tolist())
        per={}; l=[]
        for p in V[k]:
            if p['p'] in gia or per.get(p['o'],0)>=2 or not os.path.exists(f"foto/{k}/{p['p']}.jpg"): continue
            per[p['o']]=per.get(p['o'],0)+1; l.append(p)
        F=[];I=[]
        for i in range(0,len(l),8):
            z=l[i:i+8]; X=list(ex.map(lambda p:leggi(f"foto/{k}/{p['p']}.jpg"),z)); r=s.run(None,{n:np.stack(X)})[0]; F.append(np.concatenate([r[:,0],r[:,1:].mean(1)],1).astype(np.float16)); I+=[[p['p'],p['o'],p['m']] for p in z]
        if F: np.savez(f'feat/{k}-3.npz',f=np.concatenate(F),i=np.array(I))
        print(k,'già',len(gia),'nuove',len(I),round(time.time()-t),'s',flush=True)
# seppia: due gruppi (animale / osso) a partire da foto guardate a occhio
v=sc['vivo-seppia']; ani={v[i] for i in (0,1,2,3,6,9,10,13)}; ossi={v[i] for i in (4,5,7,8)}|set(json.load(open('provini/scelte-cat1.json'))['seppia'][:8])
Fs,Is=[],[]
for g in range(4):
    f=f'feat/seppia-{g}.npz'
    if os.path.exists(f): z=np.load(f); Fs.append(z['f'].astype(np.float32)); Is.append(z['i'])
F=np.concatenate(Fs); I=np.concatenate(Is); F/=np.linalg.norm(F,axis=1,keepdims=True)
A=np.isin(I[:,0],list(ani)); O=np.isin(I[:,0],list(ossi)); print('semi',A.sum(),O.sum())
for _ in range(12):
    ca,co=F[A].mean(0),F[O].mean(0); ca/=np.linalg.norm(ca); co/=np.linalg.norm(co); m=F@ca-F@co; A=(m>0.02)&~np.isin(I[:,0],list(ossi)); O=(m<-0.02)|np.isin(I[:,0],list(ossi))
print('animali',A.sum(),'ossi',O.sum(),'dubbi',(~A&~O).sum()); json.dump([int(x) for x in I[A,0]],open('dati/seppia-animali.json','w'))
im=Image.new('RGB',(100*12,76*4),'white'); j=np.where(A)[0]; j=j[np.argsort(m[j])][:48]
for i,x in enumerate(j): q=Image.open(f'foto/seppia/{I[x,0]}.jpg').convert('RGB'); q.thumbnail((98,74)); im.paste(q,(i%12*100,i//12*76))
im.save('provini/F7.jpg',quality=75)
