"""Verifiche locali della generazione. Non richiedono credenziali o rete."""
import json
from pathlib import Path
import runpy
import tempfile
import unittest

BASE = Path(__file__).resolve().parent
g = runpy.run_path(str(BASE / 'genera.py'))


class Prove(unittest.TestCase):
    def test_inventario(self):
        moduli = g['prepara']()
        ps, s = moduli['catalogo.js']['PESCI'], moduli['schede.js']
        self.assertEqual(len(ps), 173)
        self.assertEqual({p['k'] for p in ps}, set(s['SCHEDE']))
        self.assertEqual([len(s[k]) for k in ('PRODOTTI','FESTE','QUALITA','DIFETTI')], [24,16,7,29])
        self.assertEqual(sum(len(x['piatti']) for x in s['FESTE']), 86)
        self.assertNotIn('chele', s['SCHEDE']['percebes']['f'][2])
        self.assertTrue(all(1 <= m <= 12 for v in s['SCHEDE'].values() for m in v['s']))

    def test_crediti(self):
        storico = g['carica']('catalogo-42.json')
        pesci = {p['k']:p for p in g['prepara']()['catalogo.js']['PESCI']}
        self.assertEqual(len(storico), 42)
        self.assertEqual(sum(bool(p['foto']) for p in pesci.values()), 41)
        for k, s in storico.items():
            self.assertTrue(all(pesci[k][c] == s[c] for c in s if c != 'altri'))
            for nome in filter(bool, s['altri'].split(', ')):
                self.assertIn(nome, pesci[k]['altri'].split(', '))
            self.assertEqual(pesci[k]['foto'], f'/pesci/{k}.webp' if s.get('lic') else '')

    def test_abbinamenti(self):
        taxa = g['carica']('taxa.json')
        specie = {s['k']: s for s in g['carica']('specie.json')}
        for k, sbagliato in [('palamita', [78832, 'Ranunculus sardous', 0]),
                             ('storione-beluga', [55858, 'Cornus mas', 0]),
                             ('polpessa', [1, 'Pinnoctopus macropus', 0]),
                             ('alici', [0, '', 0])]:
            with self.subTest(k=k):
                with self.assertRaises(ValueError):
                    g['verifica'](specie[k], sbagliato)
                g['verifica'](specie[k], taxa[k])

    def test_duplicati(self):
        specie = g['carica']('specie.json')
        with self.assertRaises(ValueError):
            g['catalogo'](specie + [specie[0]], g['carica']('taxa.json'), {})

    def test_intervallo_errato(self):
        f = runpy.run_path(str(BASE / 'leggi.py'))['schede']
        f.__globals__['righe'] = lambda _: [(1, '@alici'), (2, 's: 9-13')]
        with self.assertRaisesRegex(ValueError, 'intervallo mensile'):
            f()

    def test_cache(self):
        cache_valida = runpy.run_path(str(BASE / 'abbinamenti.py'))['cache_valida']
        with tempfile.TemporaryDirectory() as nome:
            foto = Path(nome) / 'palamita.json'
            self.assertFalse(cache_valida(foto, 56940))
            foto.write_text('[]')
            with self.assertRaises(ValueError):
                cache_valida(foto, 56940)
            marca = foto.with_suffix('.taxon')
            marca.write_text('78832')
            with self.assertRaises(ValueError):
                cache_valida(foto, 56940)
            self.assertEqual(foto.read_text(), '[]')
            self.assertEqual(marca.read_text(), '78832')
            marca.write_text('56940')
            self.assertTrue(cache_valida(foto, 56940))

    def test_ripetibile(self):
        with tempfile.TemporaryDirectory() as nome:
            cartella = Path(nome)
            g['genera'](cartella)
            prima = {f.name: f.read_bytes() for f in cartella.iterdir()}
            g['genera'](cartella)
            self.assertEqual(prima, {f.name: f.read_bytes() for f in cartella.iterdir()})
            self.assertEqual(set(prima), {'catalogo.js','schede.js','package.json'})
            self.assertEqual(json.loads(prima['package.json'])['type'], 'module')


if __name__ == '__main__':
    unittest.main()
