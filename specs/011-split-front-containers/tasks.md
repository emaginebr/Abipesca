# Tasks: Backoffice e App Conecta em containers independentes

**Input**: `specs/011-split-front-containers/` (plan.md, spec.md, research.md, data-model.md, contracts/routes.md, quickstart.md)
**Worktree**: `C:\repos\Abipesca-wt-011` — todos os caminhos são relativos a ela.
**Tests**: sem testes automatizados novos (mudança de infraestrutura); validação por `docker compose config`, `nginx -t` e smoke HTTP do quickstart.

## Phase 1: Setup

- [X] T001 Adicionar `BACKOFFICE_PORT=80` e `APP_PORT=8081` (com comentário) em `.env.example`

## Phase 2: Foundational

- [X] T002 Em `docker-compose.yml`, remover `abipesca-app` do `depends_on` de `abipesca-backoffice` e publicar a porta do backoffice como `"${BACKOFFICE_PORT:-80}:80"`; atualizar os comentários dos dois serviços (cada front é independente e encaminha `/api/abipesca`)

## Phase 3: User Story 1 — App sem depender do backoffice (P1) 🎯 MVP

**Independent Test**: subir postgres + API + app; `http://localhost:8081/app/` carrega e `/api/abipesca/health` responde pelo app.

- [X] T003 [P] [US1] Em `app/nginx.conf`, adicionar `client_max_body_size 50M` e `location /api/abipesca/` → `proxy_pass http://abipesca-api:8080/` com os headers `Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto` (igual ao backoffice); manter intactas as regras de cache do PWA
- [X] T004 [US1] Em `docker-compose.yml`, publicar `"${APP_PORT:-8081}:80"` em `abipesca-app` e adicionar `depends_on: [abipesca-api]`
- [X] T005 [P] [US1] Atualizar o comentário de `VITE_API_URL` em `app/.env.example` (encaminhado pelo nginx do próprio app)

## Phase 4: User Story 2 — Backoffice sem depender do app (P1)

**Independent Test**: subir postgres + API + backoffice; `/backoffice/` 200, `/admin/x?y=1` 301, `/app/` 404.

- [X] T006 [P] [US2] Em `backoffice/nginx.conf`, remover o bloco `location ^~ /app` e ajustar comentários; manter API, `/backoffice`, `/admin` e `/`
- [X] T007 [P] [US2] Atualizar os comentários do cabeçalho de `backoffice/Dockerfile` (não é mais porta de entrada do app)

## Phase 5: User Story 3 — Subir/atualizar cada front separadamente e documentação (P2)

**Independent Test**: reconstruir só o app com o backoffice no ar e conferir que o backoffice responde; docs listam as duas portas.

- [X] T008 [P] [US3] Atualizar `CLAUDE.md` (diagrama de Architecture, seção Docker Build Chain e App Conecta: duas portas, cada front encaminha `/api/abipesca`, sessão local não compartilhada entre portas)
- [X] T009 [P] [US3] Emendar `.specify/memory/constitution.md` para 2.1.1 (PATCH) via fluxo `/speckit.constitution`: Sync Impact Report, seção "Infraestrutura e Deploy" (compose com postgres, abipesca-api, abipesca-backoffice, abipesca-app; cada front com porta própria e proxy da API)
- [X] T010 [P] [US3] Adicionar seção "Rodando localmente" em `README.md` com os endereços `http://localhost/backoffice/` e `http://localhost:8081/app/` e como subir cada serviço

## Phase 6: Polish & Validação

- [X] T011 Validar `docker compose config -q` e `nginx -t` das duas imagens (WSL2)
- [X] T012 Executar o smoke do `specs/011-split-front-containers/quickstart.md` (cada front com o outro parado)

## Dependencies

- T001 → T002 → T004 (mesmo arquivo `docker-compose.yml`: sequenciais)
- US1 e US2 independentes entre si; US3 (docs) depois de US1/US2 para descrever o estado final
- T011/T012 por último

## Parallel Example

- US1: T003 e T005 em paralelo; US2: T006 e T007 em paralelo; US3: T008, T009, T010 em paralelo

## Implementation Strategy

MVP = Phase 1–3 (app acessível sozinho). Depois US2 (backoffice sem `/app`) e US3 (docs), validando no fim.
