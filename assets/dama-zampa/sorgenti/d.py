import sys; from arte import *
# ---- nuova D: stessa curva alta, pancia chiusa, asta inclinata come "ama" ----
K=.554; FY=2057; FXL=744; FXR=866          # piede dell'asta
def asta(x,y): return (x+K*(FY-y),y)
CURVA=[asta(FXR,2028),(935,2025),(998,2008),(1055,1978),(1098,1940),(1126,1899),(1143,1854),(1146,1814),(1138,1780),(1112,1751),(1068,1729),(1021,1720),(953,1721),(884,1733),(816,1754),(754,1786),(714,1822),(692,1860),(686,1893),(680,1918),(664,1937),(640,1944),(615,1935),(596,1912),(588,1880),
 (598,1844),(634,1800),(684,1761),(748,1732),(816,1710),(884,1697),(953,1691),(1021,1690),(1089,1696),(1142,1711),(1196,1741),(1232,1782),(1248,1827),(1248,1862),(1236,1904),(1208,1951),(1157,1996),(1100,2026),(1040,2044),(960,2054),(870,2057)]
def D(tipo):
    if tipo=="A": topL,topR=asta(FXL,1764),asta(FXR+2,1758)          # asta staccata dalla curva
    else: topL,topR=asta(FXL,1716),asta(FXR,1716)                       # asta unita alla curva
    return path([(FXL,FY),topL],[topL,topR],[topR,asta(FXR,2028)],CURVA,[(870,2057),(FXL,FY)])
# ricciolo in basso: specchio di quello della "a" finale
ric=path([(708,2068),(654,2038),(574,2013),(494,2003),(432,2013),(378,2048),(347,2106),(343,2150),(356,2190),(386,2214)],[(386,2214),(377,2180),(374,2132),(388,2096),(424,2064),(474,2045),(536,2041),(610,2049),(708,2068)])
grad='''<linearGradient id="cr" gradientUnits="userSpaceOnUse" x1="0" y1="1690" x2="0" y2="2060"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#fbfbfb"/><stop offset=".60" stop-color="#ececec"/><stop offset=".70" stop-color="#cfcfcf"/><stop offset=".775" stop-color="#a6a6a6"/><stop offset=".82" stop-color="#b9b9b9"/><stop offset=".90" stop-color="#ededed"/><stop offset="1" stop-color="#fff"/></linearGradient>
<linearGradient id="crR" gradientUnits="userSpaceOnUse" x1="0" y1="2000" x2="0" y2="2215"><stop offset="0" stop-color="#fff"/><stop offset=".30" stop-color="#f4f4f4"/><stop offset=".55" stop-color="#b4b4b4"/><stop offset=".68" stop-color="#c9c9c9"/><stop offset="1" stop-color="#fff"/></linearGradient>
<linearGradient id="om" gradientUnits="userSpaceOnUse" x1="0" y1="1690" x2="0" y2="2070"><stop offset="0" stop-color="#8f8f8f"/><stop offset=".5" stop-color="#e8e8e8"/><stop offset="1" stop-color="#bdbdbd"/></linearGradient>
<radialGradient id="gl"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>'''
def cromo(p,fill="cr",alone=26):
    return f'''<path d="{p}" fill="#000" stroke="#000" stroke-width="{alone*2}" stroke-linejoin="round"/>
<path d="{p}" transform="translate(6.5,7)" fill="url(#om)"/><path d="{p}" transform="translate(2,2.2)" fill="#000" stroke="#000" stroke-width="5" stroke-linejoin="round"/>
<path d="{p}" fill="url(#{fill})"/><path d="{p}" fill="none" stroke="#fff" stroke-width="2.4" stroke-opacity=".85" stroke-linejoin="round"/>'''
def stella(x,y,a,b,s=.1):
    P=[]; import math
    q=lambda dx,dy:(x+dx,y+dy)
    d=f"M{x},{y-a} Q{x+b*s},{y-a*s} {x+b},{y} Q{x+b*s},{y+a*s} {x},{y+a} Q{x-b*s},{y+a*s} {x-b},{y} Q{x-b*s},{y-a*s} {x},{y-a}Z"
    return f'<ellipse cx="{x}" cy="{y}" rx="{b*.95}" ry="{a*.5}" fill="url(#gl)"/><path d="{d}" fill="#fff"/>'
if __name__=="__main__":
    from PIL import Image
    body=cromo(ric,"crR",16)+cromo(D("A"))+stella(1000,1704,104,40)
    rende(svg(body,grad),"d.png")
    b=Image.open("base.png").convert("RGBA"); b.alpha_composite(Image.open("d.png")); b.convert("RGB").save("prova_d.png")
    b.convert("RGB").crop((250,1600,2700,2400)).resize((1960,640),Image.LANCZOS).save("v_d.png")
