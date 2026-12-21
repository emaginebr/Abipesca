# Implementation Plan: Backoffice e App Conecta em containers independentes

**Branch**: `011-split-front-containers` | **Date**: 2026-12-19 | **Spec**: [spec.md](spec.md)
**Worktree**: `C:\repos\Abipesca-wt-011`

## Summary

Os containers `abipesca-backoffice` e `abipesca-app` já existem, mas o backoffice é a porta de entrada
local e encaminha `/app` e `/api/abipesca`. A mudança torna os dois independentes: cada nginx publica a
sua porta e encaminha `/api/abipesca` direto para `abipesca-api`; o backoffice deixa de encaminhar
`/app`. Sem código React, backend ou banco alterados. Emenda PATCH da constitution (2.1.1) e
atualização de CLAUDE.md, README e `.env.example`.

## Technical Context

**Language/Version**: configuração nginx (imagem `nginx:alpine`) + Docker Compose
**Primary Dependencies**: nenhuma nova
**Storage**: N/A
**Testing**: `docker compose config` (validação), `nginx -t` nas imagens, smoke HTTP com `curl` nos dois
fronts com o outro parado; build/testes dos projetos React inalterados
**Target Platform**: Docker no WSL2 (local); produção no cluster K8s (ingress já roteia por caminho)
**Project Type**: dois SPAs web + API
**Performance Goals**: N/A
**Constraints**: caminhos públicos inalterados; regras de cache do PWA inalteradas; portas
configuráveis por `.env`
**Scale/Scope**: 2 `nginx.conf`, `docker-compose.yml`, `.env.example`, docs

## Constitution Check

- [x] **Sem submodules / dependências legadas**: nada reintroduzido
- [x] **Estrutura**: só `app/`, `backoffice/`, raiz (compose/env) e docs; nenhum import entre fronts
- [x] **Sem multi-tenant** · **Mobile legado** intocado
- [x] **Skills**: `docker-compose-config` para o compose; sem entidades novas
- [x] **Agentes**: infra → `devops-engineer` (executada diretamente); docs da constitution via
      `/speckit.constitution`
- [x] **Stack** inalterada · **Segurança**: nenhum secret novo; só variáveis de porta
- [x] **Commits**: `fix:`
- ⚠️ A seção "Infraestrutura e Deploy" descreve o backoffice como porta de entrada local → emenda PATCH
  (2.1.0 → 2.1.1) nesta feature; sem violação a justificar.

**Pós-design**: mantido, sem violações.

## Project Structure

### Documentation (this feature)

```text
specs/011-split-front-containers/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/routes.md
└── tasks.md          # /speckit.tasks
```

### Source Code (repository root)

```text
app/nginx.conf            # + location /api/abipesca/ → abipesca-api:8080
backoffice/nginx.conf     # − location /app (deixa de encaminhar o app)
docker-compose.yml        # app publica ${APP_PORT:-8081}; backoffice ${BACKOFFICE_PORT:-80};
                          # depends_on só da API (sem dependência entre fronts)
.env.example              # BACKOFFICE_PORT, APP_PORT
app/.env.example          # comentário do VITE_API_URL
CLAUDE.md, README.md, .specify/memory/constitution.md
```

**Structure Decision**: mudança só de infraestrutura nas pastas de cada front e na raiz; nenhum
arquivo de `src/` muda.

## Complexity Tracking

Sem violações.
