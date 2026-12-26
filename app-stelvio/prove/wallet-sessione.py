"""Esegui con python prove/wallet-sessione.py. Richiede Bun e Playwright con Chromium.
Crea un server locale isolato, un profilo temporaneo e dati fittizi."""
import os
import secrets
import socket
import subprocess
import tempfile
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

def verifica(browser, url):
    ctx = browser.new_context(viewport={"width":320,"height":740}, service_workers="block")
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(url+"/") else r.abort())
    assert ctx.request.get(url+"/api/carte").status == 401
    res = ctx.request.post(url+"/api/attiva", headers={"X-Stelvio":"1"},
                           data={"utente":"collaudo","pin":"74"+str(secrets.randbelow(9000)+1000)})
    assert res.ok, res.status
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url+"/health")
    page.evaluate("t=>localStorage.st_token=JSON.stringify(t)", res.json()["token"])
    page.goto(url+"/#wallet",wait_until="domcontentloaded")
    page.locator("dama-wallet").wait_for(timeout=8000)
    for width in (320,390,800):
        page.set_viewport_size({"width":width,"height":740})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert page.locator("dama-wallet").is_visible()
    page.locator("[data-wallet]").first.click()
    assert page.locator("dama-wallet dialog[open]").is_visible()
    assert page.evaluate("""async()=>{
      const c=DamaCarte.conti;
      const m=c.matrice(await c.prepara("PROVA", "QRCode"));
      return m.w>0 && m.w===m.h && !!DamaCarte.chiedi("apri il wallet");
    }""")
    assert page.evaluate("""async()=>{
      const v=DamaCarte.conti.CASSA;
      const pin=()=>String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);
      const a=pin(), b=pin();
      await v.crea(a); v.chiudi(); await v.apri(a,await v.com());
      await v.cambia(a,b,await v.com()); v.chiudi(); await v.apri(b,await v.com());
      return v.aperta();
    }""")
    assert page.evaluate("""async()=>{
      const el=document.querySelector('dama-wallet');
      await esci(true);
      return !DamaCarte.conti.CASSA.aperta() &&
        !el.shadowRoot.querySelector('dialog[open],input') &&
        !el.shadowRoot.querySelector('main').textContent;
    }""")
    assert not errors, errors
    print("Wallet OK: accesso, schermi, QR, chat, PIN, cambio PIN e uscita")

with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1",0))
        port = sock.getsockname()[1]
    url = f"http://127.0.0.1:{port}"
    preload=Path(tmp)/"isolato.ts"
    preload.write_text('globalThis.fetch=async()=>{throw Error("Offline")};')
    server=subprocess.Popen(["bun","--no-env-file","--preload",str(preload),"server.ts"],
        cwd=Path(__file__).resolve().parents[1],
        env={"PATH":os.environ["PATH"],"HOME":tmp,"PORT":str(port),"DATA_DIR":tmp})
    try:
        for i in range(80):
            if server.poll() is not None: raise RuntimeError("Avvio fallito")
            with socket.socket() as sock:
                if sock.connect_ex(("127.0.0.1",port)) == 0: break
            time.sleep(.1)
        else: raise TimeoutError("Avvio")
        b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        try: verifica(b,url)
        finally: b.close()
    finally:
        server.terminate()
        server.wait(timeout=10)
