# Negozi di Dama Group: Damessence, I love Bags, Dama Shop (variabile MARCA): server Bun + SQLite. I dati stanno nel volume /data.
FROM oven/bun:1-alpine
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production
COPY . .
ENV NODE_ENV=production
EXPOSE 3000
CMD ["bun", "server.ts"]
