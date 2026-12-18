# Tasks: App ABIPESCA Conecta (PWA em /app)

**Input**: `specs/005-conecta-pwa/` (plan, research, data-model, contracts, quickstart)
**Tests**: incluídos (constitution + skill `react-pwa`).

## Phase 1: Setup

- [X] T001 Adicionar `vite-plugin-pwa`, `dompurify` (+ tipos) e, se faltarem, `vitest`, `@testing-library/react`, `jsdom` em `frontend/package.json`; scripts `dev:app`, `build:app` (`tsc && vite build -c vite.app.config.ts`), `preview:app`, `test`
- [X] T002 Criar `frontend/vite.app.config.ts` (base `/app/`, entrada `app.html`, `outDir: dist-app`, alias `@`, PWA conforme skill `react-pwa` com `scope`/`start_url` `/app/`, manifesto com nome/cores/ícones ABIPESCA) e `frontend/app.html`
- [X] T003 [P] Copiar fontes (Poppins SemiBold/Bold/Medium, Inter static), ilustrações `.webp` e logos de `design/prototipo-conecta/` para `frontend/public/app/`; gerar ícones PWA (192, 512, maskable) a partir do logo
- [X] T004 [P] Tema do app: tokens de `design/prototipo-conecta/tokens/tokens.json` e `styles/colors_and_type.css` → extensão do Tailwind com prefixo `conecta-` e `@font-face` em `frontend/src/app/theme/`
- [X] T005 [P] Ignorar `frontend/dist-app/` em `.gitignore`; incluir `tsconfig` do app se necessário

## Phase 2: Foundational

- [X] T006 `frontend/src/app/main.tsx`, `App.tsx`, `routes.tsx`: BrowserRouter `basename="/app"`, `AuthProvider` reaproveitado de `src/Contexts`, `AppUpdateContext`, Toaster; rota protegida redireciona ao login
- [X] T007 [P] i18n do app (`frontend/src/app/i18n/pt.ts`, `en.ts`) a partir do `I18N` de `design/prototipo-conecta/src/data.jsx` + textos novos; idioma em `conecta_lang`
- [X] T008 [P] Componentes base do protótipo (`primitives.jsx`): cabeçalho, barra inferior (Notícias, Explorar, Perfil), botões, chips, cards, estados vazio/erro/offline em `frontend/src/app/components/`
- [X] T009 `frontend/src/app/Services/newsService.ts` (Fetch, token, tipos do contrato) e `offlineCache.ts` (feed por editoria + 20 matérias LRU; limpar no logout)

## Phase 3: User Story 1 — Entrar e ler notícias (P1) 🎯 MVP

- [X] T010 [US1] Telas Splash, Login (erro genérico), Welcome (nome + total de notícias) em `frontend/src/app/screens/`
- [X] T011 [US1] Tela Feed: editorias da árvore, lista paginada com rolagem infinita, estado vazio
- [X] T012 [US1] Tela Matéria por slug: capa, autor, data, HTML com DOMPurify, tags clicáveis, voltar
- [X] T013 [US1] Testes: newsService (query, 404), rota protegida, sanitização da matéria

## Phase 4: User Story 2 — Instalável e offline (P1)

- [X] T014 [US2] `useAppUpdate` + `AppUpdateContext` + `UpdatePrompt` conforme skill `react-pwa`
- [X] T015 [US2] Fallback offline no feed e na matéria via `offlineCache` + `OfflineBanner`
- [X] T016 [US2] Testes: offlineCache (LRU, limpeza no logout), aviso de atualização

## Phase 5: User Story 3 — Explorar e buscar (P2)

- [X] T017 [US3] Tela Explore: busca (mín. 2 caracteres), editorias, tags populares, resultados

## Phase 6: User Story 4 — Perfil, idioma, sair (P2)

- [X] T018 [US4] Telas Profile (nome, e-mail, idioma PT/EN, versão do app, trocar senha, sair) e ChangePassword
- [X] T019 [US4] Telas Register e ForgotPassword (FR-007, FR-003)
- [X] T020 [US4] Teste: todas as chaves de `pt` existem em `en` e vice-versa

## Phase 7: Deploy e polish

- [X] T021 [P] `docker/nginx/Dockerfile`: `npm run build:app` e copiar `dist-app/` para `/usr/share/nginx/html/app`; `docker/nginx/nginx.conf`: `location /app/` com fallback e `no-cache` para SW/manifest/HTML
- [X] T022 [P] `CLAUDE.md`: app em `/app` (comandos e arquitetura)
- [X] T023 Validação do `quickstart.md` (tsc, testes, build:app, preview)

## Dependencies

- Setup → Foundational → US1 → US2; US3 e US4 dependem só do Foundational.
- T021/T022 independentes; T023 por último.
