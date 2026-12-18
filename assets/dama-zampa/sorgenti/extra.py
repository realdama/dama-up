# fischietti al collo di Manuel e Christian + frisbee in volo
from arte import *; import strumenti as st
DEF='''
<linearGradient id="zF" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc06a"/><stop offset=".30" stop-color="#ff8f24"/><stop offset=".70" stop-color="#ff6a00"/><stop offset="1" stop-color="#d84f00"/></linearGradient>
<linearGradient id="zB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff9a3d"/><stop offset=".25" stop-color="#b84400"/><stop offset=".65" stop-color="#7d2b00"/><stop offset="1" stop-color="#e06410"/></linearGradient>
<radialGradient id="zC" cx=".38" cy=".30" r=".9"><stop offset="0" stop-color="#3b3b3e"/><stop offset=".5" stop-color="#171718"/><stop offset="1" stop-color="#050505"/></radialGradient>
<linearGradient id="sc1" gradientUnits="userSpaceOnUse" x1="415" y1="1010" x2="520" y2="810"><stop offset="0" stop-color="#ff7a12" stop-opacity="0"/><stop offset="1" stop-color="#ff8a1f" stop-opacity=".95"/></linearGradient>
<linearGradient id="sc2" gradientUnits="userSpaceOnUse" x1="405" y1="1010" x2="490" y2="810"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".95"/></linearGradient>'''
def corda(P,w):
    d=f"M{P[0][0]},{P[0][1]} "+spl(P)
    return (f'<path d="{d}" fill="none" stroke="#000" stroke-width="{w+11}" stroke-linecap="butt"/>',
            f'<path d="{d}" fill="none" stroke="#85858a" stroke-width="{w}"/><path d="{d}" fill="none" stroke="#fbfbfb" stroke-width="{w-3.5}"/><path d="{d}" fill="none" stroke="#ff7a12" stroke-width="{w-3.5}" stroke-dasharray="{w*.75:.1f} {w:.1f}"/>')
def collo(idn,clip,strands,w,x,y,k,rot,specchio=1):
    a=[corda(p,w) for p in strands]
    c=f'<clipPath id="{idn}"><path d="{clip}"/></clipPath><g clip-path="url(#{idn})">'+''.join(q[0] for q in a)+''.join(q[1] for q in a)+'</g>'
    return c+f'<g transform="translate({x},{y}) scale({k*specchio},{k}) rotate({rot}) translate(-318,-70)">{st.fischietto()}</g>'
def manuel():
    return collo("cM","M1003,880 L1011,951 L985,954 L900,1420 L1260,1420 L1260,953 L1098,947 L1109,890Z",
        [[(998,880),(1010,950),(1017,1036),(1035,1110)],[(1114,878),(1096,952),(1074,1036),(1045,1110)]],12.5,1040,1119,.56,-56)
def christian():
    return collo("cC","M1997,772 L2004,823 L1940,828 L1940,1240 L2300,1240 L2300,842 L2049,838 L2054,786Z",
        [[(1994,785),(2014,842),(2046,894),(2079,938)],[(2060,786),(2058,850),(2072,900),(2089,938)]],10.5,2085,947,.45,-88)
def scia(P0,P1,P2,w,grad):
    """scia a punta: larga vicino al disco, sottile in coda"""
    import math
    n=math.hypot(P1[0]-P0[0],P1[1]-P0[1]); nx,ny=-(P1[1]-P0[1])/n*w/2,(P1[0]-P0[0])/n*w/2
    return f'<path d="M{P0[0]+nx:.1f},{P0[1]+ny:.1f} Q{P1[0]+nx*.8:.1f},{P1[1]+ny*.8:.1f} {P2[0]},{P2[1]} Q{P1[0]-nx*.8:.1f},{P1[1]-ny*.8:.1f} {P0[0]-nx:.1f},{P0[1]-ny:.1f}Z" fill="url(#{grad})"/>'
def frisbee(cx=655,cy=766,r=190,schiaccia=.41,rot=-19):
    import math
    T=lambda dy=0:f'translate({cx},{cy+dy}) rotate({rot}) scale(1,{schiaccia})'; sp=15
    c=lambda q,f,dy=0,x='':f'<g transform="{T(dy)}"><circle r="{q:.1f}" fill="{f}" {x}/></g>'
    s=scia((500,800),(428,872),(398,992),24,"sc1")+scia((486,850),(440,920),(430,1046),11,"sc2")+scia((540,872),(480,930),(466,1030),18,"sc1")+scia((470,790),(404,842),(372,930),8,"sc2")
    s+=c(r+15,"#000",sp)+c(r+15,"#000")
    # labbro inferiore arrotondato
    for i in range(8): s+=c(r-.5*(i/7)**2*9,"url(#zB)",sp*(1-i/7)) if False else ''
    s+=c(r*.972,"#6d2500",sp)+c(r*.99,"url(#zB)",sp*.62)+c(r,"url(#zB)",sp*.3)+c(r*.975,"none",sp*.98,'stroke="#ff9a3d" stroke-width="4" stroke-opacity=".55"')
    s+=c(r,"url(#zF)")+c(r-4,"none",0,'stroke="#ffd9ab" stroke-width="6" stroke-opacity=".95"')
    for q,dy,col,w,o in ((.87,-2,"#b14300",7,.8),(.84,-3,"#ffc88f",4,.85),(.75,-5,"#b14300",6,.65),(.72,-6,"#ffc88f",4,.75)): s+=c(r*q,"none",dy,f'stroke="{col}" stroke-width="{w}" stroke-opacity="{o}"')
    s+=c(r*.57,"#7a2c00",-5)+c(r*.55,"url(#zC)",-8)+c(r*.55,"none",-8,'stroke="#f4f4f5" stroke-width="7"')
    s+=f'<g transform="{T(-9)}"><g scale="1" transform="scale(1.72) translate(0,-1)" fill="url(#zO)">{st.ZAMPA}</g></g>'
    def arco(q,a0,a1,w,col,o,dy=0):
        P=[]
        for i in range(15):
            a=math.radians(a0+(a1-a0)*i/14); x,y=q*math.cos(a),q*math.sin(a)*schiaccia; t=math.radians(rot); P.append((cx+x*math.cos(t)-y*math.sin(t),cy+dy+x*math.sin(t)+y*math.cos(t)))
        return f'<path d="M{P[0][0]:.1f},{P[0][1]:.1f} {spl(P)}" fill="none" stroke="{col}" stroke-width="{w}" stroke-opacity="{o}" stroke-linecap="round"/>'
    return s+arco(r+1,176,318,6.5,"#fff",1)+arco(r*.935,200,268,10,"#fff",.8,-1)+arco(r*.64,205,255,5,"#fff",.55,-7)+arco(r*.935,18,66,7,"#ffe2bd",.6,-1)+arco(r*.98,60,118,4,"#ffb45e",.8,sp*.8)
if __name__=="__main__":
    from PIL import Image
    D=st.DEF+DEF; rende(svg(manuel()+christian(),D),"l_uomini.png"); rende(svg(frisbee(),D),"l_frisbee.png")
    b=Image.open("logo-v1-nero.png").convert("RGBA")
    for l in ("l_frisbee.png","l_uomini.png"): b.alpha_composite(Image.open(l))
    b=b.convert("RGB"); b.save("prova_extra.png"); b.resize((1500,1500),Image.LANCZOS).save("w1.png")
    im=Image.new("RGB",(1900,1000)); im.paste(b.crop((340,560,1300,1280)).resize((1100,825),Image.LANCZOS),(0,0)); im.paste(b.crop((1760,640,2360,1240)).resize((790,790),Image.LANCZOS),(1105,0)); im.save("w2.png")
