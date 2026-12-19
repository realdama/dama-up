import cv2,numpy as np,os
from PIL import Image
P='/home/claude/dama-up/app-dama-grooming/public/'
m=Image.open('/home/claude/dama-up/assets/dama-zampa/logo-dama-zampa-3000.webp').convert('RGBA')
def salva(im,f,q): im.save(f,'WEBP',quality=q,method=6,alpha_quality=95); print(os.path.basename(f),im.size,os.path.getsize(f)//1024,'KB')
salva(m.resize((1100,1100),Image.LANCZOS),P+'zampa-logo.webp',86); salva(m.resize((400,400),Image.LANCZOS),P+'../logo.webp',86)
for n in ('addestramento','toelettatura'): salva(Image.open(f'/tmp/zz/st-{n}.png').convert('RGBA').resize((640,640),Image.LANCZOS),P+f'zampa-{n}.webp',88)
# la scritta vera del logo, presa dalla locandina di stampa dove sta da sola sul nero
t=np.asarray(Image.open('/tmp/zz/loc-000.jpg').convert('RGB').crop((1130,140,2784,744))).astype(np.float32)
a=np.clip((t.max(2)-14)/(236-14),0,1); a=np.where(a<.02,0,a); rgb=np.where(a[:,:,None]>0,np.clip((t-6)/np.maximum(a[:,:,None],1e-3),0,255),0)
s=Image.fromarray(np.dstack([rgb,a*255]).round().clip(0,255).astype(np.uint8),'RGBA'); b=s.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox(); s=s.crop((b[0]-6,b[1]-6,b[2]+6,b[3]+6)); s=s.resize((900,round(900*s.height/s.width)),Image.LANCZOS); salva(s,P+'zampa-scritta.webp',88)
o=Image.new('RGB',(1900,760),(24,22,22)); 
for i,(f,w) in enumerate((('zampa-logo',420),('zampa-addestramento',300),('zampa-toelettatura',300),('zampa-scritta',620))):
    x=Image.open(P+f+'.webp').convert('RGBA'); x=x.resize((w,round(w*x.height/x.width)),Image.LANCZOS); o.paste(x,(20+[0,440,760,1100][i],40),x); y=x.resize((x.width//4,x.height//4),Image.LANCZOS); o.paste(y,(20+[0,440,760,1100][i],520),y)
o.save('/tmp/zz/esporta.png')
