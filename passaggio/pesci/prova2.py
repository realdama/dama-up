import json,glob,os,random,time,numpy as np,onnxruntime as ort,sys,warnings; warnings.filterwarnings('ignore')
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
random.seed(1); O={os.path.basename(f)[:-5]:json.load(open(f)) for f in glob.glob('dati/oss/*.json')}
ok=sorted(k for k in O if os.path.isdir('foto/'+k) and len({p['o'] for p in O[k]})>=60); ks=random.sample(ok,min(45,len(ok))); C=[]
for i,k in enumerate(ks):
    v=set()
    for p in sorted(O[k],key=lambda p:(-p['m'],p['i'])):
        f=f"foto/{k}/{p['p']}.jpg"
        if p['o'] in v or not os.path.exists(f): continue
        v.add(p['o'])
        if len(v)%2==0 or len(v)%4==0: C.append((f,i,len(v)%4==0))
        if len(v)>=60: break
print(len(C),'foto (metà campione)',flush=True)
M,S=np.array([.485,.456,.406],np.float32),np.array([.229,.224,.225],np.float32)
def leggi(f,lato,modo):
    im=Image.open(f).convert('RGB'); w,h=im.size
    if modo=='centro': s=lato*1.1/min(w,h); im=im.resize((round(w*s),round(h*s)),Image.BICUBIC); w,h=im.size; im=im.crop(((w-lato)//2,(h-lato)//2,(w-lato)//2+lato,(h-lato)//2+lato))
    else: im=im.resize((lato,lato),Image.BICUBIC)
    return ((np.asarray(im,np.float32)/255-M)/S).transpose(2,0,1)
from sklearn.linear_model import LogisticRegression
so=ort.SessionOptions(); so.intra_op_num_threads=4; s=ort.InferenceSession('mod/dino_q.onnx',so,providers=['CPUExecutionProvider']); n=s.get_inputs()[0]; print(n.name,n.shape,flush=True)
y=np.array([c[1] for c in C]); te=np.array([c[2] for c in C]); R={}
def prova(nome,E,t=0):
    m=LogisticRegression(C=30,max_iter=300).fit(E[~te],y[~te]); o=np.argsort(-m.predict_proba(E[te]),1); print(nome,'primo',round((o[:,0]==y[te]).mean(),3),'primi3',round((o[:,:3]==y[te][:,None]).any(1).mean(),3),'ms',round(t*1000),flush=True)
for lato,modo in ((224,'centro'),(224,'schiaccia'),(336,'centro'),(336,'schiaccia')):
    t=time.time(); out=[]
    with ThreadPoolExecutor(2) as ex:
        for a in range(0,len(C),8):
            X=np.stack(list(ex.map(lambda c:leggi(c[0],lato,modo),C[a:a+8]))); r=s.run(None,{n.name:X})[0]; out.append(np.concatenate([r[:,0],r[:,1:].mean(1)],1))
    E=np.concatenate(out); E/=np.linalg.norm(E,axis=1,keepdims=True); R[(lato,modo)]=E; prova(f'{lato} {modo}',E,(time.time()-t)/len(C))
prova('224 centro+schiaccia',np.concatenate([R[224,'centro'],R[224,'schiaccia']],1)); prova('336 centro+schiaccia',np.concatenate([R[336,'centro'],R[336,'schiaccia']],1))
