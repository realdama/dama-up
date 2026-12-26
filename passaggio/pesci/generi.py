# razza e calamaro: al posto delle uova, animali interi dello stesso genere (Raja, Loligo) per addestrare
import json,os,time,urllib.request,urllib.parse,concurrent.futures as CF
src=open('correggi.py').read(); a=src.index("UA={"); b=src.index("T=json.load(open('dati/taxa.json'))"); exec(src[a:b])
sc=json.load(open('provini/scelte-vivi.json')); V=json.load(open('provini/vivi-oss.json'))
uova={'razza':[4,5,6,7],'calamaro':[0,1,6]}
for k,gen in (('razza','Raja'),('calamaro','Loligo')):
    g=[t for t in api('taxa',q=gen,rank='genus',per_page=30)['results'] if t['name']==gen][0]
    via={p['o'] for p in V[k] if p['p'] in {sc['vivo-'+k][i] for i in uova[k]}}
    F={p['p']:p for p in V[k] if p['o'] not in via}
    vecchie=json.load(open(f'dati/oss/{k}.json'))
    if k=='razza': o={p['o'] for p in vecchie if p['p']==sc['razza'][0]}; F.update({p['p']:p for p in vecchie if p['o'] in o})
    for r in api('observations',taxon_id=g['id'],term_id=22,term_value_id=24,photo_license='cc0,cc-by,cc-by-sa',photos='true',quality_grade='research',per_page=150,order_by='votes')['results']:
        if r['id'] in via: continue
        for p in foto(r,0): F.setdefault(p['p'],p)
    if not os.path.exists(f'dati/oss-prima-{k}.json'): json.dump(vecchie,open(f'dati/oss-prima-{k}.json','w'))
    json.dump(list(F.values()),open(f'dati/oss/{k}.json','w'))
    def una(p):
        f=f"foto/{k}/{p['p']}.jpg"
        if os.path.exists(f): return 1
        try: open(f,'wb').write(urllib.request.urlopen(urllib.request.Request(p['u'],headers=UA),timeout=30).read()); return 1
        except Exception: return 0
    with CF.ThreadPoolExecutor(12) as ex: print(k,g['id'],'osservazioni',len({p['o'] for p in F.values()}),'foto',len(F),'scaricate',sum(ex.map(una,F.values())),flush=True)
