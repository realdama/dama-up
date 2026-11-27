import sys
D5=sys.argv[1] if len(sys.argv)>1 else 'd5_24_fix.wav'
# Unione vocali v2: si accorciano SOLO le pause vere (silenzio < -42 dB per almeno 0,25 s). Le parole non si toccano.
import json,re,numpy as np,soundfile as sf
DROPT={1:[(29.2,40)]}
OUT=[];WORDS=[];t0=0.0;GAPF=0.28;sr=48000
for n in range(1,13):
    y,sr=sf.read(({1:'d1_24_fix.wav',5:D5}.get(n,f'd{n}_24.wav')))
    hop=int(0.01*sr);E=20*np.log10(np.sqrt(np.convolve(y**2,np.ones(hop)/hop,'same')[::hop])+1e-9)
    W=[w for s in json.load(open(f'tr{n}.json')) for w in s['words']]
    for k,w in enumerate(W): w['i']=k
    m=np.zeros(len(y))
    for w in W: m[max(0,int((w['s']-0.06)*sr)):int((w['e']+0.08)*sr)]=1
    k=int(0.03*sr);m=np.convolve(m,np.ones(k)/k,'same');y=y*(10**(-14/20)+(1-10**(-14/20))*m)
    drop=[(a,b) for a,b in DROPT.get(n,[])]
    Wk=[w for w in W if not any(a<=w['s']<b for a,b in drop)]
    st=max(0,Wk[0]['s']-0.15);en=min(len(y)/sr,Wk[-1]['e']+0.25)
    # silenzi veri
    sil=E<-42;runs=[];s0=None
    for i,q in enumerate(sil):
        if q and s0 is None: s0=i
        if not q and s0 is not None:
            if i-s0>=18: runs.append((s0/100,i/100))
            s0=None
    rm=[];INS={}
    for a,b in drop:  # frase tolta: dal silenzio prima a fine file
        pe=max(w['e'] for w in Wk if w['s']<a)
        en=pe+0.05
    for a,b in runs:
        if b<=st or a>=en: continue
        a=max(a,st);b=min(b,en)
        prev=[w for w in Wk if w['e']<=a+0.15]
        t=prev[-1]['w'].strip() if prev else '.'
        tgt=0.30 if re.search(r'[.?!]$',t) else (0.20 if t.endswith(',') else 0.12)
        if b-a>tgt+0.04: rm.append((a+tgt/2,b-tgt/2))
    keep=[];cur=st
    for a,b in sorted(rm):
        if a>cur: keep.append((cur,a))
        cur=max(cur,b)
    keep.append((cur,en))
    keep=[(a,b) for a,b in keep if b-a>0.07]
    xf=int(0.03*sr);seg=y[int(keep[0][0]*sr):int(keep[0][1]*sr)].copy()
    for a,b in keep[1:]:
        x=y[int(a*sr)-xf:int(b*sr)].copy();r=np.linspace(0,1,xf);seg[-xf:]=seg[-xf:]*(1-r)+x[:xf]*r;seg=np.concatenate([seg,x[xf:]])
    f=int(0.02*sr);seg[:f]*=np.linspace(0,1,f);seg[-f:]*=np.linspace(1,0,f)
    def fwd(t):
        s=0
        for a,b in keep:
            if t<a: return s
            if t<=b: return s+t-a
            s+=b-a
        return s
    for w in Wk: WORDS.append({'w':w['w'],'s':round(t0+fwd(w['s']),3),'e':round(t0+fwd(w['e']),3),'f':n})
    OUT.append(seg);OUT.append(np.zeros(int(GAPF*sr)));t0+=len(seg)/sr+GAPF
v=np.concatenate(OUT);sf.write('vr7.wav',v.astype(np.float32),sr,subtype='FLOAT');json.dump(WORDS,open('wm7.json','w'),ensure_ascii=False)
print('durata',round(len(v)/sr,1))
