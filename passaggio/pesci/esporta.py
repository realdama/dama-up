import base64
s=open('allena.py').read(); exec(s.split("if __name__")[0]); te=fold==0; tr=~te; M=I[:,2].astype(np.float32); LAM=2.5e-3
def interi(W): sc=np.abs(W).max(0)/127; return np.clip(np.round(W/sc),-127,127).astype(np.int8),sc.astype(np.float32)
W,b=allena(X[tr],Y[tr],M[tr],passi=320,lam=LAM); L=X[te]@W+b; Q,sc=interi(W); Lq=X[te]@(Q*sc)+b; print('piena',misura(L,Y[te],M[te])); mq=misura(Lq,Y[te],M[te]); print('interi',mq,round(time.time()-t0),'s',flush=True)
def nll(T): Z=Lq*T; Z=Z-Z.max(1,keepdims=True); P=np.exp(Z); P/=P.sum(1,keepdims=True); return -np.log(P[np.arange(len(P)),Y[te]]+1e-12).mean(),P
T=min(np.arange(.4,2.6,.05),key=lambda T:nll(T)[0]); P=nll(T)[1]; p1=P.max(1); ok=P.argmax(1)==Y[te]; print('temperatura',round(float(T),2))
tab=[]
for a,z in ((.9,1.01),(.7,.9),(.5,.7),(.3,.5),(0,.3)): q=(p1>=a)&(p1<z); tab.append((a,round(float(q.mean()),2),round(float(ok[q].mean()),2)))
print('fiducia, quota di foto, giuste:',tab)
o=np.argsort(-Lq,1); per={K[i]:(round(float((o[Y[te]==i,0]==i).mean()),2),round(float((o[Y[te]==i,:3]==i).any(1).mean()),2),int((Y[te]==i).sum())) for i in range(len(K)) if (Y[te]==i).any()}
print('più difficili',sorted(((v[1],k,v[2]) for k,v in per.items()))[:22])
from collections import Counter
print('scambi',Counter((K[y],K[x]) for y,x in zip(Y[te],o[:,0]) if x!=y).most_common(18))
np.savez('dati/prova-fuori.npz',i=I[te],y=Y[te],l=Lq.astype(np.float16))
W,b=allena(X,Y,M,passi=320,lam=LAM); Q,sc=interi(W); print('finale su tutte',misura(X@(Q*sc)+b,Y,M),round(time.time()-t0),'s')
os.makedirs('../passa/pesci/riconosci',exist_ok=True)
W2,b2=allena(X[tr],Y[tr],M[tr],passi=320,lam=LAM); Q2,s2=interi(W2)
def scrivi(f,Q,sc,b): json.dump(dict(v=1,specie=K,t=round(float(T),3),precisione=dict(prima=mq['tutte'][0],prime3=mq['tutte'][1],prime5=mq['tutte'][2],foto=int(te.sum())),b=[round(float(x),4) for x in b],s=[float(f'{x:.6g}') for x in sc],w=base64.b64encode(Q.T.tobytes()).decode()),open(f,'w'),separators=(',',':'))
scrivi('../passa/pesci/riconosci/testa.json',Q,sc,b); scrivi('dati/testa-prova.json',Q2,s2,b2); json.dump(per,open('dati/per-specie.json','w')); print(os.path.getsize('../passa/pesci/riconosci/testa.json')//1024,'KB')
