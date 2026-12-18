FROM node:22-alpine
WORKDIR /app
COPY server/package*.json server/
RUN cd server && npm ci --omit=dev
COPY server/index.js server/
COPY site site
ENV NODE_ENV=production PORT=3000 DATA_DIR=/app/server/data
VOLUME ["/app/server/data"]
EXPOSE 3000
CMD ["node", "server/index.js"]
