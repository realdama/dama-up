from arte import *
# zampetta: stesse proporzioni di quella del logo, centro 0,0, larga circa 100
ZAMPA='<ellipse cx="-37" cy="-12" rx="13.5" ry="19" transform="rotate(-22 -37 -12)"/><ellipse cx="-14" cy="-36" rx="14" ry="21" transform="rotate(-6 -14 -36)"/><ellipse cx="14" cy="-36" rx="14" ry="21" transform="rotate(6 14 -36)"/><ellipse cx="37" cy="-12" rx="13.5" ry="19" transform="rotate(22 37 -12)"/><path d="M0,-8 C14,-8 20,4 28,16 C38,30 34,44 18,44 C10,44 6,40 0,40 C-6,40 -10,44 -18,44 C-34,44 -38,30 -28,16 C-20,4 -14,-8 0,-8Z"/>'
DEF='''
<linearGradient id="cB" x1="0" x2="1"><stop offset="0" stop-color="#ff8a2a"/><stop offset=".16" stop-color="#ffb066"/><stop offset=".30" stop-color="#ff8317"/><stop offset=".62" stop-color="#ef5f00"/><stop offset=".86" stop-color="#a83a00"/><stop offset="1" stop-color="#d95700"/></linearGradient>
<linearGradient id="cW" x1="0" x2="1"><stop offset="0" stop-color="#dcdcdc"/><stop offset=".16" stop-color="#ffffff"/><stop offset=".40" stop-color="#f1f1f1"/><stop offset=".70" stop-color="#b4b4b4"/><stop offset=".9" stop-color="#6f6f6f"/><stop offset="1" stop-color="#a9a9a9"/></linearGradient>
<linearGradient id="cP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4a4d"/><stop offset=".35" stop-color="#1c1c1e"/><stop offset="1" stop-color="#060606"/></linearGradient>
<linearGradient id="fM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".30" stop-color="#e4e4e6"/><stop offset=".52" stop-color="#9b9b9f"/><stop offset=".60" stop-color="#c9c9cc"/><stop offset=".80" stop-color="#f4f4f5"/><stop offset="1" stop-color="#8b8b8f"/></linearGradient>
<radialGradient id="fC" cx=".36" cy=".30" r=".85"><stop offset="0" stop-color="#ffffff"/><stop offset=".28" stop-color="#e9e9eb"/><stop offset=".58" stop-color="#9d9da1"/><stop offset=".80" stop-color="#5f5f63"/><stop offset="1" stop-color="#c4c4c7"/></radialGradient>
<linearGradient id="zO" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb03a"/><stop offset="1" stop-color="#ff7a12"/></linearGradient>'''
def cono():
    """cono da percorso, coordinate reali"""
    ax,ay=318,1322; bl,br,by=172,462,1792
    L=lambda y:ax-26+(bl-ax+26)*(y-ay)/(by-ay); Rr=lambda y:ax+26+(br-ax-26)*(y-ay)/(by-ay)
    def fascia(y0,y1,f):
        c0=(Rr(y0)-L(y0))*.085; c1=(Rr(y1)-L(y1))*.085
        return f'<path d="M{L(y0):.1f},{y0} Q{(L(y0)+Rr(y0))/2:.1f},{y0+2*c0:.1f} {Rr(y0):.1f},{y0} L{Rr(y1):.1f},{y1} Q{(L(y1)+Rr(y1))/2:.1f},{y1+2*c1:.1f} {L(y1):.1f},{y1}Z" fill="{f}"/>'
    corpo=f'M{ax-26},{ay} Q{ax-24},{ay-22} {ax},{ay-22} Q{ax+24},{ay-22} {ax+26},{ay} L{br},{by} Q{(bl+br)/2},{by+52} {bl},{by}Z'
    base=path([(128,1812),(150,1788),(200,1778),(318,1774),(440,1778),(486,1788),(508,1812)],[(508,1812),(506,1846)],[(506,1846),(440,1872),(318,1880),(196,1872),(130,1846)],[(130,1846),(128,1812)])
    s=f'<path d="{base}" fill="#000" stroke="#000" stroke-width="30" stroke-linejoin="round"/><path d="{corpo}" fill="#000" stroke="#000" stroke-width="30" stroke-linejoin="round"/>'
    s+=f'<path d="{base}" fill="url(#cP)"/><path d="M130,1812 C150,1840 250,1850 318,1850 C390,1850 486,1840 506,1812" fill="none" stroke="#ff7a12" stroke-width="6" stroke-linecap="round"/><path d="M134,1806 C152,1786 220,1780 318,1778" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>'
    s+=f'<path d="{corpo}" fill="url(#cB)"/>'+fascia(1432,1512,"url(#cW)")+fascia(1592,1692,"url(#cW)")
    for y in (1432,1512,1592,1692):
        c=(Rr(y)-L(y))*.085; s+=f'<path d="M{L(y):.1f},{y} Q{(L(y)+Rr(y))/2:.1f},{y+2*c:.1f} {Rr(y):.1f},{y}" fill="none" stroke="#1a0b02" stroke-width="5"/>'
    s+=f'<ellipse cx="{ax}" cy="{ay-8}" rx="19" ry="8" fill="#2a0f00"/>'
    # luci di bordo come sugli altri oggetti
    s+=f'<path d="M{ax-25},{ay-2} L{bl+3},{by-2}" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M{ax-15},{ay+10} L{bl+19},{by-6}" stroke="#ffcf9c" stroke-width="4" stroke-opacity=".8" stroke-linecap="round"/><path d="M{ax+25},{ay} L{br-3},{by-2}" stroke="#ff9a3d" stroke-width="5" stroke-linecap="round"/>'
    return s
def fischietto():
    """fischietto cromato in coordinate locali, circa 330x210"""
    corpo=path([(6,40),(10,30),(22,28)],[(22,28),(150,28)],[(150,28),(156,30),(160,36)],[(160,36),(178,62)],[(178,62),(196,40),(222,30),(252,34),(284,52),(304,86),(306,122),(292,158),(262,184),(224,194),(186,188),(154,166),(136,134),(128,104),(118,92),(100,88)],[(100,88),(22,88)],[(22,88),(10,86),(6,76)],[(6,76),(6,40)])
    s=f'<path d="{corpo}" fill="#000" stroke="#000" stroke-width="30" stroke-linejoin="round"/><circle cx="318" cy="70" r="42" fill="#000"/>'
    s+='<circle cx="318" cy="70" r="24" fill="none" stroke="#8f8f93" stroke-width="12"/><circle cx="317" cy="68" r="24" fill="none" stroke="#f3f3f4" stroke-width="5"/>'
    s+=f'<path d="{corpo}" transform="translate(5,6)" fill="#b9b9bc"/><path d="{corpo}" transform="translate(2,2)" fill="#000" stroke="#000" stroke-width="4"/><path d="{corpo}" fill="url(#fM)"/>'
    s+='<circle cx="221" cy="112" r="74" fill="url(#fC)"/><circle cx="221" cy="112" r="74" fill="none" stroke="#3c3c40" stroke-width="3.5"/><circle cx="221" cy="112" r="58" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3"/>'
    s+='<path d="M118,30 L154,30 L176,64 L140,64Z" fill="#0b0b0c"/><path d="M118,30 L140,64 L176,64" fill="none" stroke="#6d6d71" stroke-width="4"/>'
    s+='<path d="M14,50 L112,50" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-opacity=".9"/><path d="M32,30 L32,87" stroke="#4a4a4e" stroke-width="4"/><path d="M42,30 L42,87" stroke="#fff" stroke-width="3" stroke-opacity=".7"/>'
    s+='<path d="M168,82 C178,62 200,50 222,50" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>'
    s+=f'<g transform="translate(222,116) rotate(14) scale(.92)" fill="url(#zO)" stroke="#5a2300" stroke-width="3">{ZAMPA}</g>'
    return s
def cordino(P,w=20):
    d=f"M{P[0][0]},{P[0][1]} "+spl(P)
    return f'<path d="{d}" fill="none" stroke="#000" stroke-width="{w+20}" stroke-linecap="round" stroke-linejoin="round"/><path d="{d}" fill="none" stroke="#b34400" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/><path d="{d}" fill="none" stroke="#ff7a12" stroke-width="{w-7}" stroke-linecap="round" stroke-linejoin="round"/><path d="{d}" fill="none" stroke="#ffd0a0" stroke-width="3.2" stroke-dasharray="13 9" stroke-linecap="butt" stroke-linejoin="round"/>'
if __name__=="__main__":
    from PIL import Image
    b=f'<rect width="1500" height="800" fill="#000"/><g transform="translate(-40,-1200)">{cono()}</g><g transform="translate(640,160) scale(2.1)">{fischietto()}</g>'
    rende(svg(b,DEF,1500,800),"t_str.png",1500,800)
