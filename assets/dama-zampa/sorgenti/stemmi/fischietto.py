# fischietto grande del logo (quello appeso al cono), ritagliato per forme: corpo e cordino separati
import cv2,numpy as np
M=cv2.imread('/tmp/zz/master.png'); k=4
def forma(nome,box,f,spec):
    x0,y0,x1,y1=box; m=np.zeros(((y1-y0)*k,(x1-x0)*k),np.uint8); P=lambda x,y:(int(round((x-x0)*k)),int(round((y-y0)*k))); f(m,P)
    r=np.dstack([M[y0:y1,x0:x1],cv2.resize(m,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA)]); cv2.imwrite(f'/tmp/zz/{nome}.png',cv2.flip(r,1) if spec else r)
def corpo(m,P):
    cv2.circle(m,P(317.5,1804.5),27*k,255,-1); cv2.circle(m,P(317.5,1804.5),int(16.5*k),0,-1); cv2.circle(m,P(376.5,1881),int(78.5*k),255,-1)
    cv2.fillPoly(m,[np.array([P(*q) for q in ((430,1835),(440,1858),(467,1840),(492,1846),(563,1886),(566,1905),(577,1929),(567,1946),(558,1948),(482,1909),(468,1907),(440,1926),(420,1940))])],255)
def cordino(m,P):
    for a,b in (((239,1500),(307.5,1772)),((397,1500),(326.5,1772))): cv2.line(m,P(*a),P(*b),255,17*k)
forma('fischio',(210,1740,620,1980),corpo,True); forma('cordino',(210,1480,430,1790),cordino,False)
