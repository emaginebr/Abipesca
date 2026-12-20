# Research: Backoffice e App Conecta em containers independentes

## 1. Como o app chega à API sem o backoffice
- **Decision**: o `nginx.conf` do app ganha `location /api/abipesca/` → `http://abipesca-api:8080/`,
  idêntico ao do backoffice (mesmos headers `X-Forwarded-*`, `client_max_body_size 50M`).
- **Rationale**: o app já chama `/api/abipesca` por caminho relativo (`VITE_API_URL`); nenhum código muda
  e a regra "API nunca cacheada pelo service worker" continua valendo.
- **Alternatives**: CORS com URL absoluta da API (exige rebuild por ambiente e mudança no backend);
  gateway dedicado (rejeitado pelo usuário).

## 2. O que o backoffice faz com `/app`
- **Decision**: remover o `location ^~ /app`; o caminho cai no 404 padrão do nginx.
- **Rationale**: FR-003 — o app tem endereço próprio; manter um redirect cruzado recriaria o acoplamento.
- **Alternatives**: redirect 302 para a porta do app (exigiria saber o host/porta do app no backoffice).

## 3. Portas locais
- **Decision**: `BACKOFFICE_PORT` (padrão 80) e `APP_PORT` (padrão 8081) no `.env`.
- **Rationale**: FR-007; o backoffice mantém a porta de hoje, o link de redefinição de senha
  (`APP_FRONTEND_URL=http://localhost/backoffice`) continua válido.

## 4. Dependências entre serviços
- **Decision**: os dois fronts com `depends_on: [abipesca-api]` e nada entre si.
- **Rationale**: FR-004. O nginx resolve `abipesca-api` na subida; com `depends_on` o container da API
  existe na rede antes, como já acontece hoje no backoffice.

## 5. Produção
- **Decision**: nenhuma mudança. Não há manifestos em `deploy/k8s/` no repositório; a constitution já
  define que o ingress roteia cada caminho direto para o seu serviço, e o `/api/abipesca` do app em
  produção é roteado pelo ingress antes de chegar ao nginx do app.
- **Rationale**: FR-008 atendido sem alteração.

## 6. Sessão compartilhada no local
- **Decision**: aceitar a perda local (origens `localhost` e `localhost:8081` têm `localStorage`
  separados). Em produção o domínio é único e a chave `abipesca_token` segue compartilhada.
