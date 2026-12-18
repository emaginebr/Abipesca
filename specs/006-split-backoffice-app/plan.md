# Implementation Plan: Separar backoffice e app

**Branch**: `006-split-backoffice-app` | **Date**: 2026-12-18 | **Spec**: [spec.md](spec.md)

## Summary

Dividir `frontend/` em dois projetos independentes: `backoffice/` (painel, agora em `/backoffice`,
com `/admin` redirecionando) e `app/` (PWA Conecta em `/app`). Sem funcionalidade nova. Emendar a
constitution (1.5.0) e atualizar `CLAUDE.md`, templates do Spec Kit, agentes, nginx, Dockerfile,
compose e o link de redefinição de senha do backend.

## Technical Context

**Language/Version**: TypeScript 5.9 / React 19 (ambos); .NET 8 só para config/teste do link
**Primary Dependencies**: Vite 7, Tailwind 3.4; app: vite-plugin-pwa, dompurify, i18next, vitest
**Testing**: Vitest (app, 38 testes); xUnit (backend)
**Project Type**: dois SPAs web + backend
**Constraints**: nenhuma pasta importa da outra; sessão compartilhada pela chave `abipesca_token`;
links `/admin` antigos continuam válidos (301)

## Constitution Check

- [x] Submodules read-only (só caminhos relativos `file:../` reaproveitados)
- [x] Sem dependências legadas novas (o backoffice mantém as que já tinha)
- [x] Sem multi-tenant · Mobile legado intocado
- [x] **Estrutura**: muda `frontend/` → `backoffice/` + `app/` — exige emenda da constitution
      (1.5.0), feita nesta feature via `/speckit.constitution`
- [x] Agentes: `react-developer` → `backoffice/` e `app/`; infra por mim/`devops-engineer`
- [x] Commits `fix:`

## Project Structure

```text
backoffice/   # painel (ex-frontend/), base /backoffice/
app/          # PWA Conecta (ex-frontend/src/app + configs), base /app/
docker/nginx/{Dockerfile,nginx.conf}
backend/Abipesca.API/appsettings.*.json, backend/Abipesca.Tests/Domain/AuthServiceTests.cs
docker-compose.yml, .env.example, .gitignore
.specify/memory/constitution.md, .specify/templates/*, CLAUDE.md, .claude/agents/*.md
```

Decisões: ver [research.md](research.md).
