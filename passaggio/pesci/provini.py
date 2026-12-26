# per ogni specie le 8 foto più adatte alla scheda, in fogli da guardare
import json,os,sys,glob,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont
S=[s['k'] for s in json.load(open('dati/specie.json'))]
N=8; W,H=190,143
def scegli(k):
    f=f'feat/{k}-0.npz'
    if not os.path.exists(f): return None
    F=[];I=[]
    for g in (0,1,2):
        p=f'feat/{k}-{g}.npz'
        if os.path.exists(p):
            z=np.load(p); F.append(z['f'].astype(np.float32)); I.append(z['i'])
    F=np.concatenate(F); I=np.concatenate(I); F/=np.linalg.norm(F,axis=1,keepdims=True)+1e-9
    O={p['p']:p for p in json.load(open(f'dati/oss/{k}.json'))}
    c=F.mean(0); c/=np.linalg.norm(c); w=np.clip((F@c),0,1)**4; c=(F*w[:,None]).sum(0); c/=np.linalg.norm(c); sim=F@c
    r=[]
    for j,(p,o,m) in enumerate(I):
        x=O.get(int(p)); 
        if not x or min(x['w'],x['h'])<560: continue
        g=cv2.imread(f'foto/{k}/{p}.jpg',0)
        if g is None: continue
        n=cv2.Laplacian(cv2.resize(g,(480,int(480*g.shape[0]/g.shape[1]))),cv2.CV_64F).std()
        a=x['w']/x['h']
        v=sim[j]*1.0+ .06*(m==1) + .05*min(1,n/28)+ .03*min(1,(x.get('f') or 0)/4)+ (.05 if a>=1.2 else 0 if a>=.95 else -.08)
        r.append((v,int(p),int(o),int(m)))
    r.sort(reverse=True); out=[]; visti=set()
    for v,p,o,m in r:
        if o in visti: continue
        visti.add(o); out.append((p,m))
        if len(out)>=N*2: break
    return out
if __name__=='__main__':
    a,b=int(sys.argv[1]),int(sys.argv[2]); da=int(sys.argv[3]) if len(sys.argv)>3 else 0; lista=S[a:b] if len(sys.argv)<5 else sys.argv[4].split(',')
    sc=json.load(open('provini/scelte.json')) if os.path.exists('provini/scelte.json') else {}
    righe=[]
    for k in lista:
        r=scegli(k)
        if r is None: print('manca',k); continue
        sc[k]=[p for p,_ in r]; righe.append((k,r[da:da+N]))
    json.dump(sc,open('provini/scelte.json','w'))
    im=Image.new('RGB',(W*N,len(righe)*(H+20)),'white'); d=ImageDraw.Draw(im); ft=ImageFont.load_default(15)
    for y,(k,r) in enumerate(righe):
        d.text((4,y*(H+20)+2),k,fill='black',font=ft)
        for x,(p,m) in enumerate(r):
            q=Image.open(f'foto/{k}/{p}.jpg').convert('RGB'); q.thumbnail((W-4,H-2)); im.paste(q,(x*W+(W-q.width)//2,y*(H+20)+20+(H-q.height)//2)); d.rectangle((x*W+2,y*(H+20)+21,x*W+20,y*(H+20)+37),fill='yellow' if m else 'white'); d.text((x*W+6,y*(H+20)+21),str(x+da),fill='black',font=ft)
    im.save(f'provini/{a:03d}{"b" if da else ""}.jpg',quality=80); print(im.size)
