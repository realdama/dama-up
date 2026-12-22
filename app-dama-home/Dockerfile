# Dama Home: server Bun + SQLite (i dati stanno nel volume /data) e ponte Python per le telecamere CloudEdge
FROM oven/bun:1-slim
RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 python3-venv ffmpeg ca-certificates tini tzdata \
 && rm -rf /var/lib/apt/lists/* \
 && python3 -m venv /opt/py \
 && /opt/py/bin/pip install --no-cache-dir "pycloudedge==0.4.0" \
 && /opt/py/bin/python -c "import cloudedge, cloudedge.p2p.p2p_streamer"
ENV PYTHON=/opt/py/bin/python NODE_ENV=production TZ=Europe/Rome
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --production --frozen-lockfile
COPY . .
EXPOSE 3000
CMD ["tini", "--", "bun", "server.ts"]
