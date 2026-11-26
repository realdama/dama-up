import json,subprocess,numpy as np,sys
d=json.load(open('map2.json'));M=d['M'];O=np.array([m[0] for m in M]);N=np.array([m[1] for m in M]);T=d['T']
W,H,FPS=1080,1920,30
def inv(t):
    if t>=N[-1]: return O[-1]+(t-N[-1])
    i=np.searchsorted(N,t,side='right')-1;i=max(0,min(i,len(N)-2))
    o=O[i+1]-O[i];n=N[i+1]-N[i]
    if n/o<0.45: return O[i]+min(t-N[i],n)   # salto
    return O[i]+(t-N[i])*o/n
nout=int(round(T*FPS))
src=subprocess.Popen(['ffmpeg','-nostdin','-loglevel','error','-i','raw.mp4','-f','rawvideo','-pix_fmt','yuv420p','-'],stdout=subprocess.PIPE)
enc=subprocess.Popen(['ffmpeg','-nostdin','-loglevel','error','-y','-f','rawvideo','-pix_fmt','yuv420p','-s',f'{W}x{H}','-r','30','-i','-','-i','mix2_final.wav','-map','0:v','-map','1:a','-c:v','libx264','-preset','medium','-crf','20','-maxrate','12M','-bufsize','24M','-pix_fmt','yuv420p','-c:a','aac','-b:a','256k','-movflags','+faststart','-shortest','/home/user/dama-up/videos/tonno-famiglia-v2.mp4'],stdin=subprocess.PIPE)
fs=W*H*3//2;cur=-1;buf=None
for k in range(nout):
    want=int(round(inv(k/FPS)*FPS))
    while cur<want:
        b=src.stdout.read(fs)
        if len(b)<fs: break
        buf=b;cur+=1
    enc.stdin.write(buf)
enc.stdin.close();enc.wait();src.kill();print('ok',nout)
