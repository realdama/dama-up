import sys,numpy as np,cv2
from PIL import Image,ImageFilter
from arte import *; import strumenti as st, salto as sa, d as dd
S=sys.argv[1]; A=S+"/wt/app-dama-grooming/"; P=A+"public/"
t=Image.open("logo-trasparente.png"); m=np.array(t.getchannel("A")); c,_=cv2.findContours((m>127).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE); cx,cy=1475.,1490.; q_=np.concatenate(c)[:,0].astype(float); R=np.hypot(q_[:,0]-cx,q_[:,1]-cy).max()+2; print("cerchio che contiene tutto: centro %.0f,%.0f raggio %.0f"%(cx,cy,R))
def quadro(lato,quota,fondo=None,nitido=0):
    """logo centrato: 'quota' = parte del lato occupata dal cerchio che contiene tutto"""
    k=lato*quota/2/R; L=int(round(lato*4/ max(1,lato/750))) ; L=max(lato,min(3000,lato*4)); kk=L*quota/2/R
    im=Image.new("RGBA",(L,L),fondo or (0,0,0,0)); s=t.resize((round(3000*kk),)*2,Image.LANCZOS); im.alpha_composite(s,(max(0,round(L/2-cx*kk)),max(0,round(L/2-cy*kk)))) if round(L/2-cx*kk)>=0 and round(L/2-cy*kk)>=0 else im.alpha_composite(s.crop((max(0,-round(L/2-cx*kk)),max(0,-round(L/2-cy*kk)),s.width,s.height)),(max(0,round(L/2-cx*kk)),max(0,round(L/2-cy*kk))))
    im=im.resize((lato,lato),Image.LANCZOS)
    if nitido: im=im.filter(ImageFilter.UnsharpMask(radius=.8,percent=nitido,threshold=2))
    return im
N=(0,0,0,255)
quadro(640,.995).save(P+"zampa-logo.webp",quality=90,alpha_quality=95,method=6)
quadro(320,.995,nitido=40).save(A+"logo.webp",quality=90,alpha_quality=95,method=6)
quadro(512,1.0,N).convert("RGB").save(P+"zampa-icon-512.png",optimize=True)
quadro(512,.86,N).convert("RGB").save(P+"zampa-icon-maskable-512.png",optimize=True)
quadro(192,1.0,N,55).convert("RGB").save(P+"zampa-icon-192.png",optimize=True)
quadro(180,.99,N,55).convert("RGB").save(P+"zampa-apple-touch-icon.png",optimize=True)
# linguetta del browser: D cromata e zampa, si legge anche a 16 pixel
Z=f'<g fill="url(#zO)">{st.ZAMPA}</g>'
fav=f'<rect width="512" height="512" rx="112" fill="#000"/><circle cx="256" cy="256" r="232" fill="#0b0b0c" stroke="#ff6a00" stroke-width="30"/><g transform="translate(256,268) scale(3.5)">{Z}</g>'
rende(svg(fav,st.DEF,512,512),"l_fav.png",512,512); Image.open("l_fav.png").resize((64,64),Image.LANCZOS).save(P+"zampa-favicon.png",optimize=True)
# segnalino delle notifiche Android: solo sagoma bianca su trasparente
rende(svg(f'<g transform="translate(48,48.5) scale(.80)" fill="#fff">{st.ZAMPA}</g>',"",96,96),"l_badge.png",96,96); Image.open("l_badge.png").save(P+"zampa-badge.png",optimize=True)
# stemma della sezione Addestramento
g='<radialGradient id="fa" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="#3a1c06"/><stop offset=".55" stop-color="#150a03"/><stop offset="1" stop-color="#000"/></radialGradient>'
cono=st.cono()
b=f'<circle cx="500" cy="500" r="494" fill="#000"/><circle cx="500" cy="500" r="462" fill="url(#fa)" stroke="#ff6a00" stroke-width="36"/><ellipse cx="546" cy="772" rx="300" ry="18" fill="#ff7a12" opacity=".20"/><g transform="translate(156,196) scale(1.56)">{sa.salto()}</g><g transform="translate(500,858) scale(.66)">{Z}</g>'
rende(svg(b,st.DEF+sa.DEFS+g,1000,1000),"l_add.png",1000,1000); Image.open("l_add.png").resize((640,640),Image.LANCZOS).save(P+"zampa-addestramento.webp",quality=90,alpha_quality=95,method=6)
import os
for f in sorted(os.listdir(P)): print(f,os.path.getsize(P+f)//1024,"KB")
W=Image.new("RGB",(1980,980),(38,38,42)); x=10
for f,s in (("zampa-logo.webp",520),("zampa-icon-512.png",420),("zampa-icon-maskable-512.png",420),("zampa-addestramento.webp",520)):
    q=Image.open(P+f).convert("RGBA").resize((s,s),Image.LANCZOS); W.paste(q,(x,10),q); x+=s+14
x=10
for f,s in (("zampa-icon-192.png",192),("zampa-apple-touch-icon.png",180),("zampa-favicon.png",64),("zampa-favicon.png",32),("zampa-favicon.png",16),("zampa-badge.png",96)):
    q=Image.open(P+f).convert("RGBA"); q=q.resize((s,s),Image.LANCZOS) if q.width!=s else q; W.paste(q,(x,560),q); x+=s+20
W.paste(Image.open("listino-nuovo.png").convert("RGB").resize((273,410),Image.LANCZOS),(1000,555)); W.paste(Image.open("listino-nuovo.png").convert("RGB").crop((340,250,1024,350)).resize((684,100)),(1285,555)); W.save("v9.png")
