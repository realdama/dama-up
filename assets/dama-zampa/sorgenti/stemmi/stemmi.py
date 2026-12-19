# stemmi delle sezioni fatti con i pezzi del logo: pastore tedesco = Addestramento, gatto e tosatrice = Toelettatura
import cv2,numpy as np,cairocffi as cairo,math
N=1000; C=(500,512); RI,RO=418,456; LIM=496
Y,X=np.mgrid[0:N,0:N].astype(np.float32); D=np.hypot(X-C[0],Y-C[1])
def liscio(d,r): return np.clip(r+0.75-d,0,1)
def posa(nome,box0,s,da,a):
    im=cv2.imread(f'/tmp/zz/{nome}.png',cv2.IMREAD_UNCHANGED).astype(np.float32)/255; pre=im.copy(); pre[:,:,:3]*=im[:,:,3:]
    M=np.float32([[s,0,a[0]-(da[0]-box0[0])*s],[0,s,a[1]-(da[1]-box0[1])*s]]); return cv2.warpAffine(pre,M,(N,N),flags=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC,borderValue=(0,0,0,0)).clip(0,1)
def gira(nome,centro,s,ang,a): # come posa, ma ruotata attorno a un punto (gradi antiorari)
    im=cv2.imread(f'/tmp/zz/{nome}.png',cv2.IMREAD_UNCHANGED).astype(np.float32)/255; im[:,:,:3]*=im[:,:,3:]; M=cv2.getRotationMatrix2D(centro,ang,s); M[:,2]+=np.array(a)-np.array(centro); return cv2.warpAffine(im,M,(N,N),flags=cv2.INTER_CUBIC,borderValue=(0,0,0,0)).clip(0,1)
def sopra(sotto,c): a=c[:,:,3:]; o=np.empty_like(sotto); o[:,:,:3]=c[:,:,:3]+sotto[:,:,:3]*(1-a); o[:,:,3:]=a+sotto[:,:,3:]*(1-a); return o
def tinta(a,bgr): return np.dstack([a*bgr[0]/255,a*bgr[1]/255,a*bgr[2]/255,a])
def bordo(a,px): k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*px+1,2*px+1)); return cv2.GaussianBlur(cv2.dilate(a,k),(0,0),0.8)
def con_bordi(c,chiaro=3,nero=11): # filo chiaro e contorno nero, come le figure del logo
    a=c[:,:,3]; o=tinta(bordo(a,nero),(8,6,6)); o=sopra(o,tinta(bordo(a,chiaro),(232,240,246))); return sopra(o,c)
def zampa(cx,cy,g):
    su=cairo.ImageSurface(cairo.FORMAT_ARGB32,N,N); x=cairo.Context(su)
    def segno():
        for ex,ey in ((5.5,9.5),(9.6,4.8),(14.4,4.8),(18.5,9.5)): x.save(); x.translate(ex,ey); x.scale(2.3,3); x.new_sub_path(); x.arc(0,0,1,0,2*math.pi); x.restore()
        x.move_to(12,11); x.rel_curve_to(-3.5,0,-7,4.5,-7,7.5); x.rel_curve_to(0,2,1.6,3,3.5,3); x.rel_curve_to(1.5,0,2.3,-.8,3.5,-.8); x.rel_curve_to(1.2,0,2,.8,3.5,.8); x.rel_curve_to(1.9,0,3.5,-1,3.5,-3); x.rel_curve_to(0,-3,-3.5,-7.5,-7,-7.5); x.close_path()
    x.translate(cx-12*g,cy-12*g); x.scale(g,g); x.set_line_join(cairo.LINE_JOIN_ROUND)
    for w,c in ((5.6,(0.03,0.025,0.025)),(3.6,(0.96,0.94,0.91)),(2.2,(0.05,0.035,0.03))): segno(); x.set_source_rgb(*c); x.set_line_width(w); x.stroke_preserve(); x.fill()
    g1=cairo.LinearGradient(0,2,0,22); g1.add_color_stop_rgb(0,1,.72,.25); g1.add_color_stop_rgb(.5,1,.53,.07); g1.add_color_stop_rgb(1,.93,.35,.02); segno(); x.set_source(g1); x.fill()
    return np.frombuffer(su.get_data(),np.uint8).reshape(N,N,4).astype(np.float32)/255
def stemma(strati,out,paw=(500,908,7.4)):
    o=tinta(liscio(D,LIM-12),(7,6,6)); caldo=np.clip(1-np.hypot(X-500,Y-560)/470,0,1)**1.6; d=liscio(D,RI+6); o=sopra(o,np.dstack([d*(.03+.02*caldo),d*(.03+.13*caldo),d*(.035+.33*caldo),d]))
    anello=liscio(D,RO)-liscio(D,RI); luce=.5-.5*(Y-C[1])/RO; anello_c=np.dstack([anello*(0+.03*luce),anello*(.36+.14*luce),anello*(.93+.07*luce),anello]); o=sopra(o,anello_c)
    libero=np.clip((540-Y)/40,0,1); clip=np.maximum(liscio(D,RI+2),liscio(D,LIM)*libero)[:,:,None] # in alto le figure escono dal cerchio, come nel logo
    for s in strati: dentro=isinstance(s,tuple); s=s[0] if dentro else s; o=sopra(o,con_bordi(s)*(liscio(D,RI+2)[:,:,None] if dentro else clip)) # dentro: esce da dietro l'anello
    o=sopra(o,anello_c*np.clip(1-libero,0,1)[:,:,None]); o=sopra(o,zampa(*paw))
    a=o[:,:,3:]; r=np.dstack([np.where(a>1e-4,o[:,:,:3]/np.maximum(a,1e-4),0),a]); r=(r.clip(0,1)*255+.5).astype(np.uint8); cv2.imwrite(out,r); return r
A=stemma([(sopra(posa('cordino',(210,1480),1.06,(317,1775),(771,338)),gira('fischio',(243.5,141),1.06,58,(808,440))),1),posa('cane',(400,980),1.24,(745,1322),(470,512))],'/tmp/zz/st-addestramento.png')
T=stemma([posa('tosatrice',(2290,1320),1.0,(2600,1400),(842,300)),posa('gatto',(1740,1240),1.42,(2118,1512),C)],'/tmp/zz/st-toelettatura.png')
bg=np.full((1040,2080,3),(28,26,26),np.uint8)
for i,r in enumerate((A,T)): a=r[:,:,3:]/255; bg[20:1020,20+i*1040:1020+i*1040]=(r[:,:,:3]*a+bg[20:1020,20+i*1040:1020+i*1040]*(1-a)).astype(np.uint8)
cv2.imwrite('/tmp/zz/stemmi.png',cv2.resize(bg,(1560,780),interpolation=cv2.INTER_AREA))
