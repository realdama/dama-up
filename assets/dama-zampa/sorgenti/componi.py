import sys,numpy as np,cv2
from PIL import Image
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from arte import *; import strumenti as st, salto as sa, d as dd, extra as ex
S=sys.argv[1] if len(sys.argv)>1 else ".."
def testo(txt,font,size,track=0):
    """testo -> tracciato (nessun carattere da installare); ritorna path e larghezza"""
    f=TTFont(f"{S}/font/ttf/{font}.ttf"); gs=f.getGlyphSet(); cm=f.getBestCmap(); k=size/f["head"].unitsPerEm; x=0; out=[]
    for i,ch in enumerate(txt):
        g=cm[ord(ch)]; p=SVGPathPen(gs,ntos=lambda v:f"{v:.2f}".rstrip("0").rstrip(".")); gs[g].draw(TransformPen(p,(k,0,0,-k,x,0))); out.append(p.getCommands()); x+=f["hmtx"][g][0]*k+(track if i<len(txt)-1 else 0)
    return " ".join(out),x
def cane_alone(b):
    """maschera del pelo del cane (per mettere il cono dietro)"""
    z=np.zeros(b.shape[:2],np.uint8); g=b.max(2); z[1230:1870,405:700]=(g[1230:1870,405:700]>38).astype(np.uint8)*255
    z=cv2.morphologyEx(z,cv2.MORPH_CLOSE,np.ones((15,15),np.uint8)); z[1230:1870,560:700]=255
    z=cv2.dilate(z,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(21,21))); return cv2.GaussianBlur(z,(0,0),1.1).astype(np.float32)/255
def sopra(b,png,vela=None):
    o=cv2.imread(png,cv2.IMREAD_UNCHANGED).astype(np.float32); a=o[:,:,3:]/255
    if vela is not None: a=a*(1-vela[...,None])
    return (b*(1-a)+o[:,:,:3]*a)
def scritte():
    cx=1475; s=''
    t1,w1=testo("TOELETTATURA","montserrat-latin-800-normal",76,3.2); te,we=testo("&","montserrat-latin-800-normal",76,0); t2,w2=testo("ADDESTRAMENTO","montserrat-latin-800-normal",76,3.2)
    gap=30; W=w1+w2+we+2*gap; x=cx-W/2; y=2546
    s+=f'<path transform="translate({x:.1f},{y})" d="{t1}" fill="url(#tB)"/><path transform="translate({x+w1+gap:.1f},{y})" d="{te}" fill="url(#tO)"/><path transform="translate({x+w1+we+2*gap:.1f},{y})" d="{t2}" fill="url(#tB)"/>'
    a,wa=testo("GROOMING","montserrat-latin-700-normal",52,9); c,wc=testo("PET THERAPY","montserrat-latin-700-normal",52,9); pw=104; W2=wa+wc+pw; x=cx-W2/2; y=2626
    s+=f'<path transform="translate({x:.1f},{y})" d="{a}" fill="url(#tO)"/><path transform="translate({x+wa+pw:.1f},{y})" d="{c}" fill="url(#tO)"/><g transform="translate({x+wa+pw/2:.1f},{y-19}) scale(.42)" fill="#f2f2f2">{st.ZAMPA}</g>'
    for v in (-1,1):
        x0=cx+v*(W2/2+38); x1=cx+v*(W2/2+150); s+=f'<path d="M{x0},{y-22} L{x1},{y-18.5} L{x0},{y-15}Z" fill="#ff9a2e"/>'
    print("riga 1 larga",round(W),"riga 2 larga",round(W2)); return s
DEF=st.DEF+sa.DEFS+dd.grad+ex.DEF+'''<linearGradient id="tB" gradientUnits="userSpaceOnUse" x1="0" y1="-56" x2="0" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fbfbfb"/><stop offset="1" stop-color="#d2d4d8"/></linearGradient><linearGradient id="tO" gradientUnits="userSpaceOnUse" x1="0" y1="-56" x2="0" y2="0"><stop offset="0" stop-color="#ffa436"/><stop offset="1" stop-color="#ff7a12"/></linearGradient>'''
def paracord(P,w=17):
    d=f"M{P[0][0]},{P[0][1]} "+spl(P)
    return f'<path d="{d}" fill="none" stroke="#000" stroke-width="{w+18}" stroke-linecap="round"/><path d="{d}" fill="none" stroke="#8d8d91" stroke-width="{w}" stroke-linecap="round"/><path d="{d}" fill="none" stroke="#fafafa" stroke-width="{w-5}" stroke-linecap="round"/><path d="{d}" fill="none" stroke="#ff7a12" stroke-width="{w-5}" stroke-dasharray="11 15"/>'
def fischio(x,y,k,rot):
    # anellino in x,y; bocchino verso destra in basso
    return f'<g transform="translate({x},{y}) scale({-k},{k}) rotate({rot}) translate(-318,-70)">{st.fischietto()}</g>'
if __name__=="__main__":
    b=cv2.imread("base.png").astype(np.float32); pelo=cane_alone(b.astype(np.uint8))
    rende(svg(st.cono(),DEF),"l_cono.png")
    cord='<clipPath id="fc"><path d="M286,1300 L350,1300 L470,1805 L470,1990 L160,1990 L168,1805Z"/></clipPath><g clip-path="url(#fc)">'+paracord([(214,1462),(243,1530),(266,1606),(291,1700),(317,1790)])+paracord([(422,1462),(393,1530),(371,1606),(347,1700),(321,1790)])+'</g>'
    rende(svg(cord+fischio(318,1806,.92,-27),DEF),"l_fischio.png")
    rende(svg(dd.cromo(dd.ric,"crR",16)+dd.cromo(dd.D("A"))+dd.stella(1000,1704,104,40),DEF),"l_d.png")
    rende(svg(f'<g transform="translate(482,2112) scale(1.0)">{sa.salto()}</g>'+scritte(),DEF),"l_basso.png")
    rende(svg(ex.frisbee(),DEF),"l_frisbee.png"); rende(svg(ex.manuel()+ex.christian(),DEF),"l_uomini.png")
    b=sopra(b,"l_cono.png",pelo)
    # il petto del cane sfuma nel nero in basso, come quello del gatto
    H=b.shape[0]; yy=np.arange(H,dtype=np.float32)[:,None]; xx=np.arange(b.shape[1],dtype=np.float32)[None]
    f=np.clip((yy-(1795+ (xx-430)*.42))/70,0,1)*((xx>424)&(xx<600)&(yy>1760)&(yy<1960)); b*=(1-.85*f)[...,None]
    for l in ("l_frisbee.png","l_uomini.png","l_fischio.png","l_d.png","l_basso.png"): b=sopra(b,l)
    cv2.imwrite("logo1.png",np.clip(b,0,255).astype(np.uint8)); cv2.imwrite("v1.png",cv2.resize(b,(1500,1500),interpolation=cv2.INTER_AREA))
    cv2.imwrite("v2.png",cv2.resize(b[1230:2500,60:1330],(1400,1400),interpolation=cv2.INTER_AREA))
