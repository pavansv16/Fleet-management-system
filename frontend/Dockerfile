# Fleet Management System - frontend (Vite + React)
# Build context: fleet/ (repo root) - vite.config.js imports
# ../backend/config/csp.config.js, so the build needs backend/config too.
# ---- build stage ----
FROM node:20-alpine AS build
WORKDIR /app
COPY frontend/package*.json ./frontend/
RUN cd frontend && npm ci
COPY frontend ./frontend
COPY backend/config ./backend/config
# Must be a full URL: vite.config.js parses it with new URL().
# Pass the VM IP at build time, e.g. http://192.168.1.10:3001/api
ARG VITE_API_BASE_URL=http://localhost:3001/api
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN cd frontend && npm run build
# ---- runtime stage ----
FROM node:20-alpine
RUN npm i -g serve
COPY --from=build /app/frontend/dist /app/dist
EXPOSE 5173
CMD ["serve", "-s", "/app/dist", "-l", "5173"]
