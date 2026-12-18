import sys,io,zlib,numpy as np,pikepdf
from PIL import Image,ImageCms
Image.MAX_IMAGE_PIXELS=None
from pikepdf import Name,Dictionary,Array,Stream
SRGB=ImageCms.createProfile("sRGB"); FOG="/usr/share/texlive/texmf-dist/tex/generic/colorprofiles/FOGRA39L_coated.icc"
def cmyk(im,tac=300):
    """RGB -> CMYK FOGRA39 (carta patinata, Europa) con inchiostro totale limitato"""
    t=ImageCms.buildTransform(SRGB,ImageCms.getOpenProfile(FOG),"RGB","CMYK",renderingIntent=ImageCms.Intent.RELATIVE_COLORIMETRIC,flags=ImageCms.Flags.BLACKPOINTCOMPENSATION)
    c=ImageCms.applyTransform(im.convert("RGB"),t); a=np.asarray(c).astype(np.float32); u=a/255; w=np.clip((u[:,:,2]-.80)/.15,0,1)*np.clip((.10-u[:,:,0])/.08,0,1)*np.clip((.10-u[:,:,3])/.08,0,1)*np.clip((u[:,:,1]-.45)/.15,0,1)*np.clip((.86-u[:,:,1])/.06,0,1); a[:,:,1]-=.035*255*w; del u,w   # arancio vivo: un filo meno magenta, stessa tinta dello schermo
    s=a.sum(2); L=tac/100*255; k=a[:,:,3]; over=s>L
    f=np.ones_like(s); f[over]=np.clip((L-k[over])/np.maximum(s[over]-k[over],1),0,1); a[:,:,:3]*=f[...,None]; a=a.round().astype(np.uint8)
    print("inchiostro massimo prima %.0f%% dopo %.0f%%"%(s.max()/2.55,a.astype(int).sum(2).max()/2.55)); return Image.fromarray(a,"CMYK")
def pdf(im,out,mm,taglio=None,q=94,titolo=""):
    """una pagina con l'immagine a misura reale; taglio = rifilo in mm (x0,y0,x1,y1)"""
    b=io.BytesIO(); im.save(b,"JPEG",quality=q,subsampling=0,optimize=True); pt=72/25.4; P=pikepdf.new(); W,H=mm[0]*pt,mm[1]*pt
    if im.mode=="CMYK":
        icc=Stream(P,open(FOG,"rb").read()); icc.N=4; icc.Alternate=Name.DeviceCMYK; icc=P.make_indirect(icc); cs=Array([Name.ICCBased,icc]); P.Root.OutputIntents=Array([Dictionary(Type=Name.OutputIntent,S=Name("/GTS_PDFX"),OutputConditionIdentifier="FOGRA39",Info="Coated FOGRA39 (ISO 12647-2:2004)",RegistryName="http://www.color.org",DestOutputProfile=icc)])
    else: cs=Name.DeviceRGB
    x=Stream(P,b.getvalue()); x.Type=Name.XObject; x.Subtype=Name.Image; x.Width=im.width; x.Height=im.height; x.BitsPerComponent=8; x.ColorSpace=cs; x.Filter=Name.DCTDecode
    if im.mode=="CMYK": x.Decode=Array([1,0,1,0,1,0,1,0])
    pg=P.add_blank_page(page_size=(W,H)); pg.Resources=Dictionary(XObject=Dictionary(Im=P.make_indirect(x))); pg.Contents=Stream(P,f"q {W:.3f} 0 0 {H:.3f} 0 0 cm /Im Do Q".encode())
    if taglio: t=[taglio[0]*pt,(mm[1]-taglio[3])*pt,taglio[2]*pt,(mm[1]-taglio[1])*pt]; pg.TrimBox=Array([round(v,3) for v in t]); pg.BleedBox=pg.MediaBox
    with P.open_metadata() as m: m["dc:title"]=titolo
    P.docinfo["/Title"]=titolo; P.save(out); import os; print(out.split("/")[-1],os.path.getsize(out)//1024,"KB",im.size,"dpi %.0f"%(im.width/mm[0]*25.4))
def pagina(l,mm,quota,abb=0,dpi=371):
    """locandina centrata su foglio nero, con i bordi che sfumano nel nero"""
    W=round((mm[0]+2*abb)/25.4*dpi); H=round((mm[1]+2*abb)/25.4*dpi); h=round(mm[1]*quota/25.4*dpi); w=round(h*l.width/l.height); a=np.asarray(l.resize((w,h),Image.LANCZOS)).astype(np.float32)
    top,left=(H-h)//2,(W-w)//2; p=np.pad(a,((top,H-h-top),(left,W-w-left),(0,0)),mode="edge"); yy=np.arange(H)[:,None]; xx=np.arange(W)[None]
    d=np.hypot(np.maximum(np.maximum(left-xx,xx-(left+w-1)),0)/max(left,1),np.maximum(np.maximum(top-yy,yy-(top+h-1)),0)/max(top,1)); f=np.clip(1-d*1.6,0,1)**2; return Image.fromarray((p*f[...,None]).round().astype(np.uint8))
