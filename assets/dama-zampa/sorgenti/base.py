# Base pulita: via D vecchia, flacone, forbici, testi; anello ridisegnato dove era coperto
import numpy as np,cv2
from scipy.optimize import least_squares
o=cv2.imread("orig.png"); H,W=o.shape[:2]; b=o.copy()
hsv=cv2.cvtColor(o,cv2.COLOR_BGR2HSV)
# 1) anello: trova i bordi lungo i raggi e stima il cerchio (solo dove e' libero)
R=o[:,:,2].astype(int);G=o[:,:,1].astype(int);B=o[:,:,0].astype(int)
ora=(R>200)&(G>60)&(G<140)&(B<60)
cx,cy=1470.,1536.
pi,po=[],[]
for a in np.radians(np.arange(0,360,1.0)):
    rr=np.arange(1290,1480); xs=np.round(cx+rr*np.cos(a)).astype(int); ys=np.round(cy+rr*np.sin(a)).astype(int); ok=(xs>=0)&(xs<W)&(ys>=0)&(ys<H)
    v=np.zeros(len(rr),bool); v[ok]=ora[ys[ok],xs[ok]]
    run=np.flatnonzero(v)
    if len(run)>40 and run[-1]-run[0]<75 and len(run)>0.93*(run[-1]-run[0]+1):
        pi.append((xs[run[0]],ys[run[0]])); po.append((xs[run[-1]],ys[run[-1]]))
def fit(p):
    p=np.array(p,float); f=lambda q:np.hypot((p[:,0]-q[0]),(p[:,1]-q[1])*q[3])-q[2]
    r=least_squares(f,[cx,cy,1380,1.0],loss="soft_l1",f_scale=2); return r.x,np.abs(f(r.x)).mean(),len(p)
fi=fit(pi);fo=fit(po);print("bordo interno",fi);print("bordo esterno",fo)
np.save("anello.npy",np.array([fi[0],fo[0]]))
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
di=np.hypot(xx-fi[0][0],(yy-fi[0][1])*fi[0][3])-fi[0][2]; do=np.hypot(xx-fo[0][0],(yy-fo[0][1])*fo[0][3])-fo[0][2]
alpha=np.clip(di+.5,0,1)*np.clip(.5-do,0,1)
col=np.median(o[(alpha>0.99)&ora],axis=0); print("arancio anello BGR",col)
# 2) via flacone e forbici: tutto cio' che sta a sinistra del pelo
fur=np.array([(437,1240),(436,1262),(441,1300),(446,1322),(462,1350),(464,1380),(468,1430),(470,1470),(472,1500),(464,1535),(463,1580),(470,1605),(466,1640),(457,1680),(448,1720),(434,1746),(430,1780),(419,1798),(420,1834),(430,1846),(478,1853),(520,1872),(578,1898),(596,1950),(560,2010),(320,2060),(0,2060),(0,1240)],np.int32)
m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[fur],255)
# raggi reali dell'anello, angolo per angolo, interpolati dove era coperto
from scipy.interpolate import CubicSpline
CX,CY=1475.,1532.; th=[];ri=[];ro=[]
for a in np.arange(100,262,.5):
    rr=np.arange(1280,1440,.25); t=np.radians(a); v=cv2.remap(o.astype(np.float32),(CX+rr*np.cos(t)).astype(np.float32)[None],(CY+rr*np.sin(t)).astype(np.float32)[None],cv2.INTER_LINEAR)[0]
    k=(v[:,2]>127)&(v[:,0]<70)&(v[:,1]<130); e=np.flatnonzero(k)
    if len(e)<160: continue
    br=np.flatnonzero(np.diff(e)>2); seg=np.split(e,br+1); g=max(seg,key=len)
    if 46<len(g)*.25<66: th.append(a);ri.append(rr[g[0]]);ro.append(rr[g[-1]])
th=np.array(th);ri=np.array(ri);ro=np.array(ro); y=CY+1360*np.sin(np.radians(th)); lib=((y<1775)|(y>2000))
from scipy.signal import medfilt
vic=lib&(th>150)&(th<180)
q=np.polyfit(th[vic]-165,medfilt(ri[vic],3),3),np.polyfit(th[vic]-165,medfilt(ro[vic],3),3)
print("anello: scarto interno %.2f esterno %.2f px"%(np.abs(np.polyval(q[0],th[vic]-165)-ri[vic]).mean(),np.abs(np.polyval(q[1],th[vic]-165)-ro[vic]).mean()))
ang=(np.degrees(np.arctan2(yy-CY,xx-CX))+360)%360; rad=np.hypot(xx-CX,yy-CY); sel=(ang>148)&(ang<186)
RI=np.zeros_like(rad);RO=np.ones_like(rad); RI[sel]=np.polyval(q[0],ang[sel]-165)-.4; RO[sel]=np.polyval(q[1],ang[sel]-165)+.4
alpha2=cv2.GaussianBlur(np.where(sel,np.clip(rad-RI+.5,0,1)*np.clip(RO-rad+.5,0,1),0).astype(np.float32),(0,0),1.0)
gap=np.zeros((H,W),np.float32); gap[1774:2001,0:420]=1
anello=(ora&(rad>1300)&(rad<1420)).astype(np.uint8); anello=cv2.dilate(anello,np.ones((5,5),np.uint8)); anello[1780:1995]=0
b[(m>0)&(anello==0)]=0
# fascia del pelo: lo sfondo scuro del flacone torna nero, i ciuffi chiari restano
z=np.zeros((H,W),bool); z[1480:1850,418:500]=True; mx=o.max(2); sat=o.max(2).astype(int)-o.min(2)
dark=z&(mx<62)&(sat<26); b[dark]=0
# 3) via la D vecchia (grigi/bianchi collegati) e la stellina
zona=np.zeros((H,W),bool); zona[1660:2295,300:1256]=True; zona[1600:1700,960:1040]=True
g=((mx>26)&((mx.astype(int)-o.min(2))<30)&zona).astype(np.uint8)
g[:,1225:][1850:2295]=g[:,1225:][1850:2295] if False else g[:,1225:][1850:2295]
prot=np.zeros((H,W),np.uint8)
cv2.fillPoly(prot,[np.array([(1222,1990),(1232,1940),(1262,1890),(1300,1850),(1300,2300),(1222,2300)],np.int32)],1)   # lettera a
cv2.fillPoly(prot,[np.array([(1180,1625),(1300,1625),(1300,1830),(1262,1800),(1250,1770),(1180,1690)],np.int32)],1)   # corona
g[prot>0]=0
n,l,st,_=cv2.connectedComponentsWithStats(cv2.dilate(g,np.ones((5,5),np.uint8))); D=np.zeros_like(g)
for i in range(1,n):
    if st[i,4]>2500: D[l==i]=1
D=cv2.dilate(D,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9))); D[prot>0]=0
# pelo e lingua del cane non vanno toccati: sopra il bordo alto della D si ripara solo la stellina
top=np.array([(560,1960),(588,1905),(583,1870),(594,1838),(628,1793),(680,1752),(745,1725),(815,1702),(884,1689),(953,1683),(1021,1682),(1090,1688),(1140,1703),(1200,1735),(1240,1780),(1256,1830),(1256,2300),(300,2300),(300,1960)],np.int32)
sotto=np.zeros((H,W),np.uint8); cv2.fillPoly(sotto,[top],1)
b[(sotto>0)&(prot==0)&(yy<2062)]=0
b[(D>0)&(sotto>0)]=0
# zona tra D vecchia e Zampa: nero tranne l'arancio della Z
zz=(sotto>0)&(yy>=2050)&(prot==0); b[zz&((mx.astype(int)-o.min(2))<45)]=0
star=np.zeros((H,W),np.uint8); cv2.fillPoly(star,[np.array([(1000,1596),(1008,1650),(1034,1680),(1036,1692),(964,1692),(966,1680),(992,1650)],np.int32)],255); star=cv2.dilate(star,np.ones((7,7),np.uint8)); star[sotto>0]=0
b=cv2.inpaint(b,star,9,cv2.INPAINT_TELEA)
# 4) via i testi in basso (si riscrivono) ma non l'alloro
t=np.zeros((H,W),bool); t[2465:2640,480:2470]=True; pr=cv2.dilate((ora&(rad>1300)).astype(np.uint8),np.ones((7,7),np.uint8)); b[t&(rad<1345)&(pr==0)]=0
# residui dei trattini accanto alla vecchia seconda riga
for (x0,x1) in ((727,790),(2160,2226)):
    z=b[2594:2614,x0:x1]; z[:]=0
# 5) tratto di anello mancante
a=(alpha2*gap)[...,None]; b=(b*(1-a)+col*a).astype(np.uint8)
cv2.imwrite("base.png",b); cv2.imwrite("v_base.png",cv2.resize(b[1150:2450,0:1500],None,fx=.8,fy=.8,interpolation=cv2.INTER_AREA))
