// Lettore delle tessere con la fotocamera: usa quello del telefono se c'è, altrimenti jsQR.
export async function apriLettore(video, trovato) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("Questo telefono non lascia usare la fotocamera nell’app. Inquadra il QR con la fotocamera normale.");
  let flusso; try { flusso = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } }, audio: false }); } catch { throw new Error("La fotocamera è bloccata. Dalle il permesso nelle impostazioni del telefono, poi riprova."); }
  video.srcObject = flusso; await video.play().catch(() => {});
  let vivo = true, det = null, jsqr = null;
  if ("BarcodeDetector" in window) { try { if ((await BarcodeDetector.getSupportedFormats()).includes("qr_code")) det = new BarcodeDetector({ formats: ["qr_code"] }); } catch {} }
  if (!det) jsqr = (await import("./jsqr.js?v=__VERSIONE__")).default;
  const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true });
  (async () => {
    while (vivo) {
      if (video.readyState >= 2 && video.videoWidth) {
        let t = ""; try { if (det) t = (await det.detect(video))[0]?.rawValue || ""; else { const l = Math.min(video.videoWidth, video.videoHeight), s = Math.min(620, l); c.width = c.height = s; x.drawImage(video, (video.videoWidth - l) / 2, (video.videoHeight - l) / 2, l, l, 0, 0, s, s); t = jsqr(x.getImageData(0, 0, s, s).data, s, s, { inversionAttempts: "dontInvert" })?.data || ""; } } catch {}
        if (t && vivo) await trovato(t);
      }
      await new Promise((r) => setTimeout(r, 130));
    }
  })();
  return () => { vivo = false; flusso.getTracks().forEach((t) => t.stop()); video.srcObject = null; };
}
