# addestramento in primo piano: riportello al posto del pettine grande, guinzaglio al posto dei pettini nel taschino
import numpy as np,cv2
from arte import *; import strumenti as st
CX,CY=1475.,1532.
_R=None
def _raggi():
    """raggi dell'anello a destra, misurati dove e' libero e interpolati sotto il pettine"""
    global _R
    if _R is not None: return _R
    o=cv2.imread("orig.png").astype(np.float32); th=[];ri=[];ro=[]
    for a in np.arange(-16,34,.4):
        if 2.2<a<17: continue
        rr=np.arange(1280,1440,.25); t=np.radians(a); v=cv2.remap(o,(CX+rr*np.cos(t)).astype(np.float32)[None],(CY+rr*np.sin(t)).astype(np.float32)[None],cv2.INTER_LINEAR)[0]
        e=np.flatnonzero((v[:,2]>127)&(v[:,0]<70)&(v[:,1]<130))
        if len(e)<160: continue
        g=max(np.split(e,np.flatnonzero(np.diff(e)>2)+1),key=len)
        if 46<len(g)*.25<66: th.append(a);ri.append(rr[g[0]]);ro.append(rr[g[-1]])
    th=np.array(th); _R=(np.polyfit(th-9,ri,3),np.polyfit(th-9,ro,3)); print("anello destro: %d punti, scarto %.2f / %.2f px"%(len(th),np.abs(np.polyval(_R[0],th-9)-ri).mean(),np.abs(np.polyval(_R[1],th-9)-ro).mean())); return _R
def pulisci(b,k=1):
    """toglie il pettine grande (e rifa' l'anello) e i due pettini del taschino"""
    H,W=b.shape[:2]; P=lambda q:np.round(np.array(q,float)*k).astype(np.int32)
    m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[P([(2452,1994),(2500,2009),(2542,2028),(2576,2054),(2600,2086),(2616,2118),(2650,2118),(2760,1900),(2900,1900),(2900,1588),(2742,1588),(2702,1622)])],1); b[m>0]=0
    qi,qo=_raggi(); y0,y1,x0,x1=[int(v*k) for v in (1556,1936,2700,2900)]; yy,xx=np.mgrid[y0:y1,x0:x1].astype(np.float32); yy=(yy-(k-1)/2)/k; xx=(xx-(k-1)/2)/k
    an=np.degrees(np.arctan2(yy-CY,xx-CX)); r=np.hypot(xx-CX,yy-CY); al=np.clip((r-np.polyval(qi,an-9)+.3)*k+.5,0,1)*np.clip((np.polyval(qo,an-9)+.3-r)*k+.5,0,1)
    al=cv2.GaussianBlur(al.astype(np.float32),(0,0),.9*k)*np.clip((yy-1562)/16,0,1)*np.clip((1928-yy)/16,0,1); z=b[y0:y1,x0:x1].astype(np.float32); b[y0:y1,x0:x1]=np.clip(z*(1-al[...,None])+np.array([3,100,254],np.float32)*al[...,None]+.5,0,255).astype(np.uint8)
    # ricciolo destro: via quello con i segni del pettine, si ridisegna vettoriale (gemello del sinistro)
    m[:]=0; cv2.fillPoly(m,[P([(2226,2080),(2238,2062),(2300,2031),(2350,2013),(2400,2001),(2440,1996),(2500,2004),(2560,2030),(2602,2080),(2618,2124),(2612,2170),(2594,2206),(2566,2232),(2536,2232),(2540,2160),(2512,2112),(2440,2078),(2350,2068),(2270,2078)])],1); b[m>0]=0
    # taschino: tessuto scuro ricostruito dai bordi (non dalla fascia arancione)
    X0,Y0,X1,Y1=1150,1100,1470,1420; z=cv2.resize(b[Y0*k:Y1*k,X0*k:X1*k],(80,80),interpolation=cv2.INTER_AREA); s=.25; Q=lambda q:np.round((np.array(q,float)-[X0,Y0])*s).astype(np.int32)
    poly=[(1200,1166),(1262,1166),(1296,1158),(1340,1128),(1432,1158),(1426,1210),(1376,1386),(1196,1380)]; mm=np.zeros((80,80),np.uint8); cv2.fillPoly(mm,[Q(poly)],1); mm=cv2.dilate(mm,np.ones((3,3),np.uint8)); mm[Q([(1200,1372)])[0][1]:]=1; mm[(z.max(2)>70)]=1; mm=cv2.dilate(mm,np.ones((3,3),np.uint8))
    f=cv2.inpaint(z,mm,5,cv2.INPAINT_NS); f=cv2.GaussianBlur(f,(0,0),2.2); f=cv2.resize(f,None,fx=4*k,fy=4*k,interpolation=cv2.INTER_CUBIC).astype(np.float32)
    al=np.zeros((H,W),np.uint8); cv2.fillPoly(al,[P(poly)],255); al=cv2.GaussianBlur(al[Y0*k:Y1*k,X0*k:X1*k],(0,0),1.2*k).astype(np.float32)[...,None]/255
    # non sporcare la fascia del taschino
    yy,xx=np.mgrid[Y0*k:Y1*k,X0*k:X1*k].astype(np.float32)/k; al*=np.clip((1381.5+(xx-1200)*.028-yy)*k,0,1)[...,None]
    z=b[Y0*k:Y1*k,X0*k:X1*k].astype(np.float32); b[Y0*k:Y1*k,X0*k:X1*k]=np.clip(z*(1-al)+f*al+.5,0,255).astype(np.uint8); return b
def vela_ricciolo(k=1):
    """sagoma del ricciolo della 'a': il riportello ci passa dietro"""
    o=cv2.imread("orig.png"); mx=o.max(2).astype(int); g=((mx>60)&((mx-o.min(2))<40)).astype(np.uint8); z=np.zeros_like(g); cv2.fillPoly(z,[np.array([(2180,1996),(2454,1996),(2500,2009),(2542,2028),(2576,2054),(2600,2086),(2616,2118),(2630,2230),(2180,2230)],np.int32)],1); g=cv2.morphologyEx(g*z,cv2.MORPH_CLOSE,np.ones((25,25),np.uint8)); g=cv2.dilate(g,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(19,19))).astype(np.float32)
    if k!=1: g=cv2.resize(g,None,fx=k,fy=k,interpolation=cv2.INTER_LINEAR)
    return cv2.GaussianBlur(g,(0,0),1.1*k)
DEF='''
<linearGradient id="lg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe3ae"/><stop offset=".35" stop-color="#f2bd74"/><stop offset=".75" stop-color="#d68f42"/><stop offset="1" stop-color="#a8622a"/></linearGradient>
<linearGradient id="lg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0cf"/><stop offset=".28" stop-color="#f0bb74"/><stop offset=".62" stop-color="#b9732f"/><stop offset="1" stop-color="#6d3a12"/></linearGradient>
<linearGradient id="lgO" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffab4d"/><stop offset=".45" stop-color="#ff7a12"/><stop offset="1" stop-color="#c24a00"/></linearGradient>
<linearGradient id="mo" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#dcdcde"/><stop offset=".7" stop-color="#8f8f93"/><stop offset="1" stop-color="#d6d6d8"/></linearGradient>'''
def riportello():
    """riportello in legno per l'obbedienza, coordinate locali, lungo circa 380"""
    def testa(s):
        a,b=s*88,s*190; return path([(a,-64),(s*96,-76),(s*130,-84),(s*172,-84)],[(s*172,-84),(b-s*2,-80),(b,-62)],[(b,-62),(s*194,0),(b,62)],[(b,62),(b-s*2,80),(s*172,84)],[(s*172,84),(s*130,84),(s*96,76),(a,64)],[(a,64),(s*83,0),(a,-64)])
    T=[testa(-1),testa(1)]; G="M-104,-27 Q0,-17 104,-27 L104,27 Q0,17 -104,27Z"; s=''
    for p in T+[G]: s+=f'<path d="{p}" fill="#000" stroke="#000" stroke-width="30" stroke-linejoin="round"/><path d="{p}" transform="translate(-7,9)" fill="#000" stroke="#000" stroke-width="26" stroke-linejoin="round"/>'
    for p in T+[G]: s+=f'<path d="{p}" transform="translate(-7,9)" fill="#6b3610"/><path d="{p}" transform="translate(-3.5,4.5)" fill="#8f4f1c"/>'
    s+=f'<path d="{G}" fill="url(#lg2)"/><path d="M-84,-16 Q0,-7 84,-16" fill="none" stroke="#fff3da" stroke-width="5" stroke-linecap="round"/><path d="M-80,3 Q0,9 80,2 M-70,12 Q0,15 74,12" fill="none" stroke="#8a4c1a" stroke-width="2.4" stroke-opacity=".7"/>'
    for i,(p,v) in enumerate(zip(T,(-1,1))):
        s+=f'<clipPath id="rt{i}"><path d="{p}"/></clipPath><path d="{p}" fill="url(#lg1)"/><g clip-path="url(#rt{i})"><rect x="{v*139-31}" y="-90" width="62" height="180" fill="url(#lgO)"/><rect x="{v*139-37}" y="-90" width="5" height="180" fill="#fff4de"/><rect x="{v*139+32}" y="-90" width="5" height="180" fill="#fff4de"/>'
        for dx,c in ((-44,.55),(-49,.4),(44,.55),(49,.4)): s+=f'<path d="M{v*139+dx},-84 Q{v*139+dx+4},-30 {v*139+dx-2},10 T{v*139+dx+2},84" fill="none" stroke="#9c5a22" stroke-width="2.6" stroke-opacity="{c}"/>'
        s+=f'</g><g transform="translate({v*139},0) rotate(50) scale(.58)" fill="#1a0d05">{st.ZAMPA}</g><path d="{p}" fill="none" stroke="#5a2c0c" stroke-width="3" stroke-opacity=".7"/>'
    s+='<path d="M-186,-68 Q-182,-79 -172,-80 L-132,-80 Q-110,-78 -96,-72 M96,-72 Q110,-78 132,-80 L172,-80 Q184,-78 187,-64 L190,-6" fill="none" stroke="#fff" stroke-width="6.5" stroke-linecap="round"/>'; return s
def nastro(P,w=27,tono=0):
    d=f"M{P[0][0]},{P[0][1]} "+spl(P); a,b=(("#b34400","#ff7f17") if not tono else ("#8a3300","#e8640a"))
    return f'<path d="{d}" fill="none" stroke="#000" stroke-width="{w+13}"/><path d="{d}" fill="none" stroke="{a}" stroke-width="{w}"/><path d="{d}" fill="none" stroke="{b}" stroke-width="{w-7}"/><path d="{d}" fill="none" stroke="#ffc88a" stroke-width="{w-18}" stroke-opacity=".55"/><path d="{d}" fill="none" stroke="#fff6e8" stroke-width="3" stroke-dasharray="10 7"/>'
def moschettone():
    """moschettone da guinzaglio, anello in 0,0"""
    G="M-14,56 C-34,66 -40,92 -36,116 C-31,144 -8,156 10,148 C28,140 35,120 32,98"; s=''
    q=lambda c,w,x='':f'<path d="{G}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" {x}/>'
    L="M32,96 L17,55"
    s+='<circle r="19" fill="none" stroke="#000" stroke-width="25"/><rect x="-18" y="18" width="36" height="42" rx="9" fill="#000" stroke="#000" stroke-width="13"/>'+q("#000",28)+f'<path d="{L}" stroke="#000" stroke-width="26" stroke-linecap="round"/><circle cx="38" cy="72" r="13" fill="#000"/>'
    s+='<circle r="19" fill="none" stroke="#86868a" stroke-width="12"/><circle r="19" cx="-.8" cy="-.8" fill="none" stroke="#f4f4f5" stroke-width="6"/>'
    s+=f'<path d="{L}" stroke="#7d7d81" stroke-width="13" stroke-linecap="round"/><path d="{L}" stroke="#dededf" stroke-width="7" stroke-linecap="round"/><circle cx="37" cy="72" r="8" fill="#c9c9cc"/><circle cx="35" cy="70" r="3" fill="#fff"/>'
    s+=q("#77777b",16)+q("#d9d9db",11)+q("#fff",4,'transform="translate(-2.5,-2)"')+'<rect x="-18" y="18" width="36" height="42" rx="9" fill="url(#mo)"/><path d="M-18,30 H18 M-18,48 H18" stroke="#6a6a6e" stroke-width="3"/><path d="M-10,23 V55" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'
    return s
def guinzaglio():
    # giri che escono dal taschino (tagliati sul bordo della fascia) e il capo con il moschettone che scende davanti
    F=[(1286,1410),(1288,1338),(1281,1284),(1257,1259),(1233,1275),(1226,1322),(1226,1385),(1227,1424)]; w=24
    s='<clipPath id="tk"><path d="M1150,1050 L1460,1050 L1460,1391 L1372,1387.5 L1200,1381 L1150,1380Z"/></clipPath><clipPath id="tf"><path d="M1150,1300 L1256,1300 L1256,1500 L1150,1500Z"/></clipPath><g clip-path="url(#tk)">'
    s+=nastro([(1347,1410),(1360,1304),(1354,1234),(1326,1196),(1290,1208),(1270,1270),(1266,1410)],w,1)+nastro([(1222,1410),(1216,1304),(1230,1228),(1264,1192),(1300,1214),(1314,1290),(1311,1410)],w)+nastro(F,w,1)+'</g>'
    s+=f'<g clip-path="url(#tf)">{nastro(F,w,1)}</g><rect x="1208" y="1410" width="38" height="24" rx="6" fill="#141415" stroke="#000" stroke-width="8"/><rect x="1208" y="1410" width="38" height="24" rx="6" fill="#2a2a2d"/><path d="M1213,1416 H1241 M1213,1428 H1241" stroke="#ff9a3d" stroke-width="3" stroke-dasharray="5 3"/>'
    return s+f'<g transform="translate(1227,1454) scale(.86)">{moschettone()}</g>'
