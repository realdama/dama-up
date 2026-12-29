# scrive public/js/catalogo.js (elenco e foto) e public/js/schede.js (testi) partendo da testi/, dati/specie.json e dati/foto.json
# uso: python3 -I enciclopedia/genera.py
import json, os, sys
QUI = os.path.dirname(os.path.abspath(__file__)); APP = os.path.dirname(QUI); sys.path.insert(0, QUI)
import leggi as L
J = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
sch = L.schede(); prod = L.prodotti(); fe = L.feste(prod); qu = L.qualita(); di = L.difetti(qu)
if L.ERR: print(*L.ERR, sep='\n'); sys.exit('testi da correggere')
foto = json.load(open(QUI + '/dati/foto.json')); sa = set(json.load(open(APP + '/public/pesce/testa.json'))['specie'])
SEZ = [('azzurro', 'Pesce azzurro'), ('pregiati', 'Pregiati'), ('scoglio', 'Di scoglio e di fondo'), ('merluzzi', 'Merluzzi e simili'), ('piatti', 'Piatti'), ('tonni', 'Tonni e pelagici'), ('squali', 'Squali e razze'), ('dolce', 'Acqua dolce'), ('gamberi', 'Gamberi e scampi'), ('granchi', 'Granchi, astici, aragoste'), ('cefalopodi', 'Calamari, seppie, polpi'), ('conchiglie', 'Conchiglie'), ('altro', 'Ricci e altro')]
righe, senza = [], []
for s in L.SPECIE:
    assert s['sez'] in dict(SEZ), s; fo = [x for x in foto.get(s['k'], []) if os.path.exists(f"{APP}/public/pesci/{x[0]}.webp")]
    if not fo: senza.append(s['k'])
    righe.append('  ' + J([s['k'], s['nome'], s['altri'], s['latino'], s['fao'], s['gruppo'], s['sez'], fo]))
open(APP + '/public/js/catalogo.js', 'w', encoding='utf8').write("""/* Dama Sea Trade: elenco dei pesci. Scritto da enciclopedia/genera.py: si cambiano i testi, non questo file.
   Nomi scientifici e codici FAO alfa-3 controllati sull'elenco ASFIS della FAO. Foto da iNaturalist e Wikimedia Commons. Autore, licenza e fonte sono indicati nella scheda.
   [chiave, nome, altri nomi, nome scientifico, codice FAO, gruppo, sezione, foto [[file, autore, licenza, osservazione, larghezza, altezza, fonte opzionale]…]]
   NON_SA: specie che il riconoscitore del telefono non conosce ancora, senza dipendere dalle immagini illustrative */
export const SEZ = """ + J(SEZ) + """;
export const PESCI = [
""" + ',\n'.join(righe) + """
].map(([k, nome, altri, latino, fao, gruppo, sez, foto]) => ({ k, nome, altri, latino, fao, gruppo, sez, foto: foto[0] ? '/pesci/carte/' + k + '.webp' : '', foti: foto.map(([f, chi, lic, oss, w, a, info]) => ({ f: '/pesci/' + f + '.webp', chi, lic, oss, w, a, info })) }));
export const NON_SA = """ + J([s['k'] for s in L.SPECIE if s['k'] not in sa]) + """;
""")
mesi = 'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split()
for v in sch.values():
    v.pop('_', None)
open(APP + '/public/js/schede.js', 'w', encoding='utf8').write("""/* Dama Sea Trade: testi dell'enciclopedia dei pesci. Scritto da enciclopedia/genera.py: si cambiano i testi in enciclopedia/testi/, non questo file.
   SCHEDE: r come si riconosce, x con chi si confonde, q qualità, t taglie, z provenienze, c cucina, u curiosità, n feste, s mesi, p prezzi [che cosa, min, max, fonti, mese] oppure e livello 1-4, f [forma, colori, segni] */
export const FONTI = """ + J(L.FONTI) + ';\nexport const SCHEDE = {\n' + ',\n'.join('  ' + J(k) + ':' + J(v) for k, v in sch.items()) + '\n};\nexport const PRODOTTI = [\n' + ',\n'.join('  ' + J(x) for x in prod) + '\n];\nexport const FESTE = [\n' + ',\n'.join('  ' + J(x) for x in fe) + '\n];\nexport const QUALITA = [\n' + ',\n'.join('  ' + J(x) for x in qu) + '\n];\nexport const DIFETTI = [\n' + ',\n'.join('  ' + J(x) for x in di) + '\n];\n')
print(len(righe), 'specie,', len(righe) - len(senza), 'con foto;', len(prod), 'prodotti,', len(fe), 'cucine,', len(qu), 'controlli,', len(di), 'difetti'); print('senza foto:', ' '.join(senza))
