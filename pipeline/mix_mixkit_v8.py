# Mix finale v8 ("La famiglia del tonno" premium): voce -16 LUFS + musica Mixkit estesa a -25,5 LUFS, EQ che lascia
# spazio alla voce (-4 dB a 2,5 kHz), ducking 5,5 dB, dissolvenza 1,5 s, totale -13 LUFS, limiter 0,87 (TP -1,2 anche dopo AAC).
# Uso: python3 mix_mixkit_v8.py <voce_-16LUFS.wav> <musica_estesa.wav> <uscita.wav>
import sys, numpy as np, soundfile as sf, pyloudnorm as pyln, subprocess
VOCE, MUSICA, OUT = sys.argv[1:4]
v,sr=sf.read(VOCE); N=len(v)
subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-i',MUSICA,'-af','equalizer=f=2500:t=q:w=0.9:g=-4,equalizer=f=1200:t=q:w=1:g=-1.5','-c:a','pcm_f32le',OUT+'_mus_eq.wav'],check=True); mus,_=sf.read(OUT+'_mus_eq.wav')
mus=mus[:N] if len(mus)>=N else np.vstack([mus,np.zeros((N-len(mus),2))])
meter=pyln.Meter(sr)
# ducking dalla voce
hop=int(0.01*sr); e=np.sqrt(np.convolve(v**2,np.ones(int(0.05*sr))/int(0.05*sr),'same'))[::hop]
act=(20*np.log10(e+1e-9)>-38).astype(float)
g=np.zeros_like(act); a_att=1-np.exp(-1/5); a_rel=1-np.exp(-1/40)
for i in range(len(act)):
    tgt=act[i]; prev=g[i-1] if i else 0
    g[i]=prev+(tgt-prev)*(a_att if tgt>prev else a_rel)
duck=10**(-5.5*g/20); duck=np.repeat(duck,hop)[:N]; duck=np.pad(duck,(0,N-len(duck)),'edge')
L=meter.integrated_loudness(mus); mus=mus*10**((-25.5-L)/20)
# dissolvenza finale 1,5 s
f=int(1.5*sr); mus[-f:]*=np.linspace(1,0,f)[:,None]
mix=mus*duck[:,None]+v[:,None]
Lm=meter.integrated_loudness(mix); mix=mix*10**((-13-Lm)/20)
sf.write(OUT+'_raw.wav',mix.astype(np.float32),sr,subtype='FLOAT')
subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-i',OUT+'_raw.wav','-af','alimiter=limit=0.87:attack=5:release=50:level=disabled','-c:a','pcm_s24le',OUT],check=True)
print('musica sola (LUFS)',round(meter.integrated_loudness(mus),1),'mix prima del limiter',round(Lm,1))
