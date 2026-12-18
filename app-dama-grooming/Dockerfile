# Dama Zampa (ex Dama Grooming): server Bun + SQLite (i dati stanno nel volume /data)
FROM oven/bun:1-alpine
WORKDIR /app
COPY . .
ENV NODE_ENV=production
EXPOSE 3000
CMD ["bun", "server.ts"]
