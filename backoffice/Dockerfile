# Backoffice (painel administrativo) — imagem própria, servida em /backoffice/.
# Porta própria (padrão 80); encaminha /api/abipesca para a API. Não serve nem encaminha o app
# (abipesca-app tem container e porta próprios). Build: docker build -t abipesca-backoffice ./backoffice

# Stage 1: build
FROM node:22-alpine AS build
WORKDIR /src
COPY package.json package-lock.json* ./
RUN npm install
COPY . ./
RUN npm run build

# Stage 2: nginx
FROM nginx:alpine
RUN rm /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/dist /usr/share/nginx/html/backoffice
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
