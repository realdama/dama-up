import json,cv2,os,sys
from PIL import Image,ImageDraw,ImageFont
W,H=150,113; N=8; V=json.load(open('provini/vivi-oss.json')); sc=json.load(open('provini/scelte-vivi.json')); ks=sys.argv[2].split(','); ft=ImageFont.load_default(15)
im=Image.new('RGB',(W*N,len(ks)*(2*(H+4)+18)),'white'); d=ImageDraw.Draw(im); y=0
for k in ks:
    r=[]; vis=set()
    for p in V.get(k,[]):
        f=f"foto/{k}/{p['p']}.jpg"
        if p['o'] in vis or not os.path.exists(f): continue
        g=cv2.imread(f,0)
        if g is None: continue
        vis.add(p['o']); a2=p['w']/max(1,p['h']); r.append((min(1,cv2.Laplacian(cv2.resize(g,(480,int(480*g.shape[0]/g.shape[1]))),cv2.CV_64F).std()/28)+(.4 if a2>1.2 else 0)+min(1,p['f']/4)*.4,p['p']))
    r.sort(reverse=True); sc['vivo-'+k]=[p for _,p in r[:16]]; d.text((4,y+1),'vivo '+k,fill='black',font=ft); y+=18
    for x,p in enumerate(sc['vivo-'+k]):
        q=Image.open(f'foto/{k}/{p}.jpg').convert('RGB'); q.thumbnail((W-4,H-2)); X=x%N*W; Y=y+x//N*(H+4); im.paste(q,(X+2,Y)); d.rectangle((X+2,Y+1,X+24,Y+17),fill='white'); d.text((X+6,Y+1),str(x),fill='black',font=ft)
    y+=2*(H+4)
json.dump(sc,open('provini/scelte-vivi.json','w')); im.save(f'provini/{sys.argv[1]}.jpg',quality=80)
