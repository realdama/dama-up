# ingrandimento x4 a riquadri con Real-ESRGAN (modello per illustrazioni), pesi ufficiali
import sys,time,numpy as np,cv2,torch,torch.nn as nn,torch.nn.functional as F
torch.set_num_threads(2)
class RDB(nn.Module):
    def __init__(s,n=64,g=32):
        super().__init__(); s.conv1=nn.Conv2d(n,g,3,1,1); s.conv2=nn.Conv2d(n+g,g,3,1,1); s.conv3=nn.Conv2d(n+2*g,g,3,1,1); s.conv4=nn.Conv2d(n+3*g,g,3,1,1); s.conv5=nn.Conv2d(n+4*g,n,3,1,1)
    def forward(s,x):
        l=lambda t:F.leaky_relu(t,.2,inplace=True)
        a=l(s.conv1(x)); b=l(s.conv2(torch.cat((x,a),1))); c=l(s.conv3(torch.cat((x,a,b),1))); d=l(s.conv4(torch.cat((x,a,b,c),1))); return s.conv5(torch.cat((x,a,b,c,d),1))*.2+x
class RRDB(nn.Module):
    def __init__(s): super().__init__(); s.rdb1=RDB(); s.rdb2=RDB(); s.rdb3=RDB()
    def forward(s,x): return s.rdb3(s.rdb2(s.rdb1(x)))*.2+x
class Net(nn.Module):
    def __init__(s,b=6):
        super().__init__(); s.conv_first=nn.Conv2d(3,64,3,1,1); s.body=nn.Sequential(*[RRDB() for _ in range(b)]); s.conv_body=nn.Conv2d(64,64,3,1,1); s.conv_up1=nn.Conv2d(64,64,3,1,1); s.conv_up2=nn.Conv2d(64,64,3,1,1); s.conv_hr=nn.Conv2d(64,64,3,1,1); s.conv_last=nn.Conv2d(64,3,3,1,1)
    def forward(s,x):
        l=lambda t:F.leaky_relu(t,.2,inplace=True)
        f=s.conv_first(x); f=f+s.conv_body(s.body(f)); f=l(s.conv_up1(F.interpolate(f,scale_factor=2,mode="nearest"))); f=l(s.conv_up2(F.interpolate(f,scale_factor=2,mode="nearest"))); return s.conv_last(l(s.conv_hr(f)))
def carica(p):
    n=Net(); w=torch.load(p,map_location="cpu",weights_only=True); n.load_state_dict(w.get("params_ema",w.get("params",w)),strict=True); return n.eval()
def ingrandisci(img,net,esci=4,t=224,o=12,salta_nero=True):
    """img BGR uint8 -> ingrandita 'esci' volte; i riquadri neri si saltano"""
    H,W=img.shape[:2]; out=np.zeros((H*esci,W*esci,3),np.uint8); n=0; tot=((H+t-1)//t)*((W+t-1)//t); t0=time.time(); P=cv2.copyMakeBorder(img,o,o,o,o,cv2.BORDER_REFLECT_101)
    with torch.inference_mode():
        for y in range(0,H,t):
            for x in range(0,W,t):
                h,w=min(t,H-y),min(t,W-x); c=P[y:y+h+2*o,x:x+w+2*o]; n+=1
                if salta_nero and c.max()<6: continue
                i=torch.from_numpy(c[:,:,::-1].astype(np.float32).transpose(2,0,1)/255)[None]; r=net(i)[0].clamp(0,1).numpy().transpose(1,2,0)[:,:,::-1]; r=(r*255).round().astype(np.uint8)[o*4:(o+h)*4,o*4:(o+w)*4]
                if esci!=4: r=cv2.resize(r,(w*esci,h*esci),interpolation=cv2.INTER_AREA)
                out[y*esci:(y+h)*esci,x*esci:(x+w)*esci]=r
            print(f"{n}/{tot} {time.time()-t0:.0f}s",flush=True)
    return out
if __name__=="__main__":
    a,b,k=sys.argv[1],sys.argv[2],int(sys.argv[3]); box=list(map(int,sys.argv[4].split(","))) if len(sys.argv)>4 else None
    i=cv2.imread(a); i=i[box[1]:box[3],box[0]:box[2]] if box else i; cv2.imwrite(b,ingrandisci(i,carica("modello/anime6B.pth"),k))
