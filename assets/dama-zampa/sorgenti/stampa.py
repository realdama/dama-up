# logo in alta definizione (6000x6000): disegno originale ingrandito + parti vettoriali native
import sys,numpy as np,cv2
from arte import *; import componi as K, strumenti as st, salto as sa, d as dd, extra as ex
S=sys.argv[1]; D=S+"/stampa/"; k=2; N=3000*k
def strato(body,nome): rende(svg(body,K.DEF),D+nome,3000,3000,k); return cv2.imread(D+nome,cv2.IMREAD_UNCHANGED)
def metti(b,o,vela=None):
    for y in range(0,N,600):
        s=slice(y,y+600); a=o[s,:,3:].astype(np.float32)/255
        if a.max()==0: continue
        if vela is not None: a=a*(1-vela[s][...,None])
        b[s]=np.clip(b[s]*(1-a)+o[s,:,:3].astype(np.float32)*a+.5,0,255).astype(np.uint8)
    return b
b0=K.ritocchi(cv2.imread("base.png")); b=K.ad.pulisci(K.ritocchi(cv2.imread(D+"base6000.png"),k),k)
pelo=cv2.resize(K.cane_alone(b0),(N,N),interpolation=cv2.INTER_LINEAR)
b=metti(b,strato(st.cono(),"h_cono.png"),pelo); del pelo
y0,y1,x0,x1=1760*k,1960*k,424*k,600*k; yy,xx=np.mgrid[y0:y1,x0:x1].astype(np.float32)/k
f=np.clip((yy-(1795+(xx-430)*.42))/70,0,1); b[y0:y1,x0:x1]=(b[y0:y1,x0:x1]*(1-.85*f)[...,None]).astype(np.uint8)
cord='<clipPath id="fc"><path d="M286,1300 L350,1300 L470,1805 L470,1990 L160,1990 L168,1805Z"/></clipPath><g clip-path="url(#fc)">'+K.paracord([(214,1462),(243,1530),(266,1606),(291,1700),(317,1790)])+K.paracord([(422,1462),(393,1530),(371,1606),(347,1700),(321,1790)])+'</g>'
b=metti(b,strato(f'<g transform="translate(2692,1800) rotate(-50)">{K.ad.riportello()}</g>',"h_riporto.png")); b=metti(b,strato(K.ad.guinzaglio(),"h_guinz.png")); b=metti(b,strato(ex.frisbee(),"h_frisbee.png")); b=metti(b,strato(ex.manuel()+ex.christian(),"h_uomini.png")); b=metti(b,strato(cord+K.fischio(318,1806,.92,-27),"h_fischio.png"))
b=metti(b,strato(K.lettera(),"h_d.png"))
b=metti(b,strato(f'<g transform="translate(482,2112) scale(1.0)">{sa.salto()}</g>'+K.scritte(),"h_basso.png"))
al=cv2.imread("logo-trasparente.png",cv2.IMREAD_UNCHANGED)[:,:,3]; al=np.clip(cv2.resize(al,(N,N),interpolation=cv2.INTER_CUBIC),0,255).astype(np.float32)/255; al=np.clip((al-.5)*1.8+.5,0,1)
# bordo esterno dell'anello: colore pieno, niente filetto scuro
l3=cv2.imread("logo-trasparente.png",cv2.IMREAD_UNCHANGED); e=((l3[:,:,3]>0)&(l3[:,:,2]>235)&(l3[:,:,0]<30)&(np.abs(l3[:,:,1].astype(int)-100)<12)).astype(np.uint8); e=cv2.resize(cv2.dilate(e,np.ones((5,5),np.uint8)),(N,N),interpolation=cv2.INTER_NEAREST)>0
bd=(al<.999)&(al>0)&e; b[bd]=(3,100,254)
cv2.imwrite(D+"logo6000.png",np.dstack([b,(al*255).round().astype(np.uint8)]),[cv2.IMWRITE_PNG_COMPRESSION,6]); print("logo 6000 pronto")
