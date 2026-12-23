# Dama Home: server Bun + SQLite (i dati stanno nel volume /data), ponte Python per le telecamere CloudEdge
# e comandi a voce trascritti qui con whisper.cpp: nessun costo e niente audio conservato.
FROM oven/bun:1-slim AS voce
RUN apt-get update && apt-get install -y --no-install-recommends build-essential cmake curl ca-certificates
WORKDIR /w
# whisper.cpp 1.8.5: sorgenti inclusi nel pacchetto pywhispercpp 1.5.1 di PyPI, controllati con sha256
RUN curl -fsSL -o src.tar.gz https://files.pythonhosted.org/packages/9f/35/610787a277e177e6b7983277a35a2969c0876b46c0d889bc6a0c4b4ac4a7/pywhispercpp-1.5.1.tar.gz \
 && echo "5df897e5dd9d9f16804fc937bd85b9f5880a0b29a55f8843585e0e03d76195e5  src.tar.gz" | sha256sum -c - \
 && tar -xzf src.tar.gz && mv pywhispercpp-1.5.1/whisper.cpp wcpp && rm -rf src.tar.gz pywhispercpp-1.5.1
RUN cmake -S wcpp -B build -DCMAKE_BUILD_TYPE=Release -DBUILD_SHARED_LIBS=OFF -DGGML_NATIVE=OFF \
      -DGGML_AVX=ON -DGGML_AVX2=ON -DGGML_FMA=ON -DGGML_F16C=ON -DGGML_OPENMP=OFF \
      -DWHISPER_BUILD_TESTS=OFF -DWHISPER_BUILD_SERVER=OFF -DWHISPER_SDL2=OFF \
      "-DCMAKE_EXE_LINKER_FLAGS=-static-libstdc++ -static-libgcc" \
 && cmake --build build -j"$(nproc)" --target whisper-cli && strip build/bin/whisper-cli
RUN mkdir -p /opt/whisper && curl --retry 3 -fsSL -o /opt/whisper/ggml-small-q5_1.bin https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small-q5_1.bin \
 && echo "ae85e4a935d7a567bd102fe55afc16bb595bdb618e11b2fc7591bc08120411bb  /opt/whisper/ggml-small-q5_1.bin" | sha256sum -c -

FROM oven/bun:1-slim
RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 python3-venv ffmpeg ca-certificates tini tzdata \
 && rm -rf /var/lib/apt/lists/* \
 && python3 -m venv /opt/py \
 && /opt/py/bin/pip install --no-cache-dir "pycloudedge==0.4.0" \
 && /opt/py/bin/python -c "import cloudedge, cloudedge.p2p.p2p_streamer"
COPY --from=voce /w/build/bin/whisper-cli /usr/local/bin/whisper-cli
COPY --from=voce /opt/whisper /opt/whisper
RUN whisper-cli --help > /dev/null 2>&1
ENV PYTHON=/opt/py/bin/python NODE_ENV=production TZ=Europe/Rome
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --production --frozen-lockfile
COPY . .
EXPOSE 3000
CMD ["tini", "--", "bun", "server.ts"]
