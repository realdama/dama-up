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
# Voci che girano sul telefono: pesi ufficiali Kyutai Pocket TTS italiano (CC-BY-4.0), controllati con sha256 e compressi a 8 bit.
FROM python:3.13-slim AS vocitel
RUN pip install --no-cache-dir --only-binary=:all: numpy==2.5.5 gguf==0.19.0
WORKDIR /v
COPY voce/ ./
RUN python prepara.py /voce
FROM motore AS runtime
USER root
ENTRYPOINT []
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates libatomic1 && rm -rf /var/lib/apt/lists/*
COPY --from=vocitel /voce/ /opt/voce/telefono/
COPY --from=bunbin /usr/local/bin/bun /usr/local/bin/bun
RUN ln -s /app /opt/llama
RUN LD_LIBRARY_PATH=/opt/llama /opt/llama/llama-server --version
COPY --from=modello /modello.gguf /opt/modello.gguf
COPY --from=whisper /w/build/bin/whisper-cli /usr/local/bin/whisper-cli
COPY --from=whisper /opt/whisper /opt/whisper
WORKDIR /srv/stelvio
COPY package.json bun.lock ./
RUN bun install --production --frozen-lockfile
COPY . .
ENV NODE_ENV=production
# prova vera della voce durante la costruzione: se non parla, la versione non esce
RUN bun voce/prova.ts
EXPOSE 3000
CMD ["bun", "server.ts"]
