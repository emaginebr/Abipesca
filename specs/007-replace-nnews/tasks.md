# Tasks: Substituir o NNews pelo módulo de notícias próprio

## Phase 1: Foundational

- [X] T001 `backoffice/src/types/news.ts` conforme `.claude/skills/dotnet-news/references/api.md` (Article, ArticleInput, Category, Tag, PagedResult, status)
- [X] T002 `backoffice/src/Services/newsService.ts` (Fetch, Bearer, erros `{mensagem, erros}`) para artigos (+ transições), categorias, tags (+ merge), imagens
- [X] T003 Contexts/hooks de artigos, categorias e tags (skill `react-arch`), providers registrados no `App.tsx` no lugar do `NNewsProvider`
- [X] T004 Acesso: `ProtectedRoute` com `requireRoles` (`editor` ou admin); Navbar esconde Notícias
- [X] T005 Papéis para o formulário: `GET /roles` já existe e é acessível a qualquer usuário logado (sem mudança no backend)

## Phase 2: US1 — Notícias (P1)

- [X] T006 [US1] `ArticleListPage`: filtros (status, editoria, texto), paginação, ações por status (publicar, agendar, despublicar, arquivar, restaurar, enviar p/ revisão, rejeitar, excluir com confirmação)
- [X] T007 [US1] `ArticleEditPage`: título, slug, resumo, conteúdo (react-quill-new com upload de imagem), capa, editoria, tags (criar na hora), papéis, data de publicação; erros do servidor por campo
- [X] T008 [US1] Remover `AIArticleGenerator` e `ROUTES.ARTICLES_AI`

## Phase 3: US2 — Editorias e tags (P1)

- [X] T009 [P] [US2] `CategoryPage`: árvore, criar/renomear/mover/excluir com mensagens de bloqueio
- [X] T010 [P] [US2] `TagsPage`: lista com contagem, criar/renomear/excluir, mesclar
- [X] T011 [US2] i18n pt/en das telas (chaves `news.*`)

## Phase 4: US3 — Remoção (P2)

- [X] T012 [US3] `backoffice/package.json` sem `nnews-react` (`npm install`), sem `VITE_NNEWS_API_URL`; grep sem `nnews`
- [X] T013 [US3] `docker-compose.yml` sem `nnews-api`; `nginx.conf` sem `/api/nnews/`; Dockerfile sem stage do nnews-react
- [X] T014 [US3] `git submodule deinit -f NNews nnews-react` + `git rm` + limpar `.git/modules/{NNews,nnews-react}`
- [X] T015 [US3] Constitution 1.6.0 (submodules, providers, deps), `CLAUDE.md`, agentes/templates sem NNews ativo

## Phase 5: Validação

- [X] T016 `tsc -b` do backoffice (só erros do bazzuca-react), `dotnet test`, testes do app; compose local: criar notícia via API como editor e ver no `/app`
