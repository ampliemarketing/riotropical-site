FROM node:22-alpine
WORKDIR /app
COPY server/package*.json server/
RUN cd server && npm ci --omit=dev
COPY server/index.js server/
COPY site site
# pasta de dados pertence ao usuário sem privilégios (o volume novo herda essa posse)
RUN mkdir -p server/data && chown node:node server/data
ENV NODE_ENV=production PORT=3000 DATA_DIR=/app/server/data
VOLUME ["/app/server/data"]
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
CMD ["node", "server/index.js"]
