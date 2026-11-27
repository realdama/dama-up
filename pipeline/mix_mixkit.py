# Mix professionale: voce -16 LUFS + musica Mixkit (Drawing the Sky, estesa) a -25,5 LUFS con ducking 5 dB, finale -13 LUFS
import numpy as np, soundfile as sf, pyloudnorm as pyln, subprocess
v,sr=sf.read('voice6_16.wav'); N=len(v)
mus,_=sf.read('../stock/mus/music_ext.wav')
mus=mus[:N] if len(mus)>=N else np.vstack([mus,np.zeros((N-len(mus),2))])
meter=pyln.Meter(sr)
# ducking dalla voce
hop=int(0.01*sr); e=np.sqrt(np.convolve(v**2,np.ones(int(0.05*sr))/int(0.05*sr),'same'))[::hop]
act=(20*np.log10(e+1e-9)>-38).astype(float)
g=np.zeros_like(act); a_att=1-np.exp(-1/5); a_rel=1-np.exp(-1/40)
for i in range(len(act)):
    tgt=act[i]; prev=g[i-1] if i else 0
    g[i]=prev+(tgt-prev)*(a_att if tgt>prev else a_rel)
duck=10**(-5*g/20); duck=np.repeat(duck,hop)[:N]; duck=np.pad(duck,(0,N-len(duck)),'edge')
L=meter.integrated_loudness(mus); mus=mus*10**((-25.5-L)/20)
# dissolvenza finale 1,5 s
f=int(1.5*sr); mus[-f:]*=np.linspace(1,0,f)[:,None]
mix=mus*duck[:,None]+v[:,None]
Lm=meter.integrated_loudness(mix); mix=mix*10**((-13-Lm)/20)
sf.write('mix6_raw.wav',mix.astype(np.float32),sr,subtype='FLOAT')
subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-i','mix6_raw.wav','-af','alimiter=limit=0.89:attack=5:release=50:level=disabled','-c:a','pcm_s24le','mix6.wav'],check=True)
print('musica sola (LUFS)',round(meter.integrated_loudness(mus),1),'mix prima del limiter',round(Lm,1))
