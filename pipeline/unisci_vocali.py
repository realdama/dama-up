# Unisce i 12 vocali in un discorso unico: pause tagliate solo sul silenzio vero, frasi tolte, mappa dei tempi
import json,re,numpy as np,soundfile as sf
DROPT={1:[(29.2,40)]}
SKIP=set()  # "È anche velocissimo... autostrada" (velocità non verificata)
PAIR=lambda a,b: re.sub(r'\W','',a.lower()) in ('tonno','tono','pinna','penna') and re.sub(r'\W','',b.lower()) in ('rosso','gialla','obeso','beso')
OUT=[];WORDS=[];t0=0.0;sr=48000;GAPF=0.34
for n in range(1,13):
    if n in SKIP: continue
    y,sr=sf.read(f'd{n}_100.wav')
    hop=int(0.01*sr);E=20*np.log10(np.sqrt(np.convolve(y**2,np.ones(hop)/hop,'same')[::hop])+1e-9)
    lvl=lambda t: E[min(len(E)-1,max(0,int(t*100)))]
    W=[w for s in json.load(open(f'tr{n}.json')) for w in s['words']]
    for k,w in enumerate(W): w['i']=k
    W=[w for w in W if not any(a<=w['s']<b for a,b in DROPT.get(n,[]))]
    st=max(0,W[0]['s']-0.08)
    while st>0 and lvl(st)>-40: st-=0.01
    en=W[-1]['e']+0.06
    while en<len(y)/sr-0.02 and lvl(en)>-40: en+=0.01
    rm=[];INS={}
    for i in range(len(W)-1):
        t=W[i]['w'].strip()
        tgt=0.34 if re.search(r'[.?!]$',t) else (0.22 if t.endswith(',') else 0.10)
        if PAIR(t,W[i+1]['w']): tgt=0.03
        if W[i+1]['i']-W[i]['i']>1:
            a=W[i]['e']+0.03;b=W[i+1]['s']-0.03;rm.append((a,b));INS[round(a,3)]=tgt;continue
        a=W[i]['e']-0.05;b=W[i+1]['s']+0.05
        while a<b and lvl(a)>-40: a+=0.01
        while b>a and lvl(b)>-40: b-=0.01
        while lvl(a-0.01)<-40 and a-0.01>W[i]['s']+0.06: a-=0.01
        while lvl(b+0.01)<-40 and b+0.01<W[i+1]['e']-0.06: b+=0.01
        a+=0.03;b-=0.03
        if b-a>tgt+0.04: rm.append((a+tgt/2,b-tgt/2))
    keep=[];cur=st
    for a,b in sorted(rm):
        if a>cur: keep.append((cur,a))
        cur=max(cur,b)
    keep.append((cur,en))
    xf=int(0.02*sr);seg=y[int(keep[0][0]*sr):int(keep[0][1]*sr)].copy()
    pb=keep[0][1]
    for a,b in keep[1:]:
        p=INS.get(round(pb,3))
        if p is not None:
            f2=int(0.015*sr);seg[-f2:]*=np.linspace(1,0,f2);x=y[int(a*sr):int(b*sr)].copy();x[:f2]*=np.linspace(0,1,f2)
            seg=np.concatenate([seg,np.zeros(int(p*sr)),x])
        else:
            x=y[int(a*sr)-xf:int(b*sr)].copy();r=np.linspace(0,1,xf);seg[-xf:]=seg[-xf:]*(1-r)+x[:xf]*r;seg=np.concatenate([seg,x[xf:]])
        pb=b
    f=int(0.01*sr);seg[:f]*=np.linspace(0,1,f);seg[-f:]*=np.linspace(1,0,f)
    def fwd(t):
        s=0
        for a,b in keep:
            if t<a: return s
            if t<=b: return s+t-a
            s+=b-a+INS.get(round(b,3),0)
        return s
    for w in W: WORDS.append({'w':w['w'],'s':round(t0+fwd(w['s']),3),'e':round(t0+fwd(w['e']),3),'f':n})
    OUT.append(seg);OUT.append(np.zeros(int(GAPF*sr)));t0+=len(seg)/sr+GAPF
v=np.concatenate(OUT);sf.write('voice_raw.wav',v.astype(np.float32),sr,subtype='FLOAT');json.dump(WORDS,open('words_map.json','w'),ensure_ascii=False)
print('durata voce',round(len(v)/sr,1))
