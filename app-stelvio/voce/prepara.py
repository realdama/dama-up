"""Prepara il pacchetto vocale di Stelvio, quello che gira sul telefono anche senza rete.

Pesi ufficiali: Kyutai Pocket TTS, italiano (licenza CC-BY-4.0), repository pubblico
kyutai/pocket-tts-without-voice-cloning. Qui si verificano con sha256, si comprimono a 8 bit
(GGUF q8_0) e si dividono in pezzi, così lo scaricamento riprende da dove si era fermato.

uso: python prepara.py <cartella di uscita> [cartella con i file già scaricati]
"""
import hashlib, json, os, struct, sys, urllib.request
import numpy as np
import gguf
from gguf import GGMLQuantizationType as Q

REV = "0fc18535ef60b43603130f82832a2b6dbbe6b04b"
BASE = f"https://huggingface.co/kyutai/pocket-tts-without-voice-cloning/resolve/{REV}/languages/italian/"
SHA = {
    "model.safetensors": "16365c43eaabee9b222cd414d6a48f0976b4800a21fe5d55253f645eff7eeb1f",
    "tokenizer.json": "4bc1c0d4d54f9480183e94c94cfabf74fd89b0912537d4ef607d1982c4a381ec",
}
VOCI = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "voci.json"), encoding="utf-8"))
PEZZO = 4 * 1024 * 1024
out = sys.argv[1]
locale = sys.argv[2] if len(sys.argv) > 2 else ""
os.makedirs(out, exist_ok=True)


def prendi(nome, atteso):
    if locale and os.path.exists(os.path.join(locale, nome)):
        b = open(os.path.join(locale, nome), "rb").read()
    else:
        for giro in range(4):
            try:
                with urllib.request.urlopen(BASE + nome, timeout=180) as r:
                    b = r.read()
                break
            except Exception as e:  # rete ballerina durante la costruzione: si riprova
                if giro == 3:
                    raise
                print("riprovo", nome, e)
    h = hashlib.sha256(b).hexdigest()
    if atteso and h != atteso:
        raise SystemExit(f"{nome}: impronta diversa da quella attesa ({h})")
    if not atteso: print("Impronta voce",nome,h)
    return b


def intestazione(b):
    n = struct.unpack("<Q", b[:8])[0]
    return json.loads(b[8 : 8 + n]), 8 + n


def modello(b, dst):
    h, base = intestazione(b)
    lineari = ("linear1.weight", "linear2.weight", "self_attn.in_proj.weight", "self_attn.out_proj.weight")
    w = gguf.GGUFWriter(dst, "pocket-tts")
    for k in sorted(h):
        if k == "__metadata__" or k == "flow_lm.bos_before_voice" or k.startswith(("mimi.encoder", "mimi.downsample")):
            continue
        if k.startswith("mimi.quantizer.") and not k.startswith("mimi.quantizer.output_proj"):
            continue
        v = h[k]
        a, z = v["data_offsets"]
        raw = b[base + a : base + z]
        if v["dtype"] != "BF16":
            raise SystemExit(f"{k}: tipo inatteso {v['dtype']}")
        if k.startswith("flow_lm.transformer.layers.") and k.endswith(lineari):
            x = (np.frombuffer(raw, np.uint16).astype(np.uint32) << 16).view(np.float32).reshape(v["shape"])
            w.add_tensor(k, gguf.quants.quantize(x, Q.Q8_0), raw_dtype=Q.Q8_0)
        else:
            u = np.frombuffer(raw, np.uint8).reshape(v["shape"][:-1] + [v["shape"][-1] * 2])
            w.add_tensor(k, u, raw_dtype=Q.BF16)
    w.write_header_to_file(); w.write_kv_data_to_file(); w.write_tensors_to_file(); w.close()


def voce(b, dst):
    """Stato della voce (cache di attenzione) in mezza precisione: pesa la metà; l'app lo riporta a 32 bit."""
    h, base = intestazione(b)
    nuovo, dati, pos = {}, [], 0
    for k in sorted(k for k in h if k.endswith("/cache")):
        v = h[k]; a, z = v["data_offsets"]
        usati = int(np.frombuffer(b[base + h[k[:-5] + "offset"]["data_offsets"][0] :][:8], np.int64)[0])
        x = np.frombuffer(b[base + a : base + z], np.float32).reshape(v["shape"])[:, :, :usati].astype(np.float16)
        if not np.isfinite(x).all():
            raise SystemExit(f"{k}: valori fuori scala")
        nuovo[k] = {"dtype": "F16", "shape": list(x.shape), "data_offsets": [pos, pos + x.nbytes]}
        dati.append(x.tobytes()); pos += x.nbytes
    if not nuovo or not pos: raise ValueError("Voce senza campioni")
    t = json.dumps(nuovo, separators=(",", ":")).encode(); t += b" " * (-len(t) % 8)
    open(dst, "wb").write(struct.pack("<Q", len(t)) + t + b"".join(dati))


CONFIG = {
    "flow_lm": {"d_model": 1024, "num_heads": 16, "num_layers": 6, "dim_feedforward": 4096, "max_period": 10000,
                "n_bins": 4000, "lut_dim": 1024, "flow_dim": 512, "flow_depth": 6, "ldim": 32},
    "mimi": {"channels": 1, "sample_rate": 24000, "frame_rate": 12.5, "dimension": 512, "quantizer_dimension": 32,
             "quantizer_output_dimension": 512, "n_filters": 64, "n_residual_layers": 1, "ratios": [6, 5, 4],
             "kernel_size": 7, "last_kernel_size": 3, "residual_kernel_size": 3, "dilation_base": 2, "compress": 2,
             "transformer_d_model": 512, "transformer_num_heads": 8, "transformer_num_layers": 2,
             "transformer_layer_scale": 0.01, "transformer_context": 249, "transformer_max_period": 10000,
             "transformer_dim_feedforward": 2048, "downsample_channel_wise": False, "inner_dim": 32},
    "lsd_decode_steps": 1, "eos_threshold": -4.0, "model_id": None, "cfg_null_audio_empty": True,
}

modello(prendi("model.safetensors", SHA["model.safetensors"]), os.path.join(out, "modello.gguf"))
open(os.path.join(out, "tokenizer.json"), "wb").write(prendi("tokenizer.json", SHA["tokenizer.json"]))
json.dump(CONFIG, open(os.path.join(out, "config.json"), "w"))
for v in VOCI:
    voce(prendi(f"embeddings/{v['origine']}.safetensors", v.get("sha256")), os.path.join(out, f"voce-{v['id']}.bin"))

file = {}
for nome in ["modello.gguf", "tokenizer.json", "config.json"] + [f"voce-{v['id']}.bin" for v in VOCI]:
    b = open(os.path.join(out, nome), "rb").read()
    file[nome] = {"byte": len(b), "id": hashlib.sha256(b).hexdigest()[:16],
                  "pezzi": [hashlib.sha256(b[i : i + PEZZO]).hexdigest() for i in range(0, len(b), PEZZO)]}
pac = {"pezzo": PEZZO, "base": ["modello.gguf", "tokenizer.json", "config.json"], "file": file,
       "voci": [{k: v[k] for k in ("id", "nome", "genere", "stile", "volume", "ritmo") if k in v} for v in VOCI]}
json.dump(pac, open(os.path.join(out, "pacchetto.json"), "w"), ensure_ascii=False)
print("pacchetto vocale pronto:", round(sum(f["byte"] for f in file.values()) / 1e6, 1), "MB,", len(VOCI), "voci")
