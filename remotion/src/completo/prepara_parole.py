# Dalle parole della voce montata (tempi) alle parole da mostrare: unisce i pezzi che Whisper spezza ("pesci vendito",
# "l 'acqua"...), corregge i nomi (ICCAT, chutoro, eBCD...) e le parole sentite male ("si è" -> "si sa", "le sushi" -> "il"),
# poi crea i gruppi dei sottotitoli (1-2 parole, coppie che non si separano, mai una parolina da sola).
# Uso: python3 prepara_parole.py <parole_voce.json>   (scrive parole.json e gruppi.json in questa cartella)
import json, sys

P = json.load(open(sys.argv[1]))
MERGE_PRE = ('l', 'all', 'c', 'dell', 'd', 'nell')
FIX = {'tono': 'tonno', 'toni': 'tonni', "e'": 'è', 'shutoro': 'chutoro', 'icat': 'ICCAT', "l'icat": "l'iccat", 'ebcd': 'eBCD',
       'hccp': 'HACCP', 'beso': 'obeso', 'tokyo': 'Tokyo'}
out = []; i = 0
while i < len(P):
    w = P[i]['w'].strip(); s = P[i]['s']; e = P[i]['e']; lw = w.lower().strip('.,?!')
    nxt = P[i + 1]['w'].strip().lower() if i + 1 < len(P) else ''
    if lw == 'pesci' and nxt.startswith('vendito'): t = 'pescivendolo'; e = P[i + 1]['e']; i += 1
    elif lw in MERGE_PRE and nxt.startswith("'"): t = lw + "'" + nxt[1:]; e = P[i + 1]['e']; i += 1
    elif lw == 'dama' and nxt.startswith('reserv'): t = 'Dama Reservèe'; e = P[i + 1]['e']; i += 1
    elif lw == 'la' and nxt.strip('.,') == 'kami': t = "l'akami"; e = P[i + 1]['e']; i += 1
    elif lw == 'lo' and nxt.strip('.,') == 'toro': t = "l'otoro"; e = P[i + 1]['e']; i += 1
    else: t = w
    t = t.strip('.,?!'); t = FIX.get(t.lower(), t)
    wl = t.lower() if t != 'Dama Reservèe' else t
    up = 'eBCD' if t == 'eBCD' else ("L'ICCAT" if wl == "l'iccat" else t.upper())
    out.append({'w': wl, 't': up, 's': round(s, 3), 'e': round(e, 3)}); i += 1
for k in range(1, len(out) - 1):
    if out[k]['w'] == 'è' and out[k - 1]['w'] == 'si' and out[k + 1]['w'] == 'sempre': out[k].update(w='sa', t='SA')
    if out[k]['w'] == 'le' and out[k + 1]['w'] == 'sushi': out[k].update(w='il', t='IL')
    if out[k]['w'] == 'e' and out[k + 1]['w'] == 'il' and k + 2 < len(out) and out[k + 2]['w'] == 'prezzo': out[k].update(w='è', t='È')
json.dump(out, open('parole.json', 'w'), ensure_ascii=False, indent=0)
# parole.json resta com'è (serve alle ancore w()/wa(): cambiare parole sposterebbe i conteggi). Le correzioni che
# riguardano SOLO il testo a schermo vanno qui sotto, verificate sul segnale e con Gemini (claude-video-vision):
# "si è/sa sempre" in realtà è "SAI sempre" (una sola S prima di "sempre"); "per i sashimi" è "per IL sashimi".
D = [dict(x) for x in out]; k = 0
while k < len(D) - 2:
    if D[k]['w'] == 'si' and D[k + 1]['w'] == 'sa' and D[k + 2]['w'] == 'sempre':
        D[k:k + 2] = [{'w': 'sai', 't': 'SAI', 's': D[k]['s'], 'e': D[k + 1]['e']}]
    if D[k]['w'] == 'i' and D[k + 1]['w'] == 'sashimi': D[k].update(w='il', t='IL')
    k += 1
out = D

FUN = set('il lo la i gli le un una uno di da dal del della dei delle nel nei nelle alla al a e ed che è se ma per con ha hai tu ti si in sono più sua suo suoi questi così anche non'.split())
PROT = {('tonno', 'rosso'), ('pinna', 'gialla'), ('tonno', 'obeso'), ('sangue', 'caldo'), ('tre', 'metri'), ('600', 'kg'), ('243', 'kg'), ('3', 'milioni'),
        ('40', 'anni'), ('tre', 'tonni'), ('mari', 'tropicali'), ('carne', 'chiara'), ('occhi', 'enormi'), ('poca', 'luce'), ('una', 'villa'), ('gennaio', '2026'),
        ('il', 're'), ('del', 'mare'), ('20', 'anni'), ('tre', 'parti'), ('fino', 'a'), ('composta', 'da'), ('pesci', 'a'), ('pinne', 'gialle'), ('nostri', 'mari'),
        ('carta', "d'identità")}
G = []; k = 0; n = len(out)
while k < n:
    a = out[k]; b = out[k + 1] if k + 1 < n else None; c = out[k + 2] if k + 2 < n else None
    g1 = (b['s'] - a['e']) if b else 9; g2 = (c['s'] - b['e']) if c else 9
    if b and c and a['w'] in FUN and len(a['t']) <= 3 and (b['w'], c['w']) in PROT and g1 < 0.25 and g2 < 0.25 and len(a['t'] + b['t'] + c['t']) <= 15:
        G.append([a, b, c]); k += 3; continue
    if b and g1 < 0.25 and len(a['t']) + len(b['t']) <= 14 and ((a['w'], b['w']) in PROT or a['w'] in FUN):
        if c and (b['w'], c['w']) in PROT and (a['w'], b['w']) not in PROT and g2 < 0.25:
            G.append([a]); k += 1; continue
        G.append([a, b]); k += 2; continue
    G.append([a]); k += 1
json.dump([[{'t': x['t'], 's': x['s'], 'e': x['e']} for x in g] for g in G], open('gruppi.json', 'w'), ensure_ascii=False, indent=0)
print(len(out), 'parole', len(G), 'gruppi')
