# Ricostruzione di una parola pronunciata male ("pescivendito" -> "pescivendolo") con una sillaba della stessa voce:
# varianti (sorgente x punto di taglio x intonazione Praat), RMS pareggiato, valutate con Whisper su 6 contesti.
# Esito tonno: "lo" di "guardarlo" (vocale 9, 3,91-4,06 s) inserito da 17,88 a 18,00 s del vocale 5 -> 5/6 contesti.
import numpy as np, soundfile as sf, parselmouth, subprocess, json
from parselmouth.praat import call
from faster_whisper import WhisperModel
d5,sr=sf.read('d5_24.wav')
SRC={'olo_solo':('d7_24.wav',22.485,22.665),'olo_piccolo5':('d5_24.wav',9.680,9.905),
     'lo_guardarlo':('d9_24.wav',3.91,4.06),'lo_gustarlo':('d9_24.wav',4.93,5.10),'lo_scrivilo':('d12_24.wav',3.83,3.99),'lo_lo4':('d4_24.wav',14.22,14.38),'lo_lo11':('d11_24.wav',2.50,2.66)}
def trim(x):
    e=np.sqrt(np.convolve(x**2,np.ones(240)/240,'same')); th=e.max()*10**(-35/20); i=np.where(e>th)[0]
    return x[max(0,i[0]-48):i[-1]+48]
def shift(x,f0a,f0b):
    snd=parselmouth.Sound(x,sr); man=call(snd,'To Manipulation',0.005,60,400)
    pt=call('Create PitchTier','p',0,snd.duration); call(pt,'Add point',0,f0a); call(pt,'Add point',snd.duration,f0b)
    call([pt,man],'Replace pitch tier'); return call(man,'Get resynthesis (overlap-add)').values[0]
def build(src,x0,y0,fa=124,fb=128):
    f,a,b=SRC[src]; y,_=sf.read(f); z=y[int(a*sr):int(b*sr)].copy()
    if src.startswith('lo_'): z=trim(z)
    z=shift(z,fa,fb)
    ref=d5[int(x0*sr):int(y0*sr)]; z=z*np.sqrt(np.mean(ref**2))/np.sqrt(np.mean(z**2)+1e-12)
    xa=int(0.008*sr); xb=int(0.010*sr); head=d5[:int(x0*sr)]; tail=d5[int(y0*sr):]
    return np.concatenate([head[:-xa], head[-xa:]*np.linspace(1,0,xa)+z[:xa]*np.linspace(0,1,xa), z[xa:-xb], z[-xb:]*np.linspace(1,0,xb)+tail[:xb]*np.linspace(0,1,xb), tail[xb:]])
m=WhisperModel('large-v3',device='cpu',compute_type='int8',cpu_threads=4)
CTX=[(16.40,18.90),(16.43,18.93),(14.00,19.40),(14.05,19.45),(15.20,20.50),(15.25,20.55)]
def score(sig):
    hits=[];txt=[]
    for a,b in CTX:
        sf.write('_s.wav',sig[int(a*sr):int(b*sr)].astype(np.float32),sr,subtype='FLOAT')
        subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-i','_s.wav','-ac','1','-ar','16000','_s16.wav'],check=True)
        x,_=sf.read('_s16.wav'); seg,_=m.transcribe(x.astype(np.float32),language='it',word_timestamps=True,beam_size=5,temperature=0)
        ws=[w for s in seg for w in s.words]
        p=[w.probability for w in ws if w.word.strip().lower().strip('.,')=='pescivendolo']
        hits.append(p[0] if p else 0.0); txt.append('/'.join(w.word.strip() for w in ws if 'pesc' in w.word.lower() or 'vend' in w.word.lower()))
    return float(np.mean(hits)), sum(h>0 for h in hits), txt
res=[]
cands=[('lo_guardarlo',x,fa,fb) for x in (17.86,17.87,17.88,17.89,17.90) for (fa,fb) in ((124,128),(121,126))]+[('lo_gustarlo',17.86,124,128),('lo_gustarlo',17.87,124,128)]
for k,x0,fa,fb in cands:
    sig=build(k,x0,18.0,fa,fb); sc=score(sig); res.append((k,x0,fa,fb,sc[0],int(sc[1]),sc[2])); print(res[-1],flush=True)
    sf.write(f'pv2_{k}_{x0}_{fa}.wav',sig.astype(np.float32),sr,subtype='FLOAT')
json.dump(res,open('pesc5.json','w'),ensure_ascii=False)
