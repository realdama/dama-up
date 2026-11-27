# Sostituisce nel render completo (raw5.mp4) gli intervalli rifatti (segs/seg_a_b.mp4) e rimonta l'audio finale
import glob, re, subprocess, sys
S='/tmp/claude-0/-home-user-dama-up/c7447582-4ba9-5e6e-9e81-ee2d2b7355fb/scratchpad/t12'
segs=sorted([(int(m.group(1)),int(m.group(2)),f) for f in glob.glob(S+'/segs/seg_*.mp4') for m in [re.search(r'seg_(\d+)_(\d+)\.mp4',f)]])
def nframes(f):
    r=subprocess.run(['ffprobe','-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=nb_read_frames','-of','csv=p=0',f],capture_output=True,text=True); return int(r.stdout.strip().split(',')[0])
for a,b,f in segs:
    n=nframes(f); assert n==b-a+1, (f,n,b-a+1)
total=nframes(S+'/raw5.mp4'); print('fotogrammi totali',total)
inputs=['-i',S+'/raw5.mp4']+sum([['-i',f] for _,_,f in segs],[])
k=len(segs)+1
fc=f'[0:v]split={k}'+''.join(f'[r{i}]' for i in range(k))+';'
parts=[]; cur=0
for i,(a,b,f) in enumerate(segs):
    fc+=f'[r{i}]trim=start_frame={cur}:end_frame={a},setpts=PTS-STARTPTS[p{i}];[{i+1}:v]setpts=PTS-STARTPTS[s{i}];'
    parts+= [f'[p{i}]',f'[s{i}]']; cur=b+1
fc+=f'[r{k-1}]trim=start_frame={cur},setpts=PTS-STARTPTS[p{k-1}];'
parts.append(f'[p{k-1}]')
fc+=''.join(parts)+f'concat=n={len(parts)}:v=1:a=0[v]'
out='/home/user/dama-up/videos/tonno-premium.mp4'
cmd=['ffmpeg','-nostdin','-loglevel','error','-y']+inputs+['-i',S+'/mix8.wav','-filter_complex',fc,'-map','[v]','-map',f'{k}:a','-c:v','libx264','-preset','slow','-crf','20','-maxrate','10M','-bufsize','20M','-pix_fmt','yuv420p','-r','30','-c:a','aac','-b:a','256k','-movflags','+faststart','-shortest',out]
subprocess.run(cmd,check=True)
print('fatto', nframes(out))
