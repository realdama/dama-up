"""Verifica l'associazione tra chiave, nome scientifico e ID iNaturalist."""

# Il nome della scheda e quello attivo su iNaturalist possono essere sinonimi.
# Per indicarne uno serve la coppia esatta e il relativo ID, mai un match parziale.
# https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi?id=257541
CONFERMATI = {
    'polpessa': ('Callistoctopus macropus', 1678340, 'Pinnoctopus macropus'),
    'palamita': ('Sarda sarda', 56940, 'Sarda sarda'),
    'storione-beluga': ('Huso huso', 102975, 'Huso huso'),
}


def verifica(specie, taxon):
    k = specie['k']
    if not isinstance(taxon, list) or len(taxon) != 3 or type(taxon[0]) is not int or taxon[0] <= 0:
        raise ValueError(f'ID iNaturalist mancante per {k}')
    latino, identificativo, nome = specie['latino'], taxon[0], taxon[1]
    if k in CONFERMATI:
        valido = (latino, identificativo, nome) == CONFERMATI[k]
    else:
        valido = bool(latino) and latino == nome
    if not valido:
        raise ValueError(f'Abbinamento iNaturalist da verificare per {k} ({latino}, {identificativo}, {nome})')


def cache_valida(file, identificativo):
    """Una raccolta si riusa solo per lo stesso ID, senza toccare i file precedenti."""
    if not file.exists():
        return False
    marca = file.with_suffix('.taxon')
    if marca.is_file() and marca.read_text(encoding='ascii').strip() == str(identificativo):
        return True
    raise ValueError(f'Cache non verificata per {file}. Conserva la vecchia raccolta a parte e riparti in una cartella pulita.')
