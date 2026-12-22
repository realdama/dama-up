"""Ponte tra Dama Home e CloudEdge.

CloudEdge non ha un collegamento ufficiale per altre app: qui si usa la libreria libera
pycloudedge (Apache-2.0). Risponde solo al server di Dama Home, sulla rete interna.
"""
import json, os, shutil, subprocess, sys, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from cloudedge import CloudEdgeClient
from cloudedge.exceptions import AuthenticationError, NetworkError, RateLimitError

PORTA = int(os.environ.get("CE_PORTA", "18790"))
CARTELLA = os.environ.get("CE_CARTELLA", "/tmp/cloudedge")
os.makedirs(CARTELLA, exist_ok=True)
CODICI = ["154", "103", "106", "118", "150", "167", "1007"]
stato = {"client": None, "disp": {}, "dirette": {}}
blocco = threading.RLock()


def errore(e):
    if isinstance(e, AuthenticationError):
        return 401, "Email o password di CloudEdge non corrette, oppure l'account è stato aperto su un altro telefono."
    if isinstance(e, RateLimitError):
        return 429, "CloudEdge chiede di aspettare qualche minuto prima di riprovare."
    if isinstance(e, NetworkError):
        return 502, "CloudEdge non risponde in questo momento."
    print("cloudedge:", type(e).__name__, flush=True)
    return 502, "CloudEdge ha dato un errore. Riprova tra poco."


def accedi(d):
    c = CloudEdgeClient(username=d["email"], password=d["password"], country_code=d.get("paese", "IT"), phone_code=d.get("prefisso", "+39"),
                        session_cache_file=os.path.join(CARTELLA, "sessione"), enable_network_ping=False)
    c.authenticate()
    stato["client"] = c
    return {"ok": True}


def parametri(c, sn):
    try:
        r = c.get_device_config(sn, CODICI)
    except Exception:
        return {}
    iot = r.get("iot") if isinstance(r, dict) else None
    if not isinstance(iot, dict) and isinstance(r, dict) and isinstance(r.get("result"), dict):
        iot = r["result"].get("iot")
    return iot if isinstance(iot, dict) else {}


def dispositivi(_):
    c = stato["client"]
    fuori = []
    for d in c.get_devices():
        sn = d.get("serial_number")
        if not sn:
            continue
        stato["disp"][sn] = d
        fuori.append({"sn": sn, "nome": d.get("name"), "tipo": d.get("type"), "online": bool(d.get("online")), "iot": parametri(c, sn)})
    return {"dispositivi": fuori}


def comanda(d):
    c, x = stato["client"], stato["disp"].get(d["sn"])
    c.set_device_config(d["sn"], {d["codice"]: d["valore"]}, auto_wake=True, device_id=(x or {}).get("device_id"))
    return {"ok": True}


def annex_b(b):
    """Da blocchi con lunghezza a formato Annex B, se serve."""
    if b[:4] == b"\0\0\0\1" or b[:3] == b"\0\0\1":
        return b
    fuori, i = bytearray(), 0
    while i + 4 <= len(b):
        n = int.from_bytes(b[i:i + 4], "big")
        if n <= 0 or i + 4 + n > len(b):
            return b
        fuori += b"\0\0\0\1" + b[i + 4:i + 4 + n]
        i += 4 + n
    return bytes(fuori)


def formato(b):
    for s in (b"\0\0\0\1", b"\0\0\1"):
        i = b.find(s)
        if i >= 0 and i + len(s) < len(b):
            n = b[i + len(s)]
            if (n >> 1) & 0x3F in (32, 33, 34):
                return "hevc"
            if n & 0x1F in (7, 8):
                return "h264"
    return None


class Diretta:
    def __init__(self, sn):
        self.sn, self.dir = sn, os.path.join(CARTELLA, "d-" + "".join(x for x in sn if x.isalnum()))
        shutil.rmtree(self.dir, ignore_errors=True)
        os.makedirs(self.dir)
        self.usata, self.ff, self.finita, self.perche = time.time(), None, False, ""
        c, x = stato["client"], stato["disp"].get(sn)
        self.s = c.create_streamer(x, on_video=self.video)
        threading.Thread(target=self.gira, daemon=True).start()

    def gira(self):
        try:
            self.s.run_session()
        except Exception as e:
            self.perche = type(e).__name__
        self.chiudi()

    def video(self, b):
        b = annex_b(bytes(b))
        if self.ff is None:
            f = formato(b)
            if not f:
                return
            tag = ["-tag:v", "hvc1"] if f == "hevc" else []
            self.ff = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-fflags", "+genpts", "-use_wallclock_as_timestamps", "1", "-f", f, "-i", "pipe:0", "-c", "copy", *tag,
                                        "-f", "hls", "-hls_time", "1", "-hls_list_size", "6", "-hls_flags", "delete_segments+independent_segments", "-hls_segment_type", "fmp4",
                                        os.path.join(self.dir, "index.m3u8")], stdin=subprocess.PIPE)
        try:
            self.ff.stdin.write(b)
            self.ff.stdin.flush()
        except (BrokenPipeError, OSError, ValueError):
            pass

    def chiudi(self):
        if self.finita:
            return
        self.finita = True
        try:
            self.s.request_stop()
        except Exception:
            pass
        if self.ff:
            try:
                self.ff.stdin.close()
            except OSError:
                pass
            try:
                self.ff.wait(3)
            except subprocess.TimeoutExpired:
                self.ff.kill()


def diretta(d):
    sn, x = d["sn"], stato["dirette"].get(d["sn"])
    if x is None or x.finita:
        x = stato["dirette"][sn] = Diretta(sn)
    x.usata = time.time()
    return {"pronta": os.path.exists(os.path.join(x.dir, "index.m3u8")), "finita": x.finita, "perche": x.perche, "cartella": x.dir}


def ferma(d):
    x = stato["dirette"].pop(d["sn"], None)
    if x:
        x.chiudi()
    return {"ok": True}


def guardiano():
    while True:
        time.sleep(5)
        for sn, x in list(stato["dirette"].items()):
            if time.time() - x.usata > 25:  # nessuno guarda più: si risparmia la batteria
                ferma({"sn": sn})
        if os.getppid() == 1 and os.environ.get("CE_PADRE") not in (None, "1"):
            os._exit(0)


VIE = {"/accedi": accedi, "/dispositivi": dispositivi, "/comanda": comanda, "/diretta": diretta, "/ferma": ferma}


class H(BaseHTTPRequestHandler):
    def do_POST(self):
        try:
            d = json.loads(self.rfile.read(int(self.headers.get("Content-Length") or 0)) or b"{}")
            if self.path not in VIE:
                return self.via(404, {"errore": "Percorso sconosciuto"})
            if self.path != "/accedi" and stato["client"] is None:
                return self.via(409, {"errore": "accedi"})
            if self.path in ("/diretta", "/ferma"):
                self.via(200, VIE[self.path](d))
            else:
                with blocco:
                    r = VIE[self.path](d)
                self.via(200, r)
        except Exception as e:
            c, m = errore(e)
            self.via(c, {"errore": m})

    def via(self, c, o):
        b = json.dumps(o).encode()
        self.send_response(c)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    threading.Thread(target=guardiano, daemon=True).start()
    print("cloudedge: ponte pronto", flush=True)
    ThreadingHTTPServer(("127.0.0.1", PORTA), H).serve_forever()
