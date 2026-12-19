# Stage 1a: ABIPESCA Conecta (PWA em /app) — projeto independente em app/
FROM node:22-alpine AS app-build
WORKDIR /src/app
COPY app/package.json app/package-lock.json* ./
RUN npm install
COPY app/ ./
# Versão exibida no app (tag do GitVersion). Vazia, vale a do package.json
ARG VITE_APP_VERSION=
ENV VITE_APP_VERSION=$VITE_APP_VERSION
RUN npm run build

# Stage 1b: Backoffice (painel em /backoffice) — projeto independente em backoffice/
FROM node:22-alpine AS backoffice-build

WORKDIR /src
COPY backoffice/package.json backoffice/package-lock.json* ./backoffice/
WORKDIR /src/backoffice
RUN npm install
WORKDIR /src
COPY backoffice/ ./backoffice/
WORKDIR /src/backoffice
RUN npm run build

# Stage 2: Serve with nginx
FROM nginx:alpine

# Remove default nginx config
RUN rm /etc/nginx/conf.d/default.conf

# Copy custom nginx config
COPY docker/nginx/nginx.conf /etc/nginx/conf.d/default.conf

# Backoffice (served under /backoffice; /admin redirects there)
COPY --from=backoffice-build /src/backoffice/dist /usr/share/nginx/html/backoffice

# Conecta PWA (served under /app)
COPY --from=app-build /src/app/dist /usr/share/nginx/html/app

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
