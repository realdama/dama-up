# Revisione di un video con Gemini (stessa idea del plugin claude-video-vision, ma dallo script).
# Carica l'MP4 con la Files API, aspetta che sia ACTIVE e chiede una revisione con i tempi (mm:ss).
# Uso: python3 gemini_review.py video.mp4 [testo_atteso.txt] [modello]   (meglio una copia leggera 540x960)
# Chiave: variabile GEMINI_API_KEY (ambiente dama-up). Host: generativelanguage.googleapis.com.
import json, os, sys, time, urllib.request

KEY = os.environ['GEMINI_API_KEY']
BASE = 'https://generativelanguage.googleapis.com'
MODELS = ['gemini-3.1-pro-preview', 'gemini-3.8-flash', 'gemini-3.5-flash']

PROMPT = """Sei il revisore finale di un video TikTok verticale per "Dama Reservèe", canale di pesce di lusso.
La voce è dell'autore (italiano). Guarda e ascolta TUTTO il video e segnala SOLO problemi reali, con il tempo (mm:ss):
1. IMMAGINI: specie sbagliata rispetto a ciò che dice la voce (tonno rosso Thunnus thynnus, pinna gialla Thunnus
   albacares, tonno obeso Thunnus obesus), pesci di altre specie, luoghi o Paesi diversi da quelli nominati,
   immagini scollegate dalla frase, carcasse, momenti vuoti (2+ s senza titolo o elemento legato alla voce).
2. TESTI A SCHERMO: errori di ortografia, cifre diverse da quelle dette, testi tagliati o sovrapposti, sottotitoli
   fuori sincrono o diversi dalle parole dette.
3. AUDIO: parole tagliate o incomprensibili, salti di volume, tratti più veloci o più lenti degli altri, pause
   innaturali, musica che copre la voce, disturbi (click, ronzii, fruscii).
4. FATTI: affermazioni che ti sembrano false.
Rispondi in italiano, elenco puntato con tempo, gravità (ALTA/MEDIA/BASSA) e descrizione. Se una categoria è a posto
scrivi "OK". Chiudi con un voto da 1 a 10 per immagini, testi, audio e un giudizio: PRONTO o DA CORREGGERE."""


def req(url, data=None, headers=None, method=None):
    h = {'x-goog-api-key': KEY}
    h.update(headers or {})
    r = urllib.request.Request(url, data=data, headers=h, method=method)
    with urllib.request.urlopen(r, timeout=600) as f:
        return f.headers, f.read()


def upload(path):
    size = os.path.getsize(path)
    hd, _ = req(f'{BASE}/upload/v1beta/files', json.dumps({'file': {'display_name': os.path.basename(path)}}).encode(),
                {'X-Goog-Upload-Protocol': 'resumable', 'X-Goog-Upload-Command': 'start',
                 'X-Goog-Upload-Header-Content-Length': str(size), 'X-Goog-Upload-Header-Content-Type': 'video/mp4',
                 'Content-Type': 'application/json'})
    up = hd['X-Goog-Upload-URL']
    _, body = req(up, open(path, 'rb').read(), {'X-Goog-Upload-Offset': '0', 'X-Goog-Upload-Command': 'upload, finalize',
                                                 'Content-Length': str(size)})
    f = json.loads(body)['file']
    while f.get('state') == 'PROCESSING':
        time.sleep(5)
        _, body = req(f"{BASE}/v1beta/{f['name']}")
        f = json.loads(body)
    if f.get('state') != 'ACTIVE':
        sys.exit(f'upload non attivo: {f.get("state")}')
    return f


def main():
    path = sys.argv[1]
    atteso = open(sys.argv[2]).read() if len(sys.argv) > 2 and sys.argv[2] else ''
    models = [sys.argv[3]] if len(sys.argv) > 3 else MODELS
    f = upload(path)
    text = PROMPT + (f"\n\nTesto atteso della voce:\n{atteso}" if atteso else '')
    body = {'contents': [{'parts': [{'file_data': {'mime_type': 'video/mp4', 'file_uri': f['uri']}}, {'text': text}]}],
            'generationConfig': {'temperature': 0.2}}
    for m in models:
        try:
            # risposta in streaming (SSE): con le risposte lunghe la connessione normale veniva chiusa dal proxy
            r = urllib.request.Request(f'{BASE}/v1beta/models/{m}:streamGenerateContent?alt=sse', json.dumps(body).encode(),
                                       {'x-goog-api-key': KEY, 'Content-Type': 'application/json'})
            txt = []
            with urllib.request.urlopen(r, timeout=900) as fh:
                for line in fh:
                    line = line.decode('utf-8', 'ignore').strip()
                    if line.startswith('data:'):
                        d = json.loads(line[5:])
                        for c in d.get('candidates', []):
                            txt += [p.get('text', '') for p in c.get('content', {}).get('parts', [])]
            print(f'== {m}\n' + ''.join(txt))
            break
        except urllib.error.HTTPError as e:
            print(f'{m}: HTTP {e.code} {e.read()[:200]!r}', file=sys.stderr)
        except Exception as e:
            print(f'{m}: {e!r}', file=sys.stderr)
    try:
        req(f"{BASE}/v1beta/{f['name']}", method='DELETE')
    except Exception:
        pass


if __name__ == '__main__':
    main()
