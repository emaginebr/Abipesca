# Research: Substituir o NNews

## R1 — Camada de dados no backoffice
- **Decision**: seguir `.claude/skills/dotnet-news/references/frontend.md` e a skill `react-arch`: types
  (`src/types/news.ts`), service com Fetch (`src/Services/newsService.ts`, base
  `VITE_API_URL || '/api/abipesca'`, Bearer do `useAuth`), contexts/hooks por entidade.
- **Rationale**: a constitution manda Fetch em services novos; padrão já usado por `authService`.
- **Alternatives**: Axios (já é dependência do backoffice, mas a constitution veta em código novo).

## R2 — Editor de texto rico
- **Decision**: `react-quill-new` (já é dependência). Upload de imagem do conteúdo pelo handler de
  imagem do Quill → `POST /news/images?usage=content`; capa → `usage=cover`. 503 → toast explicando.
- **Alternatives**: TipTap (dependência nova sem ganho).

## R3 — Acesso
- **Decision**: `ProtectedRoute` ganha `requireRoles={['editor']}` (admin sempre passa) e o Navbar
  esconde o menu Notícias. O backend já aplica a política `NewsEditor` (fonte da verdade).

## R4 — Papéis no formulário
- **Decision**: o backoffice já lista papéis para admins (`/roles`); para editor não-admin, verificar se
  há rota de leitura acessível. Se não houver, adicionar `GET /news/roles` (NewsEditor) que devolve
  `{id, name, slug}` dos papéis — única mudança no backend.

## R5 — IA
- **Decision**: remover `AIArticleGenerator` e a rota `/articles/ai` (FR-004).

## R6 — Remoção
- **Decision**: depois das telas: tirar `nnews-react` do `package.json` e do `NNewsProvider`;
  `nnews-api` do compose; `location /api/nnews/` do nginx; stage do Dockerfile;
  `git submodule deinit -f` + `git rm` de `NNews` e `nnews-react` (+ `.git/modules/*`).
  `docker/postgres/migrations.sql` mantém as tabelas do NNews (FR-007, banco intocado).
  `VITE_NNEWS_API_URL` sai de envs/docs.
- **Mobile**: intocado (FR-008).
