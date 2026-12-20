# Stelvio Concierge: server Bun + SQLite (i dati stanno nel volume /data)
# e trascrizione dei vocali con whisper.cpp, che gira qui: nessun costo a messaggio.

# 1) whisper.cpp per CPU x86-64 con AVX2, senza librerie esterne (sorgenti e modelli controllati con sha256)
FROM python:3.13-trixie AS whisper
RUN pip install --no-cache-dir "cmake==3.31.6"
WORKDIR /w
# whisper.cpp 1.8.5: sono i sorgenti inclusi nel pacchetto pywhispercpp 1.5.1 di PyPI
RUN curl -fsSL -o src.tar.gz https://files.pythonhosted.org/packages/9f/35/610787a277e177e6b7983277a35a2969c0876b46c0d889bc6a0c4b4ac4a7/pywhispercpp-1.5.1.tar.gz \
 && echo "5df897e5dd9d9f16804fc937bd85b9f5880a0b29a55f8843585e0e03d76195e5  src.tar.gz" | sha256sum -c - \
 && tar -xzf src.tar.gz && mv pywhispercpp-1.5.1/whisper.cpp wcpp && rm -rf src.tar.gz pywhispercpp-1.5.1
RUN cmake -S wcpp -B build -DCMAKE_BUILD_TYPE=Release -DBUILD_SHARED_LIBS=OFF -DGGML_NATIVE=OFF \
      -DGGML_AVX=ON -DGGML_AVX2=ON -DGGML_FMA=ON -DGGML_F16C=ON -DGGML_OPENMP=OFF \
      -DWHISPER_BUILD_TESTS=OFF -DWHISPER_BUILD_SERVER=OFF -DWHISPER_SDL2=OFF \
      "-DCMAKE_EXE_LINKER_FLAGS=-static-libstdc++ -static-libgcc" \
 && cmake --build build -j"$(nproc)" --target whisper-cli \
 && strip build/bin/whisper-cli
# modello "small" multilingue (capisce bene l'italiano) e rilevatore di voce Silero (niente testo se non si parla)
RUN mkdir -p /opt/whisper && cd /opt/whisper \
 && curl -fsSL -o ggml-small-q5_1.bin https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small-q5_1.bin \
 && curl -fsSL -o ggml-silero-v5.1.2.bin https://huggingface.co/ggml-org/whisper-vad/resolve/main/ggml-silero-v5.1.2.bin \
 && printf '%s\n' "ae85e4a935d7a567bd102fe55afc16bb595bdb618e11b2fc7591bc08120411bb  ggml-small-q5_1.bin" \
      "29940d98d42b91fbd05ce489f3ecf7c72f0a42f027e4875919a28fb4c04ea2cf  ggml-silero-v5.1.2.bin" | sha256sum -c -

# CPU locale: nessun provider esterno in esecuzione.
FROM python:3.13-trixie AS modello
RUN curl --retry 2 -fsSL -o /modello.gguf https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf \
 && echo "74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db  /modello.gguf" | sha256sum -c -
FROM ghcr.io/ggml-org/llama.cpp:server@sha256:1643806f19c11bb7fbc84716d09ca3a7ee66b39b944e53d05e84e7e8d04340c6 AS motore
FROM oven/bun:1-slim AS bunbin
# Kokoro-82M v1.0 (Apache 2.0) / im_nicola. Nessun servizio vocale esterno.
FROM python:3.11-slim-bookworm AS voceit
RUN pip install --no-cache-dir --only-binary=:all: numpy==2.2.6 onnxruntime==1.22.1
WORKDIR /opt/voce
RUN apt-get update && apt-get install -y --no-install-recommends curl ca-certificates && rm -rf /var/lib/apt/lists/*
RUN base=https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main \
 && curl --retry 3 -fsSL -o kokoro.onnx "$base/onnx/model_quantized.onnx" \
 && curl --retry 3 -fsSL -o nicola.bin "$base/voices/im_nicola.bin" \
 && curl --retry 3 -fsSL -o config.json https://huggingface.co/hexgrad/Kokoro-82M/resolve/main/config.json \
 && echo 'fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478  kokoro.onnx' | sha256sum -c - \
 && echo 'bc578e510d52a96d6940d46f12e96d7b3df00905dbea075113226d100e6e1ab0  nicola.bin' | sha256sum -c -
FROM motore AS runtime
USER root
ENTRYPOINT []
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates espeak-ng libatomic1 && rm -rf /var/lib/apt/lists/*
COPY --from=voceit /usr/local/ /usr/local/
COPY --from=voceit /opt/voce/ /opt/voce/
COPY <<'PYVOICE' /opt/voce/leggi.py
"""Voce italiana di Stelvio. Input testuale su stdin, WAV mono su stdout."""
import io, json, os, re, subprocess, sys, wave
import numpy as np
import onnxruntime as ort

root = "/opt/voce/"
with open(root+"config.json", encoding="utf-8") as f:
    vocab = json.load(f)["vocab"]

def orario(m):
    h, mm = int(m[1]), int(m[2])
    return f"{h}" + (f" e {mm}" if mm else "")

def fonemi(frase):
    frase = re.sub(r"\b([01]?\d|2[0-3]):([0-5]\d)\b", orario, frase)
    frase = re.sub(r"\bStelvio\b", "Stèlvio", frase, flags=re.I)
    frase = re.sub(r"\bBoss\b", "Bòss", frase, flags=re.I)
    frase = frase.replace("’", "'").replace("…", ".").replace("–", ", ").replace("—", ", ")
    frase = re.sub(r"\bIA\b", "i a", frase)
    frase = re.sub(r"\s+", " ", frase).strip()
    out = []
    for part in re.split(r"([!?;:]|(?<!\d)[.,]|[.,](?!\d))", frase):
        if not part.strip():
            continue
        if part in ".!?,:;":
            if out and out[-1] not in ".!?,:;":
                out.append(part)
            continue
        ipa = subprocess.check_output(["/usr/bin/espeak-ng","-v","it","-q","--ipa","--stdin"],
                                      input=part.strip().encode("utf-8"),timeout=3).decode().strip()
        ipa = re.sub(r"\([a-z-]+\)", "", ipa).replace("\u0361","").replace("\u200d","")
        for a,b in (("tʃ","ʧ"),("dʒ","ʤ"),("ts","ʦ"),("dz","ʣ"),("g","ɡ"),("r̩","r")):
            ipa = ipa.replace(a,b)
        if out:
            out.append(" ")
        out.append(ipa)
    return "".join(out).strip()

def spezza(ps):
    while ps:
        pos = len(ps)
        if pos > 185:
            pos = max(ps.rfind(c, 0, 185) for c in ".!?") + 1
            if pos < 40:
                pos = max(ps.rfind(c, 0, 185) for c in ",;: ") + 1 or 184
        seq = [vocab[c] for c in ps[:pos].strip() if c in vocab]
        ps = ps[pos:].lstrip()
        if seq:
            yield seq

testo = sys.stdin.buffer.read(6500).decode("utf-8")
opts = ort.SessionOptions()
opts.intra_op_num_threads = 2
opts.inter_op_num_threads = 1
opts.enable_cpu_mem_arena = False
opts.enable_mem_pattern = False
opts.log_severity_level = 3
sess = ort.InferenceSession(root+"kokoro.onnx", sess_options=opts, providers=["CPUExecutionProvider"])
voci = np.fromfile(root+"nicola.bin", dtype=np.float32).reshape(-1,1,256)
traccia = []
for seq in spezza(fonemi(testo)):
    data = {"input_ids":np.array([[0,*seq,0]],dtype=np.int64),
            "style":voci[len(seq)],"speed":np.array([1.01],dtype=np.float32)}
    x = sess.run(None,data)[0].reshape(-1)
    if not np.isfinite(x).all() or x.size < 1000 or np.max(np.abs(x)) < .0005:
        raise ValueError("Sintesi vuota")
    if traccia:
        traccia.append(np.zeros(3600,dtype=np.float32))
    traccia.append(x)
audio = np.concatenate(traccia)
picco = max(.15,float(np.max(np.abs(audio))))
pcm = (np.clip(audio * (.88 / picco),-1,1)*32767).astype("<i2")
buf = io.BytesIO()
with wave.open(buf,"wb") as w:
    w.setparams((1,2,24000,0,"NONE","not compressed"))
    w.writeframes(pcm.tobytes())
sys.stdout.buffer.write(buf.getvalue())
PYVOICE
ENV OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=2
RUN ldconfig && printf '%s' 'Eccomi, Boss. Sono Stelvio. Da dove cominciamo?' | /usr/local/bin/python3.11 /opt/voce/leggi.py > /opt/voce/prova.wav && test "$(wc -c < /opt/voce/prova.wav)" -gt 30000
COPY --from=bunbin /usr/local/bin/bun /usr/local/bin/bun
RUN ln -s /app /opt/llama
RUN espeak-ng -v it --stdout "Prova" > /dev/null && LD_LIBRARY_PATH=/opt/llama /opt/llama/llama-server --version
COPY --from=modello /modello.gguf /opt/modello.gguf
COPY --from=whisper /w/build/bin/whisper-cli /usr/local/bin/whisper-cli
COPY --from=whisper /opt/whisper /opt/whisper
WORKDIR /srv/stelvio
COPY package.json bun.lock ./
RUN bun install --production --frozen-lockfile
COPY . .
ENV NODE_ENV=production
EXPOSE 3000
CMD ["bun", "server.ts"]
