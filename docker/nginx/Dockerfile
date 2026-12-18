# Stage 1: Build local npm packages and the frontend (admin panel)
FROM node:22-alpine AS build

WORKDIR /app

# ── Build nnews-react ──
WORKDIR /app
COPY nnews-react/package.json nnews-react/package-lock.json* ./nnews-react/
WORKDIR /app/nnews-react
RUN npm install
WORKDIR /app
COPY nnews-react/ ./nnews-react/
WORKDIR /app/nnews-react
RUN npm run build

# ── Build bazzuca-react ──
WORKDIR /app
COPY BazzucaMedia/bazzuca-react/package.json BazzucaMedia/bazzuca-react/package-lock.json* ./BazzucaMedia/bazzuca-react/
WORKDIR /app/BazzucaMedia/bazzuca-react
RUN npm install
WORKDIR /app
COPY BazzucaMedia/bazzuca-react/ ./BazzucaMedia/bazzuca-react/
WORKDIR /app/BazzucaMedia/bazzuca-react
RUN npm run build

# ── Build frontend ──
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json* ./frontend/
WORKDIR /app/frontend
RUN npm install
WORKDIR /app
COPY frontend/ ./frontend/
WORKDIR /app/frontend
RUN npm run build

# Stage 2: Serve with nginx
FROM nginx:alpine

# Remove default nginx config
RUN rm /etc/nginx/conf.d/default.conf

# Copy custom nginx config
COPY docker/nginx/nginx.conf /etc/nginx/conf.d/default.conf

# Copy built frontend files (served under /admin)
COPY --from=build /app/frontend/dist /usr/share/nginx/html/admin

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
