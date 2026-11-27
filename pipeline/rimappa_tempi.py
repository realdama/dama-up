# Riallinea parole, sottotitoli e scene dalla voce v6 alla v7 (stesse parole, tempi nuovi)
import json, numpy as np
o=json.load(open('wm6_rate.json')); n=json.load(open('wm7_rate.json'))
assert len(o)==len(n) and all(a['w']==b['w'] for a,b in zip(o,n)), 'parole diverse'
X=[];Y=[]
for a,b in zip(o,n): X+=[a['s'],a['e']]; Y+=[b['s'],b['e']]
X=np.array(X);Y=np.array(Y); i=np.argsort(X,kind='stable'); X,Y=X[i],Y[i]; Xu,iu=np.unique(X,return_index=True); Yu=Y[iu]
# per sicurezza: monotona
Yu=np.maximum.accumulate(Yu)
f=lambda t: float(np.interp(t,Xu,Yu,left=t+(Yu[0]-Xu[0]) if t>0 else 0,right=t+(Yu[-1]-Xu[-1])))
import sys; TOTAL=float(sys.argv[1])
base='/home/user/dama-up/remotion/src/tonno2/'
wt=json.load(open(base+'wt.json')); wd=json.load(open(base+'words.json')); tl=json.load(open(base+'timeline.json'))
for w in wt: w['s']=round(f(w['s']),3); w['e']=round(f(w['e']),3)
for g in wd:
    for w in g: w['s']=round(f(w['s']),3); w['e']=round(f(w['e']),3)
for k,(a,b) in tl['scenes'].items(): tl['scenes'][k]=[round(f(a),3) if a>0 else 0, round(f(b),3)]
tl['logo']=round(f(tl['logo']),3); tl['total']=TOTAL
json.dump(wt,open(base+'wt.json','w'),ensure_ascii=False); json.dump(wd,open(base+'words.json','w'),ensure_ascii=False); json.dump(tl,open(base+'timeline.json','w'),ensure_ascii=False,indent=1)
print('logo',tl['logo'],'totale',TOTAL, 'scene', {k:v for k,v in list(tl['scenes'].items())[:3]})
