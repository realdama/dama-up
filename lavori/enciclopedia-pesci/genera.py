"""Crea i moduli ES per il catalogo in una cartella separata dal servizio."""
import json
import math
from pathlib import Path
import runpy

BASE = Path(__file__).resolve().parent
verifica = runpy.run_path(str(BASE / 'abbinamenti.py'))['verifica']


def carica(nome):
    return json.loads((BASE / 'dati' / nome).read_text(encoding='utf-8'))


def univoci(righe, campo):
    valori = [r[campo] for r in righe]
    if not all(valori) or len(valori) != len(set(valori)):
        raise ValueError(f'Valori assenti o duplicati nel campo {campo}')


def catalogo(specie, taxa, vecchio):
    univoci(specie, 'k')
    univoci(specie, 'latino')
    chiavi = {s['k'] for s in specie}
    if set(taxa) != chiavi or not set(vecchio) <= chiavi:
        raise ValueError('Inventario incoerente tra specie, foto e catalogo storico')
    pesci, usati = [], set()
    for s in specie:
        k = s['k']
        verifica(s, taxa[k])
        if taxa[k][0] in usati:
            raise ValueError(f'ID foto duplicato per {k}')
        usati.add(taxa[k][0])
        prima = vecchio.get(k, {})
        if prima and any(s[c] != prima[c] for c in ('latino', 'nome', 'fao', 'gruppo')):
            raise ValueError(f'Controllare la corrispondenza con il catalogo esistente per {k}')
        p = dict(s, foto='', chi='', lic='', oss=0)
        alias = [x.strip() for v in (s['altri'], prima.get('altri','')) for x in v.split(',') if x.strip()]
        p['altri'] = ', '.join(dict.fromkeys(alias))
        if prima.get('lic'):
            if prima['lic'] != 'CC0' and not prima.get('chi'):
                raise ValueError(f'Autore mancante per {k}')
            p.update(foto=f'/pesci/{k}.webp', chi=prima['chi'], lic=prima['lic'], oss=prima['oss'])
        pesci.append(p)
    return pesci


def prepara():
    lettore = runpy.run_path(str(BASE / 'leggi.py'))
    specie = lettore['SPECIE']
    originali = runpy.run_path(str(BASE / 'specie.py'))['L']
    if [{k: v for k, v in s.items() if k != 'fao'} for s in specie] != originali:
        raise ValueError('Elenco specie non allineato al file specie.py')
    pesci = catalogo(specie, carica('taxa.json'), carica('catalogo-42.json'))
    schede = lettore['schede']()
    prodotti = lettore['prodotti']()
    feste = lettore['feste'](prodotti)
    qualita = lettore['qualita']()
    difetti = lettore['difetti'](qualita)
    if lettore['ERR']:
        raise ValueError(f"Correggere le schede prima della generazione {lettore['ERR'][:10]}")
    for lista in (prodotti, feste, qualita):
        univoci(lista, 'k')
    for k, s in schede.items():
        if ('p' in s) == ('e' in s) or ('e' in s and s['e'] not in range(1, 5)):
            raise ValueError(f'Indicazione di prezzo non valida per {k}')
        for _, minimo, massimo, _, _ in s.get('p', []):
            if not (math.isfinite(minimo) and math.isfinite(massimo) and 0 <= minimo <= massimo):
                raise ValueError(f'Intervallo di prezzo non valido per {k}')
    return {'catalogo.js': {'PESCI': pesci},
            'schede.js': {'SCHEDE': schede, 'PRODOTTI': prodotti, 'FESTE': feste,
                          'QUALITA': qualita, 'DIFETTI': difetti, 'FONTI': lettore['FONTI']}}


def genera(cartella):
    moduli = prepara()
    testi = {'package.json': '{"type":"module"}\n'}
    for nome, esportazioni in moduli.items():
        righe = ['// Dama Sea Trade · Generato da genera.py. Modificare le fonti e rigenerare.']
        for chiave, valore in esportazioni.items():
            dati = json.dumps(valore, ensure_ascii=False, allow_nan=False, separators=(',', ':'))
            righe.append(f'export const {chiave} = {dati};')
        testi[nome] = '\n'.join(righe) + '\n'
    cartella.mkdir(parents=True, exist_ok=True)
    for nome, testo in testi.items():
        (cartella / nome).write_text(testo, encoding='utf-8')
    return moduli


if __name__ == '__main__':
    cartella = BASE / 'uscita'
    moduli = genera(cartella)
    specie = moduli['catalogo.js']['PESCI']
    print(f"{len(specie)} schede, {sum(bool(p['foto']) for p in specie)} foto già presenti in Sea Trade")
    print(f'Moduli creati in {cartella}')
