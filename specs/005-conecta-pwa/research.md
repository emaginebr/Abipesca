# Research: App ABIPESCA Conecta (PWA em /app)

## R1 — Onde o app mora

- **Decision**: no mesmo projeto `frontend/`, como **segunda entrada Vite** com configuração própria
  (`vite.app.config.ts`, `base: '/app/'`, entrada `app.html`, saída `dist-app/`). Código do app em
  `frontend/src/app/`; o painel (`/admin`) continua com o `vite.config.ts` atual, intocado.
- **Rationale**: a constitution define um componente web (`frontend/`); reaproveita Tailwind, tipos,
  `Services/authService` e `AuthProvider`. Config separada isola o service worker e o manifesto no
  escopo `/app/` e não mexe no build do painel (que hoje falha por `bazzuca-react`).
- **Alternatives**: pasta nova `app/` na raiz (exigiria emendar a constitution e duplicar base);
  multi-página no mesmo config (obrigaria mover a entrada do painel e mudar o `base`).

## R2 — PWA

- **Decision**: skill `react-pwa` sem desvios: `vite-plugin-pwa` `generateSW`, `registerType: prompt`,
  `scope`/`start_url` `/app/`, aviso "Nova versão disponível", versão do GitVersion no Perfil,
  precache só da casca (JS, CSS, HTML, fontes, ilustrações, ícones).
- **Offline das notícias (FR-002)**: a skill proíbe a API no service worker. O próprio app guarda as
  **últimas notícias vistas** em `localStorage` (primeira página do feed por editoria + até 20
  matérias abertas, com data) e as mostra com aviso "offline" quando a rede falha. Capas não vistas
  podem não aparecer offline (placeholder).

## R3 — Sessão

- **Decision**: reutilizar `AuthProvider`/`useAuth` e `authService` do frontend (mesma origem e mesma
  chave de token do painel). Entrar no app também conta como sessão no painel e vice-versa.
- **Rationale**: mesmo backend e mesmas contas; evita segundo fluxo de login.
- "Esqueci minha senha": tela própria no app chamando `forgot-password`; o link do e-mail continua
  levando à redefinição existente em `/admin/reset-password/{token}`.
- "Criar conta": tela de cadastro própria no app chamando `register` (FR-007); SSO omitido.

## R4 — Notícias

- **Decision**: serviço `newsService` do app (Fetch API, padrão da constitution) para as rotas
  públicas `/news`, `/news/{slug}`, `/news/categories/tree`, `/news/tags/popular`, enviando o token
  (visibilidade por papel). Tipos conforme `.claude/skills/dotnet-news/references/api.md`.
  HTML da matéria renderizado com **DOMPurify** (defesa extra; o servidor já sanitiza).
- Boas-vindas: nome do associado + `totalCount` de `/news` (a API pública não filtra por data).

## R5 — Visual

- **Decision**: portar fielmente `design/prototipo-conecta` (telas de onboarding, notícias, explorar,
  perfil) para componentes React/TS com Tailwind, usando `tokens/tokens.json` e
  `styles/colors_and_type.css` como fonte das cores e da tipografia (tema estendido do Tailwind,
  prefixo `conecta-` para não colidir com `brand-*` do painel). Fontes Poppins/Inter e ilustrações
  `.webp` copiadas para `frontend/public/app/` (precache). Barra de status desenhada do protótipo é
  removida (é moldura). Textos PT/EN a partir do `I18N` de `src/data.jsx`, em i18next próprio do app.

## R6 — Deploy

- **Decision**: `docker/nginx/Dockerfile` roda também `npm run build:app` e copia `dist-app/` para
  `/usr/share/nginx/html/app`; `nginx.conf` ganha `location /app/` com fallback para
  `/app/index.html` e `no-cache` para `sw.js`, `registerSW.js`, `workbox-*.js`, manifesto e HTML.
- **Risco conhecido**: a imagem do nginx não fecha enquanto `npm run build` do painel falhar por
  `bazzuca-react` (problema anterior). O build do app é independente e é validado isoladamente.

## R7 — Fora do escopo

- BI, Alertas, push, dados fictícios, app MAUI.
