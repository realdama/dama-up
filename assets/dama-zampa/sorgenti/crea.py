import sys; from pdf import *
S=sys.argv[1]; C=S+"/consegna/stampa/"; A=S+"/wt/app-dama-grooming/public/"
p=Image.open("listino4096.png").convert("RGB")
a3=pagina(p,(297,420),.97,abb=3,dpi=360); pdf(cmyk(a3),C+"Listino Dama Zampa A3 tipografia.pdf",(303,426),taglio=(3,3,300,423),q=95,titolo="Listino Dama Zampa A3")
a4=pagina(p,(210,297),.965,dpi=360); pdf(a4,A+"listino-zampa-stampa.pdf",(210,297),q=90,titolo="Listino Dama Zampa")
l=Image.open("logo6000.png"); l.save(C+"Dama Zampa logo stampa trasparente.png",dpi=(300,300),optimize=True); n=Image.new("RGB",l.size); n.paste(l,(0,0),l); del l
pdf(cmyk(n),C+"Dama Zampa logo tipografia.pdf",(508,508),q=95,titolo="Dama Zampa logo")
