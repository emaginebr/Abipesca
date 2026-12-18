# Contratos consumidos pelo app

Base: `/api/abipesca`. Nenhuma rota nova no backend.

| Uso | Rota | Contrato |
|---|---|---|
| Login / cadastro / esqueci / me / trocar senha | `/auth/*` | `specs/001-own-backend-auth/contracts/api.md` |
| Feed, editoria, tag, busca | `GET /news?category&tag&q&page&pageSize` | `.claude/skills/dotnet-news/references/api.md` |
| Matéria | `GET /news/{slug}` | idem |
| Editorias | `GET /news/categories/tree` | idem |
| Tags populares | `GET /news/tags/popular?take=20` | idem |

Rotas do app (sob `/app/`): `/` abertura · `/login` · `/register` · `/forgot-password` · `/welcome` ·
`/feed` · `/news/:slug` · `/explore` · `/profile` · `/change-password`.
