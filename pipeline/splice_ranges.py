# Sostituisce nel render completo gli intervalli rifatti con remotion/ranges.mjs (seg_a_b.mp4) e rimonta l'audio finale.
# Uso: python3 splice_ranges.py <render_completo.mp4> <cartella_segmenti> <mix.wav> <uscita.mp4>
import glob, re, subprocess, sys
RAW, SEGS, MIX, out = sys.argv[1:5]
segs=sorted([(int(m.group(1)),int(m.group(2)),f) for f in glob.glob(SEGS+'/seg_*.mp4') for m in [re.search(r'seg_(\d+)_(\d+)\.mp4',f)]])
def nframes(f):
    r=subprocess.run(['ffprobe','-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=nb_read_frames','-of','csv=p=0',f],capture_output=True,text=True); return int(r.stdout.strip().split(',')[0])
for a,b,f in segs:
    n=nframes(f); assert n==b-a+1, (f,n,b-a+1)
total=nframes(RAW); print('fotogrammi totali',total)
inputs=['-i',RAW]+sum([['-i',f] for _,_,f in segs],[])
k=len(segs)+1
fc=f'[0:v]split={k}'+''.join(f'[r{i}]' for i in range(k))+';'
parts=[]; cur=0
for i,(a,b,f) in enumerate(segs):
    fc+=f'[r{i}]trim=start_frame={cur}:end_frame={a},setpts=PTS-STARTPTS[p{i}];[{i+1}:v]setpts=PTS-STARTPTS[s{i}];'
    parts+= [f'[p{i}]',f'[s{i}]']; cur=b+1
fc+=f'[r{k-1}]trim=start_frame={cur},setpts=PTS-STARTPTS[p{k-1}];'
parts.append(f'[p{k-1}]')
fc+=''.join(parts)+f'concat=n={len(parts)}:v=1:a=0[v]'
cmd=['ffmpeg','-nostdin','-loglevel','error','-y']+inputs+['-i',MIX,'-filter_complex',fc,'-map','[v]','-map',f'{k}:a','-c:v','libx264','-preset','slow','-crf','20','-maxrate','10M','-bufsize','20M','-pix_fmt','yuv420p','-r','30','-c:a','aac','-b:a','256k','-movflags','+faststart','-shortest',out]
subprocess.run(cmd,check=True)
print('fatto', nframes(out))
