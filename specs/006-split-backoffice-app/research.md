# Research: Separar backoffice e app

## R1 — Como separar

- **Decision**: `git mv` de `frontend/` → `backoffice/` (preserva histórico do painel) e depois
  `git mv backoffice/src/app` → `app/src` mais os arquivos de configuração do Conecta
  (`app.html`→`app/index.html`, `vite.app.config.ts`→`app/vite.config.ts`,
  `tailwind.app.config.js`→`app/tailwind.config.js`, `vitest.config.ts`, `tsconfig.conecta.json`
  → `app/tsconfig.json` próprio, `public/app/` → `app/public/`). Cada pasta com seu `package.json`,
  `package-lock.json`, `postcss.config.js`, `tsconfig*.json`, `.env.example` próprios.
- `app/package.json`: só as dependências que o app usa (react, react-dom, react-router-dom,
  i18next, react-i18next, sonner, lucide-react, dompurify, tailwind/postcss/autoprefixer,
  vite-plugin-pwa, workbox-window, vitest, testing-library, jsdom, @types/*). Sem `nnews-react` /
  `bazzuca-react`.
- `backoffice/package.json`: remove o que só o app usa (vite-plugin-pwa, workbox-window, dompurify
  se não usado, vitest e testing-library se o painel não tiver testes) e os scripts `*:app`.

## R2 — Código compartilhado (sessão)

- **Decision**: o app recebe **cópia própria** de `AuthContext`, `authService`, `useAuth`, tipos de
  auth (≈4 arquivos pequenos). **Rationale**: FR-002 proíbe dependência entre pastas; um pacote
  comum seria abstração prematura para 4 arquivos. A sessão continua compartilhada porque ambas usam
  a mesma origem e a mesma chave `abipesca_token` (documentado nos dois `CLAUDE.md`/constitution
  como contrato: mudar a chave exige mudar nos dois).

## R3 — `/backoffice` e redirecionamento de `/admin`

- Backoffice: Vite `base: '/backoffice/'`, `BrowserRouter basename="/backoffice"`, logos
  `/backoffice/abipesca-logo.png`.
- nginx: `location ^~ /admin { rewrite ^/admin(/.*)?$ /backoffice$1 permanent; }` — preserva
  caminho e query (`$args` é mantido por padrão no rewrite); raiz `/` → `/backoffice`.
- Backend: `App__FrontendUrl` padrão passa a `.../backoffice` (appsettings Development/Docker,
  docker-compose, `.env.example`, teste do link). Nome da variável não muda (evita quebrar deploys).
- App: `navigateFallbackDenylist` do SW passa a negar `/backoffice` e `/admin`.

## R4 — Build e imagem

- `docker/nginx/Dockerfile`: stage `app-build` (só `app/`) e stage `backoffice-build`
  (nnews-react → bazzuca-react → backoffice); a imagem final copia de ambos. Builds separados →
  a falha do backoffice aparece num stage identificável. (A imagem completa ainda depende do
  backoffice gerar; corrigir `bazzuca-react` está fora do escopo.) O `file:../nnews-react` e
  `file:../BazzucaMedia/bazzuca-react` continuam válidos (mesma profundidade).

## R5 — Constitution 1.5.0 (MINOR)

- Estrutura: `backoffice/` (painel, `/backoffice`) e `app/` (PWA Conecta, `/app`), seção própria
  para cada; `react-developer` responsável pelos dois; checklist de frontend vale para ambos;
  regra "nenhuma pasta importa da outra; sessão via chave `abipesca_token`"; imagem `abipesca-web`
  serve os dois. Templates do Spec Kit, `CLAUDE.md` e agentes (`.claude/agents/*.md`) atualizados.
  Specs antigas não são reescritas.
