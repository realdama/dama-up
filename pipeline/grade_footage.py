# Prepara i video stock: taglio verticale 1080x1920 (centro x scelto), 30 fps, correzione colore cinematografica uniforme.
# Input hd_<nome>.mp4 -> remotion/public/vid/<nome>.mp4 (cartella esclusa da git: si rigenera con stock_pexels.py + questo script).
# Prepara i video: taglio verticale 1080x1920, 30 fps, correzione colore cinematografica uniforme (ombre fredde, luci calde)
import subprocess, json, concurrent.futures as cf
G="eq=contrast=1.07:brightness=-0.03:saturation=0.9:gamma=0.97,colorbalance=rs=-0.03:bs=0.05:bm=0.02:rh=0.03:gh=0.01:bh=-0.02,vignette=angle=PI/4.5"
# nome: (centro x del taglio 0-1, inizio s, fine s, rallenta)
C={'cut':(0.45,0,18,1),'carry':(None,0,8,0.5),'unload':(None,0,35,1),'rays':(0.5,0,14,1),'school':(None,0,11,1),
   'villa':(0.5,0,20,1),'tokyo':(0.5,0,24,1),'tokyo2':(None,0,8,1),'boats':(0.48,0,12,1),'sea':(0.5,0,33,1),
   'market':(0.5,0,18,1),'drone':(0.45,0,12,1),'sashimi':(0.5,0,14,1),'sear':(None,0,10,1),'ice':(0.5,0,13,1),'net':(0.5,0,30,1)}
def run(k):
    cx,a,b,sp=C[k]
    vf=[]
    if cx is not None: vf.append(f"crop=ih*9/16:ih:(iw-ih*9/16)*{cx}:0")
    vf.append("scale=1080:1920:flags=lanczos")
    if sp!=1: vf.append(f"setpts={1/sp}*PTS")
    vf+=["fps=30","unsharp=5:5:0.35",G,"format=yuv420p"]
    out=f'/home/user/dama-up/remotion/public/vid/{k}.mp4'
    cmd=['ffmpeg','-nostdin','-loglevel','error','-y','-ss',str(a),'-t',str(b-a),'-i',f'hd_{k}.mp4','-an','-vf',','.join(vf),'-c:v','libx264','-preset','medium','-crf','19','-g','30','-movflags','+faststart',out]
    subprocess.run(cmd,check=True)
    d=subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',out],capture_output=True,text=True).stdout.strip()
    return k,d
with cf.ThreadPoolExecutor(4) as ex:
    for r in ex.map(run,C): print(r)
