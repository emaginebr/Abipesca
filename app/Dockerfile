# ABIPESCA Conecta (PWA) — imagem própria, servida em /app/
# Build: docker build -t abipesca-app ./app   (contexto = pasta app/)
#   Com a versão do GitVersion: --build-context gitmeta=./.git (o docker-compose já passa)

# Metadados do git (tags do GitVersion). Vazio por padrão; o compose o substitui pelo .git do repositório
FROM scratch AS gitmeta

# Stage 1: build
FROM node:22-alpine AS build
RUN apk add --no-cache git
WORKDIR /src
COPY package.json package-lock.json* ./
RUN npm install
COPY . ./
COPY --from=gitmeta / /src/.git/
# Versão exibida no app: VITE_APP_VERSION, senão a tag do GitVersion (vX.Y.Z), senão a do package.json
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
