from arte import *
DEFS='''
<linearGradient id="sO" gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="0" y2="245"><stop offset="0" stop-color="#ffb24d"/><stop offset=".42" stop-color="#ff9530"/><stop offset=".75" stop-color="#f4740f"/><stop offset="1" stop-color="#d95800"/></linearGradient>
<linearGradient id="sD" gradientUnits="userSpaceOnUse" x1="0" y1="130" x2="0" y2="255"><stop offset="0" stop-color="#8f3800"/><stop offset="1" stop-color="#b84a00"/></linearGradient>
<linearGradient id="sN" gradientUnits="userSpaceOnUse" x1="0" y1="30" x2="0" y2="140"><stop offset="0" stop-color="#3a3a3c"/><stop offset=".4" stop-color="#1b1b1c"/><stop offset="1" stop-color="#0c0c0d"/></linearGradient>
<linearGradient id="sW" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#dadadc"/><stop offset="1" stop-color="#77777b"/></linearGradient>
<linearGradient id="sL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".38" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>'''
CANE=path(
 [(443,76),(437,67),(421,61),(403,55),(391,48),(381,39)],                    # muso, stop, fronte
 [(381,39),(380,20),(374,-10)],[(374,-10),(364,8),(359,25)],                # orecchio davanti
 [(359,25),(354,6),(343,-14)],[(343,-14),(334,8),(331,30)],                 # orecchio dietro
 [(331,30),(321,42),(302,51),(276,56),(242,57),(208,60),(178,66),(153,77),(134,92)],   # collo, garrese, dorso, groppa
 [(134,92),(112,90),(84,82),(52,76),(22,78),(-2,88)],                       # coda
 [(-2,88),(18,95),(34,98)],[(34,98),(28,106)],[(28,106),(48,108),(62,112)],[(62,112),(58,120)],[(58,120),(82,124),(98,130)],[(98,130),(96,137)],[(96,137),(114,138)],
 [(114,138),(106,152),(94,166),(74,178),(57,187),(44,197),(28,212),(10,228),(-6,238)],  # coscia, garretto, piede
 [(-6,238),(2,247),(22,243)],[(22,243),(40,228),(60,213),(80,204),(106,198),(140,186),(166,168),(187,148)],
 [(187,148),(206,142),(234,145),(262,155),(288,163),(307,162)],              # pancia, petto
 [(307,162),(334,167),(360,172),(384,179),(404,186)],[(404,186),(418,184),(421,175)],[(421,175),(408,167),(388,161),(367,153),(350,145),(342,133)],   # zampa davanti
 [(342,133),(350,129)],[(350,129),(346,120)],[(346,120),(357,117)],[(357,117),(354,109)],[(354,109),(370,106),(392,103),(416,98),(431,92)],  # gola
 [(431,92),(441,86),(443,76)])
DIETRO=path([(168,148),(152,180),(130,198),(110,209),(88,226),(64,246)],[(64,246),(74,254),(93,248)],[(93,248),(118,228),(146,212),(176,194),(196,150)],[(196,150),(168,148)])
DAV=path([(306,150),(326,176),(350,194),(372,203),(390,216)],[(390,216),(403,212),(402,201)],[(402,201),(384,189),(366,177),(352,158),(338,136)],[(338,136),(306,150)])
# sella nera con bordo a ciuffi
SELLA=path([(331,30),(321,42),(302,51),(276,56),(242,57),(208,60),(178,66),(153,77),(134,92),(112,90),(84,82),(52,76),(22,78),(-2,88)],
 [(-2,88),(30,90)],[(30,90),(62,98)],[(62,98),(58,91)],[(58,91),(92,106)],[(92,106),(90,98)],[(90,98),(118,114)],[(118,114),(124,104)],[(124,104),(138,126)],[(138,126),(146,108)],[(146,108),(160,128)],[(160,128),(170,106)],
 [(170,106),(188,122)],[(188,122),(196,102)],[(196,102),(214,120)],[(214,120),(222,100)],[(222,100),(240,118)],[(240,118),(248,98)],[(248,98),(266,114)],[(266,114),(272,94)],[(272,94),(292,106)],[(292,106),(294,86)],[(294,86),(312,90)],[(312,90),(312,70)],[(312,70),(330,66)],[(330,66),(326,50)],[(326,50),(338,40)],[(338,40),(331,30)])
MUSO=path([(443,76),(437,67),(421,61),(408,58)],[(408,58),(402,72),(404,86),(398,101)],[(398,101),(416,98),(431,92)],[(431,92),(441,86),(443,76)])
def salto():
    s=''
    for p in (DIETRO,DAV,CANE): s+=f'<path d="{p}" fill="#000" stroke="#000" stroke-width="26" stroke-linejoin="round"/>'
    Y0,YB=262,352
    def palo(x): return (f'<path d="M{x-9},{Y0-12} L{x+9},{Y0-12} L{x+9},{YB} L{x-9},{YB}Z M{x-30},{YB+8} L{x+30},{YB+8} L{x+20},{YB-8} L{x-20},{YB-8}Z" fill="#000" stroke="#000" stroke-width="22" stroke-linejoin="round"/>',
        f'<path d="M{x-32},{YB+8} L{x+32},{YB+8} L{x+20},{YB-8} L{x-20},{YB-8}Z" fill="url(#sW)"/><rect x="{x-8}" y="{Y0-12}" width="16" height="{YB-Y0+8}" rx="4" fill="url(#sW)"/><rect x="{x-10}" y="{Y0-22}" width="20" height="14" rx="5" fill="#ff7a12"/><rect x="{x-10}" y="{Y0-22}" width="8" height="14" rx="4" fill="#ffc487"/>')
    A,B=palo(122),palo(384); s+=A[0]+B[0]
    def barra(y,h,n=9):
        w=262/n; t=f'<rect x="122" y="{y}" width="262" height="{h}" fill="#000" stroke="#000" stroke-width="18"/><rect x="122" y="{y}" width="262" height="{h}" fill="#f4f4f5"/>'
        t+=''.join(f'<rect x="{122+i*w:.1f}" y="{y}" width="{w:.1f}" height="{h}" fill="#ff6f0a"/>' for i in range(0,n,2))
        return t+f'<rect x="122" y="{y}" width="262" height="{h}" fill="url(#sL)"/>'
    s+=barra(Y0+6,18)+barra(Y0+48,12)+A[1]+B[1]
    s+=f'<path d="{DIETRO}" fill="url(#sD)"/><path d="{DAV}" fill="url(#sD)"/><path d="{CANE}" fill="url(#sO)"/>'
    s+=f'<path d="{SELLA}" fill="url(#sN)"/><path d="{MUSO}" fill="url(#sN)"/>'
    # pelo: pochi tratti scuri e chiari
    for a,b,c,d,col in ((150,150,128,170,"#a84300"),(170,140,156,158,"#a84300"),(196,128,190,140,"#c75a00"),(262,128,256,146,"#c75a00"),(288,122,286,150,"#c75a00"),(312,112,318,142,"#c75a00"),(332,92,338,118,"#c75a00"),(118,150,100,176,"#ffc27a"),(320,100,322,120,"#ffc27a"),(350,70,356,96,"#ffc27a")):
        s+=f'<path d="M{a},{b} Q{(a+c)/2+5},{(b+d)/2} {c},{d}" fill="none" stroke="{col}" stroke-width="2.6" stroke-opacity=".8" stroke-linecap="round"/>'
    # luce bianca sul bordo alto come nel cane grande
    dorso="M331,30 "+spl([(331,30),(321,42),(302,51),(276,56),(242,57),(208,60),(178,66),(153,77),(134,92),(112,90),(84,82),(52,76),(22,78),(-2,88)])
    testa="M437,67 "+spl([(437,67),(421,61),(403,55),(391,48),(381,39)]); 
    s+=f'<path d="{dorso}" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><path d="{testa}" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M343,-14 L334,8 L331,30 M374,-10 L364,8" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
    s+='<path d="M373,4 Q377,18 376,32 Q368,24 367,14Z" fill="#7d3000"/><path d="M344,2 Q351,14 353,27 Q344,22 339,16Z" fill="#7d3000"/><ellipse cx="392" cy="60" rx="5" ry="4" fill="#0a0a0a"/><circle cx="393.5" cy="58.5" r="1.6" fill="#8dff5a"/>'
    return s
if __name__=="__main__":
    rende(svg(f'<rect width="1400" height="1060" fill="#000"/><g transform="translate(70,80) scale(2.55)">{salto()}</g><g transform="translate(1235,50) scale(.3)">{salto()}</g><g transform="translate(1250,240) scale(.16)">{salto()}</g>',DEFS,1400,1060),"t_salto.png",1400,1060)
