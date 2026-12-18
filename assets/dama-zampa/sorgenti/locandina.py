# testata della locandina: logo nuovo, scritta "Dama Zampa" uguale al logo, righe dei servizi aggiornate
import sys,numpy as np,cv2
from PIL import Image
from arte import *; import componi as K, strumenti as st
S=sys.argv[1]; P=S+"/wt/app-dama-grooming/public/"
import subprocess,os
if not os.path.exists("listino-prima.jpg"): open("listino-prima.jpg","wb").write(open(P+"listino-zampa.jpg","rb").read())
p=cv2.imread("listino-prima.jpg").astype(np.float32); H,W=p.shape[:2]
# 1) scritta isolata dal logo
o=cv2.imread("orig.png"); mx=o.max(2).astype(int); sat=mx-o.min(2)
w=np.zeros((3000,3000,3),np.float32)
g=((mx>70)&(sat<34)).astype(np.uint8); z=np.zeros_like(g); z[1785:2225,1216:2625]=1; n,l,s,_=cv2.connectedComponentsWithStats(g*z)
tieni=np.zeros_like(g)
for (x,y) in ((1290,1950),(1700,1900),(2060,1900),(2520,2030),(2600,2130)):
    i=l[y,x]
    if i: tieni[l==i]=1
print("lettere trovate, pixel",int(tieni.sum()))
m=cv2.dilate(tieni,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(19,19))); m=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.5)[...,None]
# dentro la maschera solo grigi (niente gatto, corona, tosatrice)
gr=np.where((sat<44)[...,None],o,0).astype(np.float32); w=gr*m
zp=np.zeros((3000,3000),np.float32); cv2.fillPoly(zp,[np.array([(940,2050),(1262,2050),(1262,2075),(2235,2075),(2235,2215),(2330,2290),(2330,2420),(940,2420)],np.int32)],1); w=np.maximum(w,o*zp[...,None])
d=cv2.imread("l_d.png",cv2.IMREAD_UNCHANGED).astype(np.float32); a=d[:,:,3:]/255; w=w*(1-a)+d[:,:,:3]*a
box=(330,1590,2625,2420); mark=w[box[1]:box[3],box[0]:box[2]]; cv2.imwrite("marchio.png",mark)
# 2) sfondo della testata: alone arancio attorno al logo, stimato dai punti liberi
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); r=np.hypot(xx-182.5,yy-181); lib=(yy<318)&(((xx<345)&(r>168))|((xx>=345)&(yy<42))|((xx>=345)&(xx<395)))
rb=np.arange(160,900,12); prof=np.array([np.median(p[lib&(r>=q)&(r<q+12)],axis=0) if (lib&(r>=q)&(r<q+12)).sum()>40 else [np.nan]*3 for q in rb])
for c in range(3):
    v=prof[:,c]; k=~np.isnan(v); prof[:,c]=np.minimum.accumulate(np.interp(rb,rb[k],v[k]))
fondo=np.stack([np.interp(r,rb+6,prof[:,c]) for c in range(3)],2); fondo=cv2.GaussianBlur(fondo.astype(np.float32),(0,0),6)
q=p.copy(); t=np.clip((xx-340)/12,0,1)*np.clip((324-yy)/2,0,1); q=q*(1-t[...,None])+fondo*t[...,None]
# residuo grigio sopra la cornice "Listino prezzi cani": copio la cornice dalle colonne accanto
q[342:357,458:526]=q[342:357,530:598]
# 3) logo nuovo, stesso posto e misura, con il suo alone
L=cv2.imread("logo-trasparente.png",cv2.IMREAD_UNCHANGED).astype(np.float32); k=153.5/1389
M=np.float32([[k,0,182.5-1475*k],[0,k,181.5-1532*k]]); A=L.copy(); A[:,:,:3]*=A[:,:,3:]/255
A=cv2.GaussianBlur(A,(0,0),.42/k); A=cv2.warpAffine(A,M,(W,H),flags=cv2.INTER_LINEAR); al=A[:,:,3:]/255
gl=np.zeros((H,W),np.float32); cv2.circle(gl,(182,181),153,1.0,7,cv2.LINE_AA); gl=cv2.GaussianBlur(gl,(0,0),7)[...,None]*np.array([6,92,235],np.float32)*1.25
q=np.maximum(q,gl*(yy<338)[...,None]); q=q*(1-al)+A[:,:,:3]
# 4) scritta e servizi
k=612/mark.shape[1]; mk=cv2.resize(mark,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); X,Y=382,28; h,w2=mk.shape[:2]; q[Y:Y+h,X:X+w2]=np.maximum(q[Y:Y+h,X:X+w2],mk)
def riga(t,font,size,tr): return K.testo(t,font,size,tr)
cx=688; s=''; f=30.2
a1,w1=riga("TOELETTATURA","montserrat-latin-800-normal",f,1.4); ae,we=riga("&","montserrat-latin-800-normal",f,0); a2,w22=riga("ADDESTRAMENTO","montserrat-latin-800-normal",f,1.4); gp=11; WW=w1+we+w22+2*gp; x=cx-WW/2; y=288
s+=f'<path transform="translate({x:.1f},{y})" d="{a1}" fill="url(#b)"/><path transform="translate({x+w1+gp:.1f},{y})" d="{ae}" fill="url(#o)"/><path transform="translate({x+w1+we+2*gp:.1f},{y})" d="{a2}" fill="url(#b)"/>'
b1,v1=riga("GROOMING","montserrat-latin-700-normal",24,3.4); b2,v2=riga("PET THERAPY","montserrat-latin-700-normal",24,3.4); pw=46; WW2=v1+v2+pw; x=cx-WW2/2; y=316
s+=f'<path transform="translate({x:.1f},{y})" d="{b1}" fill="url(#o)"/><path transform="translate({x+v1+pw:.1f},{y})" d="{b2}" fill="url(#o)"/><g transform="translate({x+v1+pw/2:.1f},{y-8.5}) scale(.19)" fill="#f2f2f2">{st.ZAMPA}</g>'
print("riga servizi",round(WW),"seconda",round(WW2))
rende(svg(s,'<linearGradient id="b" gradientUnits="userSpaceOnUse" x1="0" y1="-22" x2="0" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#d2d4d8"/></linearGradient><linearGradient id="o" gradientUnits="userSpaceOnUse" x1="0" y1="-22" x2="0" y2="0"><stop offset="0" stop-color="#ffa436"/><stop offset="1" stop-color="#ff7a12"/></linearGradient>',W,H),"l_loc.png",W,H)
q=K.sopra(q,"l_loc.png"); q=np.clip(q,0,255).astype(np.uint8)
im=Image.fromarray(q[:,:,::-1]); im.save(P+"listino-zampa.jpg",quality=92,subsampling=0,optimize=True); im.save(P+"listino-zampa.webp",quality=90,method=6); im.save("listino-nuovo.png")
im.crop((0,0,1024,470)).resize((1800,826),Image.LANCZOS).save("v8.png")
# sotto la testata non deve cambiare niente
d=np.abs(q[360:].astype(int)-p[360:].astype(int)).max(); print("differenze sotto la testata:",d)
