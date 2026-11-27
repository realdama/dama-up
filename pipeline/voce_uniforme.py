# Voce v7: velocità e volume UNIFORMI a livello di "pezzo" (tra pause/virgole, >= 1 s), sillabe dei numeri contate per esteso.
# Ingresso: vr7.wav + wm7.json (unione vocali). Uscita: vr7_rate.wav + wm7_rate.json (dopo velocità) e vl7.wav (dopo volume).
import json, re, subprocess, numpy as np, soundfile as sf, sys
U=['','uno','due','tre','quattro','cinque','sei','sette','otto','nove','dieci','undici','dodici','tredici','quattordici','quindici','sedici','diciassette','diciotto','diciannove']
T=['','','venti','trenta','quaranta','cinquanta','sessanta','settanta','ottanta','novanta']
def n2it(n):
    if n<20: return U[n] or 'zero'
    if n<100: t=T[n//10]; u=n%10; return (t[:-1] if u in (1,8) else t)+(U[u] if u else '')
    if n<1000: c=n//100; r=n%100; return ('cento' if c==1 else U[c]+'cento')+(n2it(r) if r else '')
    m=n//1000; r=n%1000; return ('mille' if m==1 else n2it(m)+'mila')+(n2it(r) if r else '')
SPOKEN={'kg':'chili','ebcd':'e bi ci di','hccp':'acca ci ci pi','haccp':'acca ci ci pi','icat':'icat','iccat':'icat'}
def syl(w):
    t=w.strip().lower().strip(".,?!;:'\"")
    if re.fullmatch(r'\d+',t): t=n2it(int(t))
    t=SPOKEN.get(t,t)
    return len(re.findall(r'[aeiouàèéìòù]+',t)) or 1
def segments(W, mingap=0.05, minlen=1.0):
    # pezzi: confini dopo punteggiatura o pausa >= mingap; solo dove c'è pausa vera (per tagliare nel silenzio)
    S=[];cur=[]
    for i,w in enumerate(W):
        cur.append(w)
        nxt=W[i+1] if i+1<len(W) else None
        if nxt is None: S.append(cur); break
        gap=nxt['s']-w['e']; punct=re.search(r'[.,?!;:]$',w['w'].strip()) is not None
        if gap>=mingap and (punct or gap>=0.10 or nxt['f']!=w['f']): S.append(cur); cur=[]
    # unisci pezzi troppo corti col successivo (o col precedente se ultimo)
    out=[]
    for s in S:
        if out and (out[-1][-1]['e']-out[-1][0]['s']<minlen): out[-1]=out[-1]+s
        else: out.append(s)
    if len(out)>1 and out[-1][-1]['e']-out[-1][0]['s']<minlen: out[-2]=out[-2]+out.pop()
    return out
def rate(s): return sum(syl(w['w']) for w in s)/max(s[-1]['e']-s[0]['s'],0.3)
if __name__=='__main__':
    step=sys.argv[1]
    if step=='rate':
        y,sr=sf.read('vr7.wav'); W=json.load(open('wm7.json')); S=segments(W)
        R=np.array([rate(s) for s in S]); D=np.array([s[-1]['e']-s[0]['s'] for s in S])
        target=float(np.average(R,weights=D))*1.02
        F=np.clip(target/R,0.78,1.18)
        B=[0.0]+[(S[i][-1]['e']+S[i+1][0]['s'])/2 for i in range(len(S)-1)]+[len(y)/sr]
        out=[];newW=[];t0=0.0
        for i,s in enumerate(S):
            a,b=B[i],B[i+1]; x=y[int(a*sr):int(b*sr)]
            sf.write('_c.wav',x.astype(np.float32),sr,subtype='FLOAT')
            subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-i','_c.wav','-af',f'atempo={F[i]:.4f}','-c:a','pcm_f32le','_d.wav'],check=True)
            z,_=sf.read('_d.wav')
            for w in s: newW.append({**w,'s':round(t0+(w['s']-a)/F[i],3),'e':round(t0+(w['e']-a)/F[i],3)})
            out.append(z); t0+=len(z)/sr
        # micro-dissolvenze ai giunti (sono nelle pause)
        v=out[0]
        for z in out[1:]:
            k=int(0.006*sr); r=np.linspace(0,1,k); v=np.concatenate([v[:-k], v[-k:]*(1-r)+z[:k]*r, z[k:]])
        sf.write('vr7_rate.wav',v.astype(np.float32),sr,subtype='FLOAT'); json.dump(newW,open('wm7_rate.json','w'),ensure_ascii=False)
        S2=segments(newW); R2=np.array([rate(s) for s in S2]); D2=np.array([s[-1]['e']-s[0]['s'] for s in S2])
        print('pezzi',len(S),'velocità prima: media %.2f dev %.2f (min %.2f max %.2f)'%(np.average(R,weights=D),R.std(),R.min(),R.max()))
        print('velocità dopo:  media %.2f dev %.2f (min %.2f max %.2f)'%(np.average(R2,weights=D2),R2.std(),R2.min(),R2.max()),'durata',round(len(v)/sr,2))
    if step=='level':
        y,sr=sf.read('vr7_rate.wav'); W=json.load(open('wm7_rate.json')); S=segments(W,minlen=0.8)
        def lev(x):
            n=int(.05*sr); r=np.array([np.sqrt(np.mean(x[i:i+n]**2)) for i in range(0,max(1,len(x)-n),n)]); a=r[r>np.percentile(r,30)]
            return 20*np.log10(a.mean()+1e-9)
        L=np.array([lev(y[int(s[0]['s']*sr):int(s[-1]['e']*sr)]) for s in S]); tgt=np.median(L)
        G=np.clip(tgt-L,-9,9)
        B=[0]+[int(((S[i][-1]['e']+S[i+1][0]['s'])/2)*sr) for i in range(len(S)-1)]+[len(y)]
        g=np.zeros(len(y))
        for i in range(len(S)): g[B[i]:B[i+1]]=G[i]
        k=int(.06*sr); g=np.convolve(np.pad(g,(k,k),'edge'),np.ones(k)/k,'same')[k:-k]
        z=y*10**(g/20)
        # seconda passata lenta (finestre 1,2 s, max ±3 dB) per i cali dentro i pezzi lunghi
        hop=int(0.05*sr); fr=np.array([np.sqrt(np.mean(z[i:i+hop]**2)) for i in range(0,len(z)-hop,hop)])
        db=20*np.log10(fr+1e-9); act=db>np.percentile(db,40)
        win=24; loc=np.array([np.mean(db[max(0,i-win//2):i+win//2][act[max(0,i-win//2):i+win//2]]) if act[max(0,i-win//2):i+win//2].any() else np.nan for i in range(len(db))])
        ref=np.nanmedian(loc); g2=np.clip(ref-loc,-3,3); g2=np.where(np.isnan(g2),0,g2)
        g2=np.convolve(g2,np.ones(8)/8,'same'); g2s=np.interp(np.arange(len(z)),np.arange(len(g2))*hop+hop//2,g2)
        z=z*10**(g2s/20)
        sf.write('vl7.wav',z.astype(np.float32),sr,subtype='FLOAT')
        L2=np.array([lev(z[int(s[0]['s']*sr):int(s[-1]['e']*sr)]) for s in S])
        print('pezzi',len(S),'volume prima: dev %.2f dB (min %.1f max %.1f)'%(L.std(),L.min()-tgt,L.max()-tgt),' dopo: dev %.2f dB (min %.1f max %.1f)'%(L2.std(),L2.min()-np.median(L2),L2.max()-np.median(L2)))
