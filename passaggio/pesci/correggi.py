# rifà la raccolta delle foto per le due specie prese male (nome scientifico simile a quello di un fiore)
import json,os,shutil,time,urllib.request,urllib.parse,concurrent.futures as CF
UA={'User-Agent':'enciclopedia-pesci/1.0'}; ult=[0]
def api(p,**q):
    for t in range(5):
        w=1.02-(time.time()-ult[0])
        if w>0: time.sleep(w)
        ult[0]=time.time()
        try: return json.load(urllib.request.urlopen(urllib.request.Request('https://api.inaturalist.org/v1/'+p+'?'+urllib.parse.urlencode(q),headers=UA),timeout=40))
        except Exception as e: print('riprovo',str(e)[:80]); time.sleep(5*(t+1))
    return {'results':[]}
def foto(r,morto):
    out=[]
    for i,p in enumerate(r.get('photos',[])[:3]):
        if p.get('license_code') in('cc0','cc-by','cc-by-sa'): d=p.get('original_dimensions') or {}; out.append(dict(p=p['id'],u=p['url'].replace('square','medium'),l=p['license_code'],a=p.get('attribution',''),o=r['id'],m=morto,i=i,f=r.get('faves_count',0),w=d.get('width',0),h=d.get('height',0),d=(r.get('place_guess') or '')[:60]))
    return out
T=json.load(open('dati/taxa.json'))
for k,nomi in (('palamita',['Sarda sarda']),('storione-beluga',['Huso huso','Acipenser huso']),('storione',['Acipenser baerii']),('storione-cobice',['Acipenser naccarii'])):
    g=None
    for n in nomi:
        for q in (dict(q=n,per_page=30),dict(q=n,rank='species',is_active='true',iconic_taxa='Actinopterygii',per_page=30)):
            r=[t for t in api('taxa',**q)['results'] if t['name'] in nomi and t.get('iconic_taxon_name')=='Actinopterygii']
            if r: g=r[0]; break
        if g: break
    if not g: print('non trovato',k); continue
    T[k]=[g['id'],g['name'],g['observations_count']]; F={}
    base=dict(taxon_id=g['id'],photo_license='cc0,cc-by,cc-by-sa',photos='true',quality_grade='research')
    for r in api('observations',term_id=17,term_value_id=19,per_page=100,order_by='votes',**base)['results']:
        for p in foto(r,1): F.setdefault(p['p'],p)
    for r in api('observations',per_page=130,order_by='votes',**base)['results']:
        for p in foto(r,0): F.setdefault(p['p'],p)
    json.dump(list(F.values()),open(f'dati/oss/{k}.json','w')); print(k,T[k],len(F),'pescati',sum(p['m'] for p in F.values()))
    shutil.rmtree(f'foto/{k}',ignore_errors=True); os.makedirs(f'foto/{k}')
    def una(p):
        try: open(f"foto/{k}/{p['p']}.jpg",'wb').write(urllib.request.urlopen(urllib.request.Request(p['u'],headers=UA),timeout=30).read()); return 1
        except Exception: return 0
    with CF.ThreadPoolExecutor(12) as ex: print(k,'scaricate',sum(ex.map(una,F.values())))
json.dump(T,open('dati/taxa.json','w'),ensure_ascii=False)
