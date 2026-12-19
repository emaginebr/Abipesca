# ABIPESCA Conecta (PWA) — imagem própria, servida em /app/
# Build: docker build -t abipesca-app ./app   (contexto = pasta app/)

# Stage 1: build
FROM node:22-alpine AS build
WORKDIR /src
COPY package.json package-lock.json* ./
RUN npm install
COPY . ./
# Versão exibida no app (tag do GitVersion). Vazia, vale a do package.json
ARG VITE_APP_VERSION=
ENV VITE_APP_VERSION=$VITE_APP_VERSION
RUN npm run build

# Stage 2: nginx
FROM nginx:alpine
RUN rm /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/dist /usr/share/nginx/html/app
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
