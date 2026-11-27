# USO: python3 voce_uniforme_parole.py rate|level (in cartella con vr7.wav/wm7.json e voce_uniforme.py rinominato voce7.py)
# pytsmod: installare con --no-deps (altrimenti abbassa numpy/librosa e rompe tutto).
# Voce v8: velocità UNIFORME parola per parola con deformazione continua del tempo (WSOLA con punti di ancoraggio,
# nessun taglio), sillabe dei numeri per esteso; poi volume uniforme (pezzi + livellamento lento a 0,6 s).
import json, re, numpy as np, soundfile as sf, sys, pytsmod
sys.argv_=sys.argv; sys.argv=['x','none']; exec(open('voce7.py').read().split("if __name__=='__main__':")[0]); sys.argv=sys.argv_
step=sys.argv[1]
if step=='rate':
    y,sr=sf.read('vr7.wav'); W=json.load(open('wm7.json')); N=len(W)
    n=np.array([syl(w['w']) for w in W],float); s=np.array([w['s'] for w in W]); e=np.array([w['e'] for w in W])
    e=np.maximum(e,s+0.04)
    gap=np.append(s[1:]-e[:-1],1.0); pause=gap>=0.08
    # catene di parlato continuo (tra pause)
    chain=np.zeros(N,int); c=0
    for i in range(N):
        chain[i]=c
        if pause[i]: c+=1
    # velocità locale: ±2 parole nella stessa catena
    r=np.zeros(N)
    for i in range(N):
        J=[j for j in range(max(0,i-2),min(N,i+3)) if chain[j]==chain[i]]
        a,b=min(J),max(J); r[i]=n[a:b+1].sum()/max(e[b]-s[a],0.12)
    dur=e-s; R=float(np.average(r,weights=dur)); R*=1.0
    f=np.clip((r/R)**0.9,0.72,1.40)
    # smussa nella catena (3 parole)
    fs=f.copy()
    for i in range(N):
        J=[j for j in range(max(0,i-1),min(N,i+2)) if chain[j]==chain[i]]; fs[i]=np.mean(f[J])
    # ancore: inizio/fine di ogni parola; le pause restano com'erano
    src=[0.0]; dst=[0.0]; t=0.0; prev=0.0
    for i in range(N):
        # tratto prima della parola (pausa o raccordo)
        g=s[i]-prev
        k=1.0 if (i==0 or pause[i-1]) else (fs[i-1]+fs[i])/2
        t+=g*k; src.append(s[i]); dst.append(t)
        t+=dur[i]*fs[i]; src.append(e[i]); dst.append(t); prev=e[i]
    t+=len(y)/sr-prev; src.append(len(y)/sr); dst.append(t)
    src=np.array(src); dst=np.array(dst)
    keep=np.concatenate([[True],np.diff(src)>0.004])&np.concatenate([[True],np.diff(dst)>0.004]); src,dst=src[keep],dst[keep]
    anchors=np.vstack([np.round(src*sr),np.round(dst*sr)]).astype(int)
    z=pytsmod.wsola(y.astype(np.float64),anchors,win_size=1024,syn_hop_size=256,tolerance=256)
    z=np.asarray(z).flatten()
    sf.write('vr8_rate.wav',z.astype(np.float32),sr,subtype='FLOAT')
    mp=lambda tt: float(np.interp(tt,src,dst))
    W2=[{**w,'s':round(mp(w['s']),3),'e':round(mp(max(w['e'],w['s']+0.04)),3)} for w in W]
    json.dump(W2,open('wm8_rate.json','w'),ensure_ascii=False)
    def loc(WW):
        out=[]
        for i in range(0,len(WW)-6):
            g=WW[i:i+6]; out.append(sum(syl(x['w']) for x in g)/(g[-1]['e']-g[0]['s']))
        return np.array(out)
    def locc(WW):  # solo finestre senza pause
        out=[]
        for i in range(0,len(WW)-4):
            g=WW[i:i+4]
            if all(g[j+1]['s']-g[j]['e']<0.08 for j in range(3)): out.append(sum(syl(x['w']) for x in g)/(g[-1]['e']-g[0]['s']))
        return np.array(out)
    a,b=locc(W),locc(W2)
    print('velocità locale (4 parole senza pause): prima dev %.2f p5 %.2f p95 %.2f  ->  dopo dev %.2f p5 %.2f p95 %.2f   media %.2f -> %.2f'%(a.std(),np.percentile(a,5),np.percentile(a,95),b.std(),np.percentile(b,5),np.percentile(b,95),a.mean(),b.mean()))
    print('durata',round(len(z)/sr,2),'target sill/s',round(R,2))
if step=='level':
    y,sr=sf.read('vr8_rate.wav'); W=json.load(open('wm8_rate.json')); S=segments(W,minlen=0.8)
    def lev(x):
        k=int(.05*sr); rr=np.array([np.sqrt(np.mean(x[i:i+k]**2)) for i in range(0,max(1,len(x)-k),k)]); a=rr[rr>np.percentile(rr,30)]
        return 20*np.log10(a.mean()+1e-9)
    L=np.array([lev(y[int(s[0]['s']*sr):int(s[-1]['e']*sr)]) for s in S]); tgt=np.median(L); G=np.clip(tgt-L,-9,9)
    B=[0]+[int(((S[i][-1]['e']+S[i+1][0]['s'])/2)*sr) for i in range(len(S)-1)]+[len(y)]
    g=np.zeros(len(y))
    for i in range(len(S)): g[B[i]:B[i+1]]=G[i]
    k=int(.06*sr); g=np.convolve(np.pad(g,(k,k),'edge'),np.ones(k)/k,'same')[k:-k]; z=y*10**(g/20)
    # livellamento lento: finestre 0,6 s solo sul parlato, max ±4 dB, costante di tempo ~0,3 s, tenuto nelle pause
    hop=int(0.05*sr); win=12
    fr=np.array([np.sqrt(np.mean(z[i:i+hop]**2)) for i in range(0,len(z)-hop,hop)]); db=20*np.log10(fr+1e-9)
    spk=db>np.percentile(db,40)
    loc=np.full(len(db),np.nan)
    for i in range(len(db)):
        a_,b_=max(0,i-win//2),i+win//2; m=spk[a_:b_]
        if m.sum()>=3: loc[i]=10*np.log10(np.mean(10**(db[a_:b_][m]/10)))
    ref=np.nanmedian(loc[spk]); g2=np.clip(ref-loc,-4,4)
    for i in range(len(g2)):
        if np.isnan(g2[i]) or not spk[i]: g2[i]=g2[i-1] if i>0 and not np.isnan(g2[i-1]) else 0.0
    sm=np.zeros_like(g2); a=1-np.exp(-1/6)
    for i in range(len(g2)): sm[i]=(sm[i-1] if i else g2[0])+a*(g2[i]-(sm[i-1] if i else g2[0]))
    sm2=sm[::-1].copy()
    for i in range(1,len(sm2)): sm2[i]=sm2[i-1]+a*(sm2[i]-sm2[i-1])
    gg=(sm+sm2[::-1])/2
    gs=np.interp(np.arange(len(z)),np.arange(len(gg))*hop+hop//2,gg); z=z*10**(gs/20)
    sf.write('vl8.wav',z.astype(np.float32),sr,subtype='FLOAT')
    def mom(x):
        h=int(0.1*sr); nn=int(0.4*sr); Lm=np.array([10*np.log10(np.mean(x[i:i+nn]**2)+1e-12) for i in range(0,len(x)-nn,h)]); m=Lm>np.percentile(Lm,35); return Lm[m]
    a0,a1=mom(y),mom(z)
    print('volume momentaneo (400 ms, parlato): prima dev %.2f dB (p5 %.1f p95 %.1f)  ->  dopo dev %.2f dB (p5 %.1f p95 %.1f)'%(a0.std(),np.percentile(a0,5)-np.median(a0),np.percentile(a0,95)-np.median(a0),a1.std(),np.percentile(a1,5)-np.median(a1),np.percentile(a1,95)-np.median(a1)))
