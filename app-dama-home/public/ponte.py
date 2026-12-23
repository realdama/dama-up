#!/usr/bin/env python3
"""Dama Home - Ponte di casa.

Si tiene su un computer acceso in casa (Windows, Mac, Linux o Raspberry Pi) collegato allo stesso Wi-Fi della TV.
Trova e comanda Fire TV, Chromecast e Google TV, Apple TV e HomePod. Parla solo con il tuo Dama Home.

Uso:   python3 ponte.py CODICE          (il codice lo mostra l'app; serve solo la prima volta)
       python3 ponte.py --avvio         (parte da solo quando accendi il computer)
       python3 ponte.py --via           (toglie il ponte da questo computer)
"""
import asyncio, json, os, pathlib, platform, re, socket, ssl, subprocess, sys, time, urllib.error, urllib.request, venv, xml.etree.ElementTree as ET

INDIRIZZO = os.environ.get("DAMA_HOME", "__INDIRIZZO__")
VERSIONE = "1.0"
CASA = pathlib.Path(os.environ.get("DAMA_PONTE", str(pathlib.Path.home() / ".dama-ponte")))
CONF = CASA / "ponte.json"
LIBRERIE = ["pychromecast==14.1.1", "pyatv==0.18.0", "androidtvremote2==0.3.3"]
WIN = platform.system() == "Windows"


def dico(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


def leggi_conf():
    try:
        return json.loads(CONF.read_text("utf-8"))
    except Exception:
        return {}


def scrivi_conf(c):
    CASA.mkdir(parents=True, exist_ok=True)
    t = CONF.with_suffix(".tmp")
    t.write_text(json.dumps(c, indent=1), "utf-8")
    try:
        os.chmod(t, 0o600)
    except OSError:
        pass
    t.replace(CONF)


def prepara():
    """Le librerie stanno in una cartella loro: non toccano il resto del computer."""
    amb = CASA / "ambiente"
    py = amb / ("Scripts/python.exe" if WIN else "bin/python")
    if os.environ.get("DAMA_PONTE_PRONTO") or pathlib.Path(sys.prefix) == amb:
        return
    segno = amb / "pronto.txt"
    if not segno.exists() or segno.read_text() != " ".join(LIBRERIE):
        dico("Preparo le librerie, serve un minuto...")
        venv.create(amb, with_pip=True)
        subprocess.check_call([str(py), "-m", "pip", "install", "-q", "--disable-pip-version-check", *LIBRERIE])
        segno.write_text(" ".join(LIBRERIE))
    if __name__ == "__main__":
        sys.exit(subprocess.call([str(py), str(pathlib.Path(__file__).resolve()), *sys.argv[1:]]))


def chiama(via, corpo, token=None, attesa=40):
    r = urllib.request.Request(INDIRIZZO + via, json.dumps(corpo).encode(), {"Content-Type": "application/json", "User-Agent": "DamaPonte/" + VERSIONE, **({"Authorization": "Bearer " + token} if token else {})})
    try:
        with urllib.request.urlopen(r, timeout=attesa) as x:
            return x.status, json.loads(x.read() or b"{}")
    except urllib.error.HTTPError as e:
        try:
            return e.code, json.loads(e.read() or b"{}")
        except Exception:
            return e.code, {}


class Guasto(Exception):
    """Un errore da mostrare così com'è nell'app."""


# ---------------------------------------------------------------- Fire TV
CHIAVE_FIRE = "0987654321"  # quella pubblica dell'app Fire TV: il permesso vero è il PIN mostrato dalla TV
APP_FIRE = [("com.netflix.ninja", "Netflix"), ("com.amazon.firebat", "Prime Video"), ("com.amazon.firetv.youtube", "YouTube"), ("com.disney.disneyplus", "Disney+")]


class FireTV:
    genere = "firetv"

    def __init__(s, conf, rif, nome, ip, modello=""):
        s.conf, s.rif, s.nome, s.ip, s.modello = conf, rif, nome, ip, modello
        s.online, s.app, s.letto, s.stato = True, [], 0, {}
        s.porta = conf.get("porta_fire", 8080)
        s.dial = conf.get("dial_fire", 8009)
        c = ssl.create_default_context()
        c.check_hostname, c.verify_mode = False, ssl.CERT_NONE  # la TV usa un certificato fatto in casa
        s.ssl = None if conf.get("fire_http") else c

    @property
    def token(s):
        return s.conf.get("token", {}).get(s.rif)

    def _via(s, metodo, via, corpo=None, attesa=6):
        h = {"X-Api-Key": CHIAVE_FIRE, "User-Agent": "okhttp/4.10.0", "Content-Type": "application/json; charset=utf-8"}
        if s.token:
            h["X-Client-Token"] = s.token
        r = urllib.request.Request(f"http{'s' if s.ssl else ''}://{s.ip}:{s.porta}{via}", (json.dumps(corpo) if corpo is not None else "").encode() if metodo == "POST" else None, h, method=metodo)
        with urllib.request.urlopen(r, timeout=attesa, context=s.ssl) as x:
            t = x.read()
            try:
                return json.loads(t or b"{}")
            except ValueError:
                return {}

    def _sveglia(s):
        try:
            urllib.request.urlopen(urllib.request.Request(f"http://{s.ip}:{s.dial}/apps/FireTVRemote", b"", {"Content-Type": "text/plain; charset=utf-8"}, method="POST"), timeout=4).read()
        except urllib.error.HTTPError:
            pass
        time.sleep(1.2)

    def via(s, metodo, via, corpo=None):
        try:
            return s._via(metodo, via, corpo)
        except urllib.error.HTTPError as e:
            if e.code in (401, 403):
                raise Guasto("La Fire TV non riconosce più Dama Home: abbinala di nuovo.")
            raise Guasto(f"La Fire TV non ha accettato il comando ({e.code}).")
        except OSError:
            try:
                s._sveglia()
                return s._via(metodo, via, corpo)
            except urllib.error.HTTPError as e:
                raise Guasto(f"La Fire TV non ha accettato il comando ({e.code}).")
            except OSError:
                raise Guasto("La Fire TV non risponde: controlla che sia accesa e sullo stesso Wi-Fi.")

    async def aggiorna(s):
        if time.time() - s.letto < 60:
            return
        s.letto = time.time()

        def giro():
            try:
                if s.token:
                    s._via("GET", "/v1/FireTV/status", attesa=4)
                    if not s.app:
                        l = s._via("GET", "/v1/FireTV/appsV2", attesa=8)
                        l = l if isinstance(l, list) else next((x for x in l.values() if isinstance(x, list)), []) if isinstance(l, dict) else []
                        for a in l:
                            v = a.get("appId") or a.get("packageName") or a.get("id")
                            n = a.get("name") or a.get("displayName") or a.get("appName") or a.get("title")
                            if v and n:
                                s.app.append({"v": v, "n": n})
                else:
                    socket.create_connection((s.ip, s.dial), 3).close()
                s.online = True
            except urllib.error.HTTPError as e:
                s.online = True
                if e.code in (401, 403) and s.token:
                    s.conf["token"].pop(s.rif, None)
                    scrivi_conf(s.conf)
            except OSError:
                try:
                    socket.create_connection((s.ip, s.dial), 3).close()
                    s.online = True  # dorme ma si può svegliare
                except OSError:
                    s.online = False
        await asyncio.to_thread(giro)
        if s.token and not s.app:
            s.app = [{"v": v, "n": n} for v, n in APP_FIRE]

    async def abbina(s):
        await asyncio.to_thread(s._sveglia)
        await asyncio.to_thread(s.via, "POST", "/v1/FireTV/pin/display", {"friendlyName": "Dama Home"})

    async def pin(s, p):
        r = await asyncio.to_thread(s.via, "POST", "/v1/FireTV/pin/verify", {"pin": p})
        t = r.get("description")
        if not t:
            raise Guasto("PIN non giusto: guarda di nuovo il numero sulla TV.")
        s.conf.setdefault("token", {})[s.rif] = t
        scrivi_conf(s.conf)
        s.letto = 0
        await s.aggiorna()

    async def comanda(s, k, v):
        tasto = lambda a: asyncio.to_thread(s.via, "POST", f"/v1/FireTV?action={a}")
        if k == "acceso":
            if v:
                await asyncio.to_thread(s._sveglia)
                await tasto("home")
            else:
                await tasto("sleep")
            s.stato["acceso"] = bool(v)
        elif k == "x:tasto":
            await tasto({"su": "dpad_up", "giu": "dpad_down", "sinistra": "dpad_left", "destra": "dpad_right", "ok": "select", "indietro": "back", "home": "home", "menu": "menu"}[v])
        elif k == "x:media":
            if v in ("play", "pause"):
                await asyncio.to_thread(s.via, "POST", "/v1/media?action=play")
            else:
                await asyncio.to_thread(s.via, "POST", "/v1/media?action=scan", {"direction": "forward" if v == "avanti" else "back", "durationInSeconds": "10", "speed": "1", "keyAction": {"keyActionType": "keyDown"}})
        elif k == "x:app":
            await asyncio.to_thread(s.via, "POST", "/v1/FireTV/app/" + urllib.request.quote(v, safe=""))
        else:
            raise Guasto("La Fire TV non ha questo comando.")

    def scheda(s):
        return {"rif": s.rif, "genere": s.genere, "nome": s.nome, "modello": s.modello, "online": s.online, "abbinato": bool(s.token), "stato": s.stato, "app": s.app}


def cerca_fire(attesa=3.0):
    """Chiede sulla rete chi sa fare da TV (SSDP) e tiene solo gli apparecchi Amazon."""
    msg = "\r\n".join(["M-SEARCH * HTTP/1.1", "HOST: 239.255.255.250:1900", 'MAN: "ssdp:discover"', "MX: 2", "ST: urn:dial-multiscreen-org:service:dial:1", "", ""]).encode()
    trovati, visti = [], set()
    q = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    q.settimeout(0.5)
    q.setsockopt(socket.IPPROTO_IP, socket.IP_MULTICAST_TTL, 2)
    try:
        for _ in range(2):
            q.sendto(msg, ("239.255.255.250", 1900))
        fine = time.time() + attesa
        while time.time() < fine:
            try:
                d, (ip, _) = q.recvfrom(4096)
            except socket.timeout:
                continue
            m = re.search(rb"(?im)^location:\s*(http://\S+)", d)
            if not m or ip in visti:
                continue
            visti.add(ip)
            t = descrizione(m[1].decode())
            if t and "amazon" in (t["marca"] + t["modello"]).lower():
                trovati.append({**t, "ip": ip})
    except OSError:
        pass
    finally:
        q.close()
    return trovati


def descrizione(url):
    try:
        with urllib.request.urlopen(url, timeout=3) as r:
            x = ET.fromstring(r.read(60000))
    except Exception:
        return None
    g = lambda n: next((e.text or "" for e in x.iter() if e.tag.split("}")[-1] == n), "")
    return {"nome": g("friendlyName"), "marca": g("manufacturer"), "modello": g("modelName"), "udn": g("UDN").replace("uuid:", "")}


# ---------------------------------------------------------------- Chromecast e altoparlanti Google
class Cast:
    genere = "cast"
    app = [{"v": "233637DE", "n": "YouTube"}, {"v": "CC32E753", "n": "Spotify"}]

    def __init__(s, cc):
        s.cc, s.rif, s.nome, s.modello = cc, "cast-" + str(cc.uuid), cc.name, cc.model_name or ""
        s.online, s.stato = False, {}
        cc.start()

    async def aggiorna(s):
        c = s.cc
        s.online = bool(c.socket_client.is_connected)
        st, md = c.status, c.media_controller.status
        if st:
            s.stato = {"acceso": not c.is_idle, "volume": round((st.volume_level or 0) * 100), "muto": bool(st.volume_muted), "adesso": None if c.is_idle else st.display_name, "titolo": md.title if md and md.player_state in ("PLAYING", "PAUSED", "BUFFERING") else None}

    async def comanda(s, k, v):
        c = s.cc

        def fai():
            if not c.socket_client.is_connected:
                raise Guasto("Il Chromecast non risponde: controlla che sia acceso.")
            if k == "acceso":
                c.start_app("CC1AD845") if v else c.quit_app()
            elif k == "x:volume":
                c.set_volume(v / 100)
            elif k == "x:muto":
                c.set_volume_muted(bool(v))
            elif k == "x:media":
                m = c.media_controller
                if not m.status or m.status.player_state in (None, "UNKNOWN", "IDLE"):
                    raise Guasto("In questo momento non sta riproducendo niente.")
                {"play": m.play, "pause": m.pause, "avanti": lambda: m.seek((m.status.adjusted_current_time or 0) + 15), "indietro": lambda: m.seek(max(0, (m.status.adjusted_current_time or 0) - 15))}[v]()
            elif k == "x:app":
                c.start_app(v)
            else:
                raise Guasto("Questo apparecchio non ha il comando.")
        await asyncio.to_thread(fai)

    def scheda(s):
        return {"rif": s.rif, "genere": "cast", "nome": s.nome, "modello": s.modello, "online": s.online, "abbinato": True, "stato": s.stato, "app": s.app if s.cc.cast_type == "cast" else s.app[1:]}


# ---------------------------------------------------------------- Google TV e Android TV (telecomando)
class GoogleTV:
    genere = "googletv"
    app = [{"v": "https://www.netflix.com/title", "n": "Netflix"}, {"v": "https://www.youtube.com", "n": "YouTube"}, {"v": "https://app.primevideo.com", "n": "Prime Video"}, {"v": "https://www.disneyplus.com", "n": "Disney+"}]

    def __init__(s, conf, rif, nome, ip):
        from androidtvremote2 import AndroidTVRemote
        s.conf, s.rif, s.nome, s.ip, s.modello = conf, rif, nome, ip, ""
        s.tv = AndroidTVRemote("Dama Home", str(CASA / "tv-cert.pem"), str(CASA / "tv-chiave.pem"), ip)
        s.online, s.collegata, s.riprova = True, False, 0

    @property
    def abbinato(s):
        return s.rif in s.conf.get("googletv", [])

    async def aggiorna(s):
        if s.abbinato and not s.collegata and time.time() > s.riprova:
            s.riprova = time.time() + 60
            from androidtvremote2 import CannotConnect, ConnectionClosed, InvalidAuth
            try:
                await s.tv.async_generate_cert_if_missing()
                await s.tv.async_connect()
                s.tv.keep_reconnecting()
                s.collegata = s.online = True
            except InvalidAuth:
                s.conf["googletv"].remove(s.rif)
                scrivi_conf(s.conf)
            except (CannotConnect, ConnectionClosed, OSError):
                s.online = False

    async def abbina(s):
        await s.tv.async_generate_cert_if_missing()
        await s.tv.async_start_pairing()

    async def pin(s, p):
        try:
            await s.tv.async_finish_pairing(p.upper())
        except Exception:
            raise Guasto("Codice non giusto: guarda di nuovo la TV.")
        s.conf.setdefault("googletv", []).append(s.rif)
        scrivi_conf(s.conf)
        s.riprova = 0
        await s.aggiorna()

    async def comanda(s, k, v):
        if not s.collegata:
            raise Guasto("La TV non risponde: controlla che sia accesa.")
        T = s.tv.send_key_command
        if k == "acceso":
            if bool(s.tv.is_on) != bool(v):
                T("POWER")
        elif k == "x:tasto":
            T({"su": "DPAD_UP", "giu": "DPAD_DOWN", "sinistra": "DPAD_LEFT", "destra": "DPAD_RIGHT", "ok": "DPAD_CENTER", "indietro": "BACK", "home": "HOME", "menu": "MENU"}[v])
        elif k == "x:media":
            T({"play": "MEDIA_PLAY", "pause": "MEDIA_PAUSE", "avanti": "MEDIA_FAST_FORWARD", "indietro": "MEDIA_REWIND"}[v])
        elif k == "x:suono":
            T("VOLUME_UP" if v == "piu" else "VOLUME_DOWN")
        elif k == "x:muto":
            T("VOLUME_MUTE")
        elif k == "x:app":
            s.tv.send_launch_app_command(v)
        else:
            raise Guasto("La TV non ha questo comando.")

    def scheda(s):
        a = s.tv.current_app if s.collegata else None
        return {"rif": s.rif, "genere": "googletv", "nome": s.nome, "modello": "", "online": s.online, "abbinato": s.abbinato, "stato": {"acceso": bool(s.tv.is_on) if s.collegata else None, "adesso": a}, "app": s.app if s.abbinato else []}


# ---------------------------------------------------------------- Apple TV e HomePod
class AppleTV:
    def __init__(s, conf, cfg):
        s.conf, s.cfg, s.rif, s.nome = conf, cfg, "apple-" + re.sub(r"[^\w.-]", "-", cfg.identifier), cfg.name
        s.modello = str(cfg.device_info.model_str or "")
        s.genere = "homepod" if "HomePod" in s.modello else "appletv"
        s.atv, s.online, s.riprova, s.app, s.stato, s.abb = None, True, 0, [], {}, None

    @property
    def abbinato(s):
        return s.genere == "homepod" or s.rif in s.conf.get("apple", {})

    async def aggiorna(s):
        import pyatv
        from pyatv.const import Protocol
        if s.abbinato and not s.atv and time.time() > s.riprova:
            s.riprova = time.time() + 60
            cr = s.conf.get("apple", {}).get(s.rif)
            if cr:
                s.cfg.set_credentials(Protocol.Companion, cr)
            try:
                s.atv = await pyatv.connect(s.cfg, asyncio.get_running_loop())
                s.online = True
                if s.genere == "appletv":
                    try:
                        s.app = [{"v": a.identifier, "n": a.name} for a in await s.atv.apps.app_list() if a.name][:40]
                    except Exception:
                        s.app = []
            except Exception as e:
                s.online = False
                dico("Apple:", s.nome, type(e).__name__)
        if s.atv:
            from pyatv.const import PowerState
            st = {}
            try:
                st["acceso"] = s.atv.power.power_state == PowerState.On
            except Exception:
                pass
            try:
                st["volume"] = round(s.atv.audio.volume)
            except Exception:
                pass
            try:
                st["titolo"] = (await asyncio.wait_for(s.atv.metadata.playing(), 3)).title
            except Exception:
                pass
            s.stato = st

    async def abbina(s):
        import pyatv
        from pyatv.const import Protocol
        if s.abb:
            await s.abb.close()
        s.abb = await pyatv.pair(s.cfg, Protocol.Companion, asyncio.get_running_loop(), name="Dama Home")
        await s.abb.begin()

    async def pin(s, p):
        if not s.abb:
            raise Guasto("Tocca di nuovo «Abbina»: il numero è scaduto.")
        try:
            s.abb.pin(int(p))
            await s.abb.finish()
            if not s.abb.has_paired:
                raise Guasto("PIN non giusto: guarda di nuovo la TV.")
            s.conf.setdefault("apple", {})[s.rif] = s.abb.service.credentials
            scrivi_conf(s.conf)
        except Guasto:
            raise
        except Exception:
            raise Guasto("L'Apple TV non ha accettato il PIN: riprova.")
        finally:
            await s.abb.close()
            s.abb = None
        s.riprova = 0
        await s.aggiorna()

    async def comanda(s, k, v):
        if not s.atv:
            raise Guasto("L'apparecchio Apple non risponde: controlla che sia acceso.")
        r = s.atv.remote_control
        try:
            if k == "acceso":
                await (s.atv.power.turn_on() if v else s.atv.power.turn_off())
            elif k == "x:tasto":
                await {"su": r.up, "giu": r.down, "sinistra": r.left, "destra": r.right, "ok": r.select, "indietro": r.menu, "home": r.home, "menu": r.menu}[v]()
            elif k == "x:media":
                await {"play": r.play, "pause": r.pause, "avanti": r.skip_forward, "indietro": r.skip_backward}[v]()
            elif k == "x:volume":
                await s.atv.audio.set_volume(float(v))
            elif k == "x:suono":
                await (s.atv.audio.volume_up() if v == "piu" else s.atv.audio.volume_down())
            elif k == "x:app":
                await s.atv.apps.launch_app(v)
            else:
                raise Guasto("Questo apparecchio non ha il comando.")
        except Guasto:
            raise
        except Exception as e:
            if type(e).__name__ in ("ConnectionLostError", "BlockedStateError"):
                s.atv = None
                s.riprova = 0
            raise Guasto("L'apparecchio Apple non ha accettato il comando.")

    def scheda(s):
        return {"rif": s.rif, "genere": s.genere, "nome": s.nome, "modello": s.modello, "online": s.online, "abbinato": s.abbinato, "stato": s.stato, "app": s.app}


# ---------------------------------------------------------------- il ponte
class Ponte:
    def __init__(s, conf):
        s.conf, s.disp, s.esiti, s.cast = conf, {}, [], None

    async def cerca(s):
        await asyncio.gather(s.cerca_fire(), s.cerca_cast(), s.cerca_google(), s.cerca_apple(), return_exceptions=True)

    async def cerca_fire(s):
        l = await asyncio.to_thread(cerca_fire)
        for ip in s.conf.get("mano", []):
            if not any(x["ip"] == ip for x in l):
                l.append({"ip": ip, "nome": "Fire TV", "modello": "", "udn": "ip-" + ip})
        for t in l:
            rif = "fire-" + re.sub(r"[^\w.-]", "-", t["udn"] or t["ip"])
            if rif in s.disp:
                s.disp[rif].ip = t["ip"]
            else:
                s.disp[rif] = FireTV(s.conf, rif, t["nome"] or "Fire TV", t["ip"], t["modello"])

    async def cerca_cast(s):
        if os.environ.get("DAMA_SENZA_CAST"):
            return
        import pychromecast, zeroconf
        from pychromecast.discovery import CastBrowser, SimpleCastListener

        def nuovi():
            if not s.cast:
                s.zc = zeroconf.Zeroconf()
                s.cast = CastBrowser(SimpleCastListener(), s.zc)
                s.cast.start_discovery()
                time.sleep(4)
            for u, i in list(s.cast.devices.items()):
                if "cast-" + str(u) not in s.disp and i.cast_type != "group":
                    c = Cast(pychromecast.get_chromecast_from_cast_info(i, s.zc, tries=None, retry_wait=20, timeout=10))
                    s.disp[c.rif] = c
        await asyncio.to_thread(nuovi)

    async def cerca_google(s):
        if os.environ.get("DAMA_SENZA_CAST"):
            return
        from zeroconf import ServiceStateChange
        from zeroconf.asyncio import AsyncServiceBrowser, AsyncServiceInfo, AsyncZeroconf
        nomi = set()
        async with AsyncZeroconf() as z:
            b = AsyncServiceBrowser(z.zeroconf, ["_androidtvremote2._tcp.local."], handlers=[lambda zeroconf, service_type, name, state_change: nomi.add((service_type, name))])
            await asyncio.sleep(4)
            for t, n in nomi:
                i = AsyncServiceInfo(t, n)
                if await i.async_request(z.zeroconf, 3000) and i.parsed_addresses():
                    ip = next((a for a in i.parsed_addresses() if ":" not in a), None)
                    rif = "gtv-" + re.sub(r"[^\w.-]", "-", n.split("._")[0])
                    if ip and rif not in s.disp:
                        s.disp[rif] = GoogleTV(s.conf, rif, n.split("._")[0], ip)
            await b.async_cancel()

    async def cerca_apple(s):
        if os.environ.get("DAMA_SENZA_CAST"):
            return
        import pyatv
        for c in await pyatv.scan(asyncio.get_running_loop(), timeout=5):
            m = str(c.device_info.model_str or "")
            if ("Apple TV" in m or "HomePod" in m) and c.identifier:
                a = AppleTV(s.conf, c)
                if a.rif not in s.disp:
                    s.disp[a.rif] = a

    async def fai(s, c):
        try:
            k, v = c["k"], c.get("v")
            if k == "cerca":
                await s.cerca()
                dati = {"trovati": len(s.disp)}
            elif k == "mano":
                ip = str(v).strip()
                if not re.fullmatch(r"(192\.168|10\.\d{1,3}|172\.(1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}", ip) and ip != os.environ.get("DAMA_IP_PROVA"):
                    raise Guasto("Serve l'indirizzo della TV in casa, per esempio 192.168.1.20.")
                s.conf.setdefault("mano", [])
                if ip not in s.conf["mano"]:
                    s.conf["mano"].append(ip)
                    scrivi_conf(s.conf)
                await s.cerca_fire()
                dati = {}
            else:
                d = s.disp.get(c["rif"])
                if not d:
                    raise Guasto("Il ponte non vede più questo apparecchio.")
                dati = await (d.abbina() if k == "abbina" else d.pin(str(v)) if k == "pin" else d.comanda(k, v)) or {}
                if k in ("acceso", "x:volume", "x:muto", "x:app"):
                    await asyncio.sleep(0.4)
                await d.aggiorna()
            s.esiti.append({"id": c["id"], "ok": True, "dati": dati})
        except Guasto as e:
            s.esiti.append({"id": c["id"], "ok": False, "errore": str(e)})
        except Exception as e:
            dico("Errore", c.get("k"), type(e).__name__, str(e)[:120])
            s.esiti.append({"id": c["id"], "ok": False, "errore": "L'apparecchio ha dato un errore. Riprova."})
        s.subito.set()

    async def vivi(s):
        s.subito = asyncio.Event()

        async def ricerche():
            while True:
                await s.cerca()
                dico("Apparecchi trovati:", ", ".join(d.nome for d in s.disp.values()) or "ancora nessuno")
                await asyncio.sleep(300)

        async def letture():
            while True:
                await asyncio.gather(*(d.aggiorna() for d in list(s.disp.values())), return_exceptions=True)
                await asyncio.sleep(5)
        s.lavori = [asyncio.create_task(ricerche()), asyncio.create_task(letture())]
        errori = 0
        corsa = None
        while True:
            esiti, s.esiti = s.esiti, []
            s.subito.clear()
            corpo = {"versione": VERSIONE, "dispositivi": [d.scheda() for d in s.disp.values()], "esiti": esiti, "subito": bool(esiti)}
            try:
                st, r = await asyncio.to_thread(chiama, "/ponte/giro", corpo, s.conf["token_ponte"])
            except Exception:
                st, r = 0, {}
            if st == 200:
                errori = 0
                for c in r.get("comandi", []):
                    s.lavori.append(asyncio.create_task(s.fai(c)))
                s.lavori = [t for t in s.lavori if not t.done()]
                if r.get("comandi"):
                    try:
                        await asyncio.wait_for(s.subito.wait(), 13)
                    except asyncio.TimeoutError:
                        pass
                    await asyncio.sleep(0.05)
            elif st == 401:
                dico("Questo ponte è stato scollegato dall'app. Per ricollegarlo: python3 ponte.py CODICE")
                return
            else:
                s.esiti = esiti + s.esiti
                errori += 1
                if errori in (1, 10):
                    dico("Non raggiungo Dama Home, riprovo da solo...")
                await asyncio.sleep(min(60, 3 * errori))


def avvio():
    """Fa partire il ponte da solo quando si accende il computer."""
    qui, py = pathlib.Path(__file__).resolve(), sys.executable
    copia = CASA / "ponte.py"
    if qui != copia:
        copia.write_text(qui.read_text("utf-8"), "utf-8")
    s = platform.system()
    if WIN:
        f = pathlib.Path(os.environ["APPDATA"]) / "Microsoft/Windows/Start Menu/Programs/Startup/Dama Home ponte.cmd"
        f.write_text(f'@start "Dama Home" /min "{py}" "{copia}"\r\n', "utf-8")
    elif s == "Darwin":
        f = pathlib.Path.home() / "Library/LaunchAgents/it.damahome.ponte.plist"
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(f'<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict><key>Label</key><string>it.damahome.ponte</string><key>ProgramArguments</key><array><string>{py}</string><string>{copia}</string></array><key>RunAtLoad</key><true/><key>KeepAlive</key><true/></dict></plist>', "utf-8")
        subprocess.call(["launchctl", "load", "-w", str(f)])
    else:
        f = pathlib.Path.home() / ".config/systemd/user/dama-ponte.service"
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(f"[Unit]\nDescription=Dama Home, ponte di casa\nAfter=network-online.target\n[Service]\nExecStart={py} {copia}\nRestart=always\nRestartSec=10\n[Install]\nWantedBy=default.target\n", "utf-8")
        subprocess.call(["systemctl", "--user", "enable", "--now", "dama-ponte"])
        subprocess.call(["loginctl", "enable-linger"])
    print("Fatto: il ponte parte da solo a ogni accensione.\nFile creato:", f)


def principale():
    a = sys.argv[1:]
    if sys.version_info < (3, 10):
        sys.exit("Serve Python 3.10 o più nuovo: scaricalo da python.org")
    if "--via" in a:
        CONF.unlink(missing_ok=True)
        sys.exit("Ponte tolto da questo computer.")
    c = leggi_conf()
    if a and not a[0].startswith("-"):
        st, r = chiama("/ponte/abbina", {"codice": a[0], "nome": platform.node()})
        if st != 200:
            sys.exit(r.get("errore") or f"Non riesco a collegarmi a Dama Home ({st}).")
        c = {**c, "token_ponte": r["token"]}
        scrivi_conf(c)
        print("Collegato a Dama Home.")
    if not c.get("token_ponte"):
        sys.exit("Apri Dama Home, Account collegati, Ponte di casa, e usa il codice che vedi: python3 ponte.py CODICE")
    if "--avvio" in a:
        return avvio()
    prepara()
    dico("Ponte di casa acceso. Lascia aperta questa finestra, oppure usa --avvio.")
    try:
        asyncio.run(Ponte(c).vivi())
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    principale()
