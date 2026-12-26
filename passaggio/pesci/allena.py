# riconoscitore leggero: sopra DINOv2-small, uno strato lineare. Prova su osservazioni mai viste (stesso pesce mai in entrambe le parti)
import json,os,glob,sys,time,numpy as np
np.random.seed(7); t0=time.time(); C={}
sepp=set(json.load(open('dati/seppia-animali.json')))
for f in glob.glob('feat/*.npz'):
    k=os.path.basename(f)[:-6]; z=np.load(f); F,I=z['f'].astype(np.float32),z['i']
    if k=='seppia': m=np.isin(I[:,0],list(sepp)); F,I=F[m],I[m]
    C.setdefault(k,[[],[]]); C[k][0].append(F); C[k][1].append(I)
C={k:(np.concatenate(a),np.concatenate(b)) for k,(a,b) in C.items()}
S={s['k']:s for s in json.load(open('dati/specie.json'))}; oss={k:len(set(I[:,1].tolist())) for k,(F,I) in C.items()}
poche=sorted(k for k in C if oss[k]<6); K=sorted(k for k in C if oss[k]>=6); print(len(C),'specie; troppo poche foto:',[(k,oss[k]) for k in poche]); 
X=np.concatenate([C[k][0] for k in K]); Y=np.concatenate([np.full(len(C[k][0]),i) for i,k in enumerate(K)]); I=np.concatenate([C[k][1] for k in K]); X/=np.linalg.norm(X,axis=1,keepdims=True)+1e-9
fold=np.zeros(len(Y),int)
for i in range(len(K)):
    o=np.unique(I[Y==i,1]); np.random.shuffle(o); d={x:j%5 for j,x in enumerate(o)}; fold[Y==i]=[d[x] for x in I[Y==i,1]]
print(X.shape,'foto pescate',int(I[:,2].sum()))
def allena(X,Y,m,passi=500,lam=2e-4,sc=28.,lr=.02):
    n=np.bincount(Y,minlength=len(K)).astype(np.float32); w=(1/np.sqrt(n))[Y]*(1+.8*m); w/=w.mean(); W=np.zeros((X.shape[1],len(K)),np.float32); b=np.zeros(len(K),np.float32); mw=np.zeros_like(W); vw=np.zeros_like(W); mb=np.zeros_like(b); vb=np.zeros_like(b); T=np.eye(len(K),dtype=np.float32)[Y]*.95+.05/len(K)
    for t in range(1,passi+1):
        L=X@W*sc+b; L-=L.max(1,keepdims=True); P=np.exp(L); P/=P.sum(1,keepdims=True); G=(P-T)*w[:,None]/len(X); gw=X.T@G*sc+lam*W; gb=G.sum(0); l=lr*(.5*(1+np.cos(np.pi*t/passi))+.02)
        mw=.9*mw+.1*gw; vw=.999*vw+.001*gw*gw; mb=.9*mb+.1*gb; vb=.999*vb+.001*gb*gb; W-=l*(mw/(1-.9**t))/(np.sqrt(vw/(1-.999**t))+1e-8); b-=l*(mb/(1-.9**t))/(np.sqrt(vb/(1-.999**t))+1e-8)
    return W*sc,b
def misura(L,Y,m):
    o=np.argsort(-L,1); r=lambda q:(round(float((o[q,0]==Y[q]).mean()),3),round(float((o[q,:3]==Y[q,None]).any(1).mean()),3),round(float((o[q,:5]==Y[q,None]).any(1).mean()),3))
    return dict(tutte=r(np.ones(len(Y),bool)),pescate=r(m>0))
if __name__=='__main__':
    te=fold==0; tr=~te; M=I[:,2].astype(np.float32); R={}
    for lam in (5e-5,2e-4,6e-4):
        W,b=allena(X[tr],Y[tr],M[tr],passi=260,lam=lam); L=X[te]@W+b; R[lam]=(misura(L,Y[te],M[te]),W,b); print('lam',lam,R[lam][0],round(time.time()-t0),'s',flush=True)
