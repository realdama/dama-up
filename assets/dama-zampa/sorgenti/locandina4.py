# locandina 4096x6144: corpo ingrandito con il modello, testata ricomposta in alta definizione
import sys,numpy as np,cv2
from PIL import Image
from arte import *; import componi as K, strumenti as st
S=sys.argv[1]; D=S+"/stampa/"; k=4
p=cv2.imread("listino-prima.jpg").astype(np.float32); H,W=p.shape[:2]; sr=cv2.imread(D+"listino_sr.png"); assert sr.shape[:2]==(H*k,W*k)
# alone di sfondo (come nella versione piccola)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); r=np.hypot(xx-182.5,yy-181); lib=(yy<318)&(((xx<345)&(r>168))|((xx>=345)&(yy<42))|((xx>=345)&(xx<395)))
rb=np.arange(160,900,12); prof=np.array([np.median(p[lib&(r>=q)&(r<q+12)],axis=0) if (lib&(r>=q)&(r<q+12)).sum()>40 else [np.nan]*3 for q in rb])
for c in range(3):
    v=prof[:,c]; g=~np.isnan(v); prof[:,c]=np.minimum.accumulate(np.interp(rb,rb[g],v[g]))
hh=346; Y,X=np.mgrid[0:hh*k,0:W*k].astype(np.float32)/k; R=np.hypot(X-182.5,Y-181); R=np.maximum(R,166)
fondo=np.stack([np.interp(R,rb+6,cv2.GaussianBlur(prof[:,c:c+1].astype(np.float32),(1,5),0)[:,0]) for c in range(3)],2).astype(np.float32)
fondo*=np.interp(Y,[225,285,312,330],[1,.78,.34,.06]).astype(np.float32)[...,None]   # sfuma in basso come nell'originale
fondo+=np.random.default_rng(3).normal(0,.55,fondo.shape).astype(np.float32)   # niente gradini nelle sfumature scure
q=sr[:hh*k].astype(np.float32); t=np.clip((324-Y)/2,0,1)[...,None]; q=q*(1-t)+fondo*t
gl=np.zeros((hh*k,W*k),np.float32); cv2.circle(gl,(182*k,181*k),153*k,1.0,7*k,cv2.LINE_AA); gl=cv2.GaussianBlur(gl,(0,0),7*k)[...,None]*np.array([6,92,235],np.float32)*1.25; q=np.maximum(q,gl*np.clip((352-Y)/26,0,1)[...,None]); del gl
def posa(q,im,x,y):
    a=np.asarray(im).astype(np.float32); h,w=a.shape[:2]; x,y=int(round(x)),int(round(y)); al=a[:,:,3:]/255; z=q[y:y+h,x:x+w]; z[:]=z*(1-al[:z.shape[0]])+a[:z.shape[0],:,2::-1]*al[:z.shape[0]]
L=Image.open(D+"logo6000.png"); f=153.5/1389*k/2; n=round(6000*f); posa(q,L.resize((n,n),Image.LANCZOS),182.5*k-1475*2*f,181.5*k-1532*2*f)
# scritta Dama Zampa dal logo a 6000
o=cv2.imread("orig.png"); mx=o.max(2).astype(int); sat=mx-o.min(2); g=((mx>70)&(sat<34)).astype(np.uint8); z=np.zeros_like(g); z[1785:2225,1216:2625]=1; _,l,_,_=cv2.connectedComponentsWithStats(g*z); tieni=np.zeros_like(g)
for (x,y) in ((1290,1950),(1700,1900),(2060,1900),(2520,2030),(2600,2130)):
    if l[y,x]: tieni[l==l[y,x]]=1
m=cv2.dilate(tieni,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(19,19))); m=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.5)
bx=(330,1590,2625,2420); B=cv2.imread(D+"base6000.png")[bx[1]*2:bx[3]*2,bx[0]*2:bx[2]*2].astype(np.float32); M=cv2.resize(m[bx[1]:bx[3],bx[0]:bx[2]],None,fx=2,fy=2,interpolation=cv2.INTER_LINEAR)[...,None]
s2=(B.max(2)-B.min(2))<50; zp=np.zeros((3000,3000),np.float32); cv2.fillPoly(zp,[np.array([(940,2050),(1262,2050),(1262,2075),(2235,2075),(2235,2215),(2330,2290),(2330,2420),(940,2420)],np.int32)],1); zp=cv2.resize(zp[bx[1]:bx[3],bx[0]:bx[2]],None,fx=2,fy=2,interpolation=cv2.INTER_NEAREST)[...,None]
w=np.maximum(B*s2[...,None]*M,B*zp); d=cv2.imread(D+"h_d.png",cv2.IMREAD_UNCHANGED)[bx[1]*2:bx[3]*2,bx[0]*2:bx[2]*2].astype(np.float32); a=d[:,:,3:]/255; w=w*(1-a)+d[:,:,:3]*a
fk=612*k/w.shape[1]; mk=cv2.resize(w,None,fx=fk,fy=fk,interpolation=cv2.INTER_AREA); h,w2=mk.shape[:2]; q[28*k:28*k+h,382*k:382*k+w2]=np.maximum(q[28*k:28*k+h,382*k:382*k+w2],mk)
# righe dei servizi: vettoriali
src=open("locandina.py",encoding="utf-8").read(); i=src.index("def riga("); j=src.index('print("riga servizi"'); ns={"K":K,"st":st}; exec(src[i:j],ns)
rende(svg(ns["s"],'<linearGradient id="b" gradientUnits="userSpaceOnUse" x1="0" y1="-22" x2="0" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#d2d4d8"/></linearGradient><linearGradient id="o" gradientUnits="userSpaceOnUse" x1="0" y1="-22" x2="0" y2="0"><stop offset="0" stop-color="#ffa436"/><stop offset="1" stop-color="#ff7a12"/></linearGradient>',W,hh),D+"h_serv.png",W,hh,k)
T=cv2.imread(D+"h_serv.png",cv2.IMREAD_UNCHANGED).astype(np.float32); a=T[:,:,3:]/255; q=q*(1-a)+T[:,:,:3]*a
sr[:hh*k]=np.clip(q+.5,0,255).astype(np.uint8); cv2.imwrite(D+"listino4096.png",sr); print("locandina 4096x6144 pronta")
