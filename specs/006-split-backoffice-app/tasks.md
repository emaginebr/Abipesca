# Tasks: Separar backoffice e app

## Phase 1: Mover (bloqueante)

- [X] T001 `git mv frontend backoffice` (inclui trabalho da 005 ainda não commitado: adicionar antes ao índice)
- [X] T002 Mover o Conecta para `app/`: `backoffice/src/app` → `app/src`, `app.html` → `app/index.html`, `vite.app.config.ts` → `app/vite.config.ts`, `tailwind.app.config.js` → `app/tailwind.config.js`, `vitest.config.ts` → `app/vitest.config.ts`, `public/app/*` → `app/public/`

## Phase 2: User Story 1 — projetos independentes (P1)

- [X] T003 [US1] `app/`: `package.json` próprio (só deps do app; scripts dev/build/preview/test/typecheck), `tsconfig*.json`, `postcss.config.js`, `index.css`/entrada, `.env.example`; ajustar caminhos nos configs (raiz = `app/`, alias `@` → `app/src`)
- [X] T004 [US1] `app/`: cópia própria de AuthContext, authService, useAuth e tipos de auth em `app/src/`; atualizar imports; nenhum import fora de `app/`
- [X] T005 [US1] `backoffice/`: remover scripts/configs/deps do app (`*:app`, `tsconfig.conecta.json`, PWA, vitest se sem testes); `tsconfig.node.json` sem os configs do app
- [X] T006 [US1] `npm install` em cada pasta (lockfiles próprios); `app`: test + build; `backoffice`: `tsc -b` (sem erros novos)

## Phase 3: User Story 2 — endereços (P1)

- [X] T007 [US2] Backoffice em `/backoffice`: `vite.config.ts` base, `BrowserRouter basename`, `index.html` e logos `/backoffice/abipesca-logo.png`, comentários
- [X] T008 [US2] App: `navigateFallbackDenylist` com `/backoffice` e `/admin`; texto do ForgotPassword
- [X] T009 [US2] `docker/nginx/nginx.conf`: `location /backoffice` (SPA), `location ^~ /admin` → 301 `/backoffice$1` com query, `/` → `/backoffice`; blocos `/app` mantidos
- [X] T010 [US2] `docker/nginx/Dockerfile`: stages separados `app-build` e `backoffice-build`; cópia para `/usr/share/nginx/html/backoffice` e `/app`
- [X] T011 [US2] Backend/compose: `App__FrontendUrl` padrão `.../backoffice` em `appsettings.Development.json`, `appsettings.Docker.json`, `docker-compose.yml`, `.env.example`; `AuthServiceTests` com `/backoffice`; `.gitignore` (`app/dist`, `backoffice/dist`)

## Phase 4: User Story 3 — regras (P2)

- [X] T012 [US3] Emendar constitution para 1.5.0 via `/speckit.constitution` (estrutura, seções Backoffice e App, agentes, checklists, deploy)
- [X] T013 [P] [US3] `CLAUDE.md` (comandos, arquitetura, convenções) e `.claude/agents/*.md` com `backoffice/` e `app/`
- [X] T014 [P] [US3] `.specify/templates/plan-template.md` e `tasks-template.md`

## Phase 5: Validação

- [X] T015 quickstart: testes do app, build do app, `tsc -b` do backoffice, `dotnet test`, grep de `frontend/`, nginx `-t` e redirects (container nginx com os dists)
