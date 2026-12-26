# caratteristiche DINOv2-small (int8) a 336 px per tutte le specie: a giri, prima le foto di pesci pescati
import json,glob,os,time,numpy as np,onnxruntime as ort
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
O={os.path.basename(f)[:-5]:json.load(open(f)) for f in sorted(glob.glob('dati/oss/*.json'))}
M,S=np.array([.485,.456,.406],np.float32),np.array([.229,.224,.225],np.float32); L=336
def leggi(f):
    im=Image.open(f).convert('RGB'); w,h=im.size; s=L*1.1/min(w,h); im=im.resize((round(w*s),round(h*s)),Image.BICUBIC); w,h=im.size; im=im.crop(((w-L)//2,(h-L)//2,(w-L)//2+L,(h-L)//2+L)); return ((np.asarray(im,np.float32)/255-M)/S).transpose(2,0,1)
so=ort.SessionOptions(); so.intra_op_num_threads=3; s=ort.InferenceSession('mod/dino_q.onnx',so,providers=['CPUExecutionProvider']); n=s.get_inputs()[0].name
Q={}
for k,v in O.items():
    per={}; l=[]
    for p in sorted(v,key=lambda p:(-p['m'],p['i'])):
        f=f"foto/{k}/{p['p']}.jpg"
        if not os.path.exists(f) or per.get(p['o'],0)>=2: continue
        per[p['o']]=per.get(p['o'],0)+1; l.append(p)
    Q[k]=l[:120]
print(sum(map(len,Q.values())),'foto',flush=True); t=time.time(); fatte=0
with ThreadPoolExecutor(2) as ex:
    for giro in range(3):
        for k,l in Q.items():
            out=f'feat/{k}-{giro}.npz'
            if os.path.exists(out): continue
            pz=l[giro*40:giro*40+40]
            if not pz: continue
            F=[];I=[]
            for a in range(0,len(pz),8):
                b=pz[a:a+8]
                def g(p):
                    try: return leggi(f"foto/{k}/{p['p']}.jpg")
                    except Exception: return None
                X=[(p,x) for p,x in zip(b,ex.map(g,b)) if x is not None]
                if not X: continue
                r=s.run(None,{n:np.stack([x for _,x in X])})[0]; F.append(np.concatenate([r[:,0],r[:,1:].mean(1)],1).astype(np.float16)); I+=[[p['p'],p['o'],p['m']] for p,_ in X]
            np.savez(out,f=np.concatenate(F),i=np.array(I)); fatte+=len(I)
        print('giro',giro,'fatto',fatte,'foto in',round(time.time()-t),'s',flush=True)
print('FINITO',flush=True)
