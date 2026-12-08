# Fleet Management System - backend (Node 20, Express)
# Build context: fleet/backend
# node:20-slim (Debian) because the backend uses bcrypt, a native module
# that has no prebuilt binary for Alpine/musl.
FROM node:20-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
EXPOSE 5000
CMD ["node", "server.js"]
