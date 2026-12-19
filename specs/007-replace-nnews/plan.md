# Implementation Plan: Substituir o NNews pelo módulo de notícias próprio

**Branch**: `007-replace-nnews` | **Date**: 2026-12-18 | **Spec**: [spec.md](spec.md)

## Summary

Reescrever as telas de notícias, editorias e tags do backoffice sobre o módulo `/news` do backend
próprio (Fetch + react-quill-new), sem `nnews-react`; depois remover o serviço `nnews-api`, a rota
`/api/nnews`, o stage do Dockerfile e os submodules `NNews/` e `nnews-react/`.

## Technical Context

**Language/Version**: TypeScript 5.9 / React 19 (backoffice); .NET 8 (só se R4 exigir)
**Primary Dependencies**: react-quill-new, react-router-dom, i18next, sonner, lucide-react (existentes)
**Testing**: `tsc -b` do backoffice (só erros pré-existentes do bazzuca-react); `dotnet test`
**Constraints**: submodules read-only até a remoção (remover não é editar); mobile intocado; tabelas
antigas intocadas

## Constitution Check

- [x] Submodules read-only: não editados; removidos por pedido explícito do usuário
- [x] Sem NAuth/zTools; sem multi-tenant; mobile legado intocado
- [x] Estrutura: `backoffice/`, `backend/` (se R4), `docker/`; sem imports `backoffice/` ↔ `app/`
- [x] Fetch em services novos; i18n; sonner; Radix para modais
- [x] Commits `fix:`

## Project Structure

```text
backoffice/src/
├── types/news.ts
├── Services/newsService.ts
├── Contexts/News*Context.tsx, hooks/useNews*.ts
├── pages/news/ ArticleListPage, ArticleEditPage, CategoryPage, TagsPage (reescritas)
└── i18n/locales/*  (chaves news.*)
```

Pós-design: sem violações.
