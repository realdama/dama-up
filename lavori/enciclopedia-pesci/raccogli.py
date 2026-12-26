# foto da iNaturalist: solo osservazioni "research grade" e licenze CC0, CC BY, CC BY-SA. Una richiesta al secondo.
import json,time,urllib.request,urllib.parse,os,runpy
from pathlib import Path
os.chdir(os.path.dirname(os.path.abspath(__file__)))
abbinamenti=runpy.run_path('abbinamenti.py')
verifica=abbinamenti['verifica']
L=json.loads(Path('dati/specie.json').read_text(encoding='utf8')); os.makedirs('dati/oss',exist_ok=True); UA={'User-Agent':'enciclopedia-pesci/1.0'}
ult=[0]
def api(p,**q):
    for t in range(5):
        w=1.02-(time.time()-ult[0]); 
        if w>0: time.sleep(w)
        ult[0]=time.time()
        try: return json.load(urllib.request.urlopen(urllib.request.Request('https://api.inaturalist.org/v1/'+p+'?'+urllib.parse.urlencode(q),headers=UA),timeout=40))
        except Exception as e:
            print('riprovo',p,q.get('q') or q.get('taxon_id'),str(e)[:80],flush=True); time.sleep(6*(t+1))
    return {'results':[]}
T=json.loads(Path('dati/taxa.json').read_text(encoding='utf8')) if os.path.exists('dati/taxa.json') else {}
def foto(r,morto):
    out=[]
    for i,p in enumerate(r.get('photos',[])[:3]):
        if p.get('license_code') in('cc0','cc-by','cc-by-sa'): out.append(dict(p=p['id'],u=p['url'].replace('square','medium'),l=p['license_code'],a=p.get('attribution',''),o=r['id'],m=morto,i=i,f=r.get('faves_count',0),w=(p.get('original_dimensions') or {}).get('width',0),h=(p.get('original_dimensions') or {}).get('height',0),d=r.get('place_guess','')))
    return out
for n,x in enumerate(L):
    f='dati/oss/'+x['k']+'.json'
    if x['k'] not in T:
        r=api('taxa',q=x['latino'],rank='species',per_page=10)['results']
        g=[t for t in r if t.get('name')==x['latino'] and t.get('is_active',True)]
        if len(g)!=1:
            raise ValueError(f"Taxon da verificare manualmente per {x['k']}")
        T[x['k']]=[g[0]['id'],g[0]['name'],g[0].get('observations_count')]
        verifica(x,T[x['k']])
        with open('dati/taxa.json','w',encoding='utf8') as fp:
            json.dump(T,fp,ensure_ascii=False,indent=2)
    verifica(x,T[x['k']])
    tid=T[x['k']][0]; F={}
    # Una vecchia raccolta senza ID non prova a quale specie appartengano le foto.
    marca='dati/oss/'+x['k']+'.taxon'
    if abbinamenti['cache_valida'](Path(f),tid): continue
    if tid:
        base=dict(taxon_id=tid,quality_grade='research',photo_license='cc0,cc-by,cc-by-sa',photos='true')
        for r in api('observations',term_id=17,term_value_id=19,per_page=100,order_by='votes',**base)['results']:
            for p in foto(r,1): F.setdefault(p['p'],p)
        for r in api('observations',per_page=130,order_by='votes',**base)['results']:
            for p in foto(r,0): F.setdefault(p['p'],p)
    if not F:
        print('Nessuna foto',x['k'],flush=True)
        continue
    with open(f+'.tmp','w') as fp: json.dump(list(F.values()),fp)
    with open(marca,'w') as fp: fp.write(str(tid))
    os.replace(f+'.tmp',f)
    print(n,x['k'],T[x['k']],len(F),'morti',sum(p['m'] for p in F.values()),flush=True)
print('FINE')
