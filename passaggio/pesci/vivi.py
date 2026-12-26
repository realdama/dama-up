# foto dell'animale intero (non uova, non resti): annotazione iNaturalist «evidenza: organismo» + vivo
import json,os,sys,concurrent.futures as CF,urllib.request
src=open('correggi.py').read(); a=src.index("UA={"); b=src.index("T=json.load(open('dati/taxa.json'))")
import time,urllib.parse
exec(src[a:b])
T=json.load(open('dati/taxa.json')); out=json.load(open('provini/vivi-oss.json')) if os.path.exists('provini/vivi-oss.json') else {}
for k in sys.argv[1].split(','):
    F={}
    for extra in (dict(term_id=22,term_value_id=24),dict(term_id=17,term_value_id=18)):
        for r in api('observations',taxon_id=T[k][0],photo_license='cc0,cc-by,cc-by-sa',photos='true',quality_grade='research',per_page=60,order_by='votes',**extra)['results']:
            for p in foto(r,0): F.setdefault(p['p'],p)
    out[k]=list(F.values()); os.makedirs(f'foto/{k}',exist_ok=True)
    def una(p):
        f=f"foto/{k}/{p['p']}.jpg"
        if os.path.exists(f): return 1
        try: open(f,'wb').write(urllib.request.urlopen(urllib.request.Request(p['u'],headers=UA),timeout=30).read()); return 1
        except Exception: return 0
    with CF.ThreadPoolExecutor(12) as ex: print(k,len(F),'scaricate',sum(ex.map(una,F.values())),flush=True)
json.dump(out,open('provini/vivi-oss.json','w'))
