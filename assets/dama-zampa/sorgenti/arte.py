import numpy as np, subprocess, os
def spl(P,closed=False):
    """curva morbida (Catmull-Rom centripeta -> Bezier) che passa per i punti"""
    P=[np.array(p,float) for p in P]; n=len(P)
    if n==2 and not closed: return f"L{P[1][0]:.1f},{P[1][1]:.1f}"
    def T(i):
        if closed: a,b,c=P[(i-1)%n],P[i%n],P[(i+1)%n]
        elif i==0: return (P[1]-P[0])
        elif i==n-1: return (P[-1]-P[-2])
        else: a,b,c=P[i-1],P[i],P[i+1]
        d1=np.linalg.norm(b-a)**.5+1e-6; d2=np.linalg.norm(c-b)**.5+1e-6
        return (( (b-a)/d1 - (c-a)/(d1+d2) + (c-b)/d2 ), d1, d2)
    out=[]; m=n if closed else n-1
    for i in range(m):
        p,q=P[i],P[(i+1)%n]; d=np.linalg.norm(q-p)**.5
        t0=T(i); t1=T((i+1)%n if closed else i+1)
        v0=t0[0]*d if isinstance(t0,tuple) else t0; v1=t1[0]*d if isinstance(t1,tuple) else t1
        c1=p+v0/3; c2=q-v1/3
        out.append(f"C{c1[0]:.1f},{c1[1]:.1f} {c2[0]:.1f},{c2[1]:.1f} {q[0]:.1f},{q[1]:.1f}")
    return " ".join(out)
def path(*segs,close=True):
    """segmenti uniti ad angolo: ogni segmento e' una lista di punti"""
    s=f"M{segs[0][0][0]},{segs[0][0][1]} "; last=segs[0][0]
    for g in segs:
        pts=list(g)
        if tuple(pts[0])!=tuple(last): pts=[last]+pts
        s+=spl(pts)+" "; last=pts[-1]
    return s+("Z" if close else "")
def blob(P): return f"M{P[0][0]},{P[0][1]} "+spl(P,closed=True)+"Z"
def svg(body,defs="",w=3000,h=3000,vb=None):
    return f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{w}" height="{h}" viewBox="{vb or f"0 0 {w} {h}"}"><defs>{defs}</defs>{body}</svg>'
JS=os.path.join(os.path.dirname(os.path.abspath(__file__)),"png.cjs")
def rende(svgtxt,out,w=3000,h=3000,dsf=1):
    p=out[:-4]+".svg"; open(p,"w",encoding="utf-8").write(svgtxt); subprocess.run(["node",JS,p,out,str(w),str(h),str(dsf)],check=True)
