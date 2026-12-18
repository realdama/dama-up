# dal montaggio 3000x3000: versione su nero e versione trasparente pulita
import numpy as np,cv2
from scipy.signal import medfilt
b=cv2.imread("logo1.png"); H,W=b.shape[:2]; CX,CY=1475.,1532.; f=b.astype(np.float32)
th=np.arange(0,360,.25); ro=np.full(len(th),np.nan)
for i,a in enumerate(th):
    rr=np.arange(1290,1450,.25); t=np.radians(a); v=cv2.remap(f,(CX+rr*np.cos(t)).astype(np.float32)[None],(CY+rr*np.sin(t)).astype(np.float32)[None],cv2.INTER_LINEAR)[0]
    e=np.flatnonzero((v[:,2]>127)&(v[:,0]<75)&(v[:,1]<135)&(v[:,1]>35))
    if len(e)<150: continue
    g=max(np.split(e,np.flatnonzero(np.diff(e)>2)+1),key=len)
    if 47<len(g)*.25<64: ro[i]=rr[g[-1]]
ok=~np.isnan(ro); t=np.radians(th); A=np.column_stack([np.ones_like(t)]+[q(k*t) for k in range(1,9) for q in (np.cos,np.sin)]); w=ok.copy()
for _ in range(6):
    c=np.linalg.lstsq(A[w],ro[w],rcond=None)[0]; r=np.abs(A@c-ro); w=ok&(r<max(1.2,2.5*np.nanmedian(r[ok])))
fit=A@c; print("anello visto nel %d%% dei gradi, scarto medio %.2f px"%(100*ok.mean(),np.abs(fit-ro)[w].mean()))
# secondo giro: vicino ai capelli basta vedere il bordo esterno dell'anello
for i,a in enumerate(th):
    if ok[i] and abs(ro[i]-fit[i])<6: continue
    ro[i]=np.nan; rr=np.arange(1290,1450,.25); t_=np.radians(a); v=cv2.remap(f,(CX+rr*np.cos(t_)).astype(np.float32)[None],(CY+rr*np.sin(t_)).astype(np.float32)[None],cv2.INTER_LINEAR)[0]
    e=np.flatnonzero((v[:,2]>127)&(v[:,0]<75)&(v[:,1]<135)&(v[:,1]>35))
    if len(e)<32: continue
    g=np.split(e,np.flatnonzero(np.diff(e)>2)+1)[-1]
    if len(g)>=32 and abs(rr[g[-1]]-fit[i])<11: ro[i]=rr[g[-1]]
vis=~np.isnan(ro); mis=np.where(vis,ro,fit); fit=cv2.GaussianBlur(np.concatenate([mis[-40:],mis,mis[:40]]).astype(np.float32)[None],(0,0),1.6)[0][40:-40]; ok=vis
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); ang=(np.degrees(np.arctan2(yy-CY,xx-CX))+360)%360; rad=np.hypot(xx-CX,yy-CY)
RO=np.interp(ang.ravel(),np.append(th,360),np.append(fit,fit[0])).reshape(H,W).astype(np.float32)
dentro=np.clip(RO-rad-.2,0,1)
# fuori dall'anello restano capelli, base del cono e pettine, con un filo nero attorno
fuori=((b.max(2)>34)&(rad>RO+2.5)).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(fuori); k=np.zeros_like(fuori)
for i in range(1,n):
    if st[i,4]>60: k[l==i]=1
k=cv2.morphologyEx(k,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(25,25)))
# chiude i buchi dentro teste e oggetti: e' "fuori" solo cio' che si raggiunge dagli angoli
pieno=((k>0)|(rad<=RO+5)).astype(np.uint8); ff=pieno.copy(); cv2.floodFill(ff,np.zeros((H+2,W+2),np.uint8),(0,0),2)
for p in ((W-1,0),(0,H-1),(W-1,H-1)):
    if ff[p[1],p[0]]==0: cv2.floodFill(ff,np.zeros((H+2,W+2),np.uint8),p,2)
buchi=(ff==0); k[buchi]=1; print("buchi chiusi, pixel",int(buchi.sum()))
k=cv2.dilate(k,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17))); k=cv2.GaussianBlur(k.astype(np.float32),(0,0),1.6)
al=np.clip(np.maximum(dentro,np.clip((k-.35)/.3,0,1)),0,1)
c=b.copy(); bordo=(np.abs(rad-RO)<3.2)&(np.interp(ang.ravel(),th,ok.astype(float)).reshape(H,W)>.99)&(k<.05); c[bordo]=(3,100,254)
cv2.imwrite("logo-trasparente.png",np.dstack([c,(al*255).round().astype(np.uint8)])); cv2.imwrite("logo-nero.png",b)
ys,xs=np.where(al>.5); print("riquadro",xs.min(),ys.min(),xs.max(),ys.max())
