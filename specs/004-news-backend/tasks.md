# Tasks: Notícias no backend próprio

**Input**: `specs/004-news-backend/` (plan, research, data-model, contracts, quickstart) + skill `dotnet-news`
**Tests**: obrigatórios (a skill e o SC-006 exigem).

## Phase 1: Setup

- [X] T001 Adicionar o pacote `HtmlSanitizer` em `backend/Abipesca.Infra/Abipesca.Infra.csproj` e `FluentValidation` onde ainda não houver; seção `News` (`SchedulerIntervalSeconds=30`) em `backend/Abipesca.API/appsettings.json` com `NewsSettings` em `backend/Abipesca.DTO/News/NewsSettings.cs`

## Phase 2: Foundational (bloqueia todas as histórias)

- [X] T002 Enums `ArticleStatus`/`ContentType` e entidades `Article`, `Category`, `Tag`, `ArticleTag`, `ArticleRole` com transições de estado em `backend/Abipesca.Domain/News/`
- [X] T003 Mapeamento `news_*` no `backend/Abipesca.Infra/Context/AbipescaContext.cs` (índices únicos, FKs, `author_id` → `app_users`)
- [X] T004 Migração `AddNews` (tabelas + papel `editor` em `app_roles` com `ON CONFLICT DO NOTHING`) em `backend/Abipesca.Infra/Migrations/`
- [X] T005 [P] `SlugGenerator` (ASCII kebab-case, sufixo numérico) em `backend/Abipesca.Domain/News/SlugGenerator.cs`
- [X] T006 [P] `IHtmlSanitizerAppService` em `backend/Abipesca.Infra.Interfaces/AppServices/` e `HtmlSanitizerAppService` em `backend/Abipesca.Infra/AppServices/` (lista permitida da skill; `<img>` só com `src` em `S3:PublicBaseUrl`)
- [X] T007 Política `NewsEditor` (papel `editor` ou `isAdmin`) e registro do módulo em `backend/Abipesca.Application/Startup.cs`
- [X] T008 DTOs camelCase do contrato em `backend/Abipesca.DTO/News/` e validators FluentValidation em `backend/Abipesca.Application/Validators/News/`

## Phase 3: User Story 1 — Editor publica (P1) 🎯 MVP

- [X] T009 [US1] Repositórios de artigo e categoria (admin) em `backend/Abipesca.Infra/Repository/News*Repository.cs`
- [X] T010 [US1] `ArticleService` (criar/editar com sanitização, slug, tags na hora, autor da sessão; publish/unpublish/archive/restore/submit/reject; excluir só Draft/Review) em `backend/Abipesca.Domain/News/Services/`
- [X] T011 [US1] `NewsAdminArticlesController` (rotas admin de artigo) em `backend/Abipesca.API/Controllers/`
- [X] T012 [US1] Testes: transições, sanitização, slug único, autor da sessão, 403 sem papel, em `backend/Abipesca.Tests/News/`

## Phase 4: User Story 2 — Leitor (P1)

- [X] T013 [US2] Filtro `VisibleTo(roles, now)` único no repositório e consultas públicas (filtros combinados, categoria com descendentes, busca `ILIKE` escapada, paginação) em `backend/Abipesca.Infra/Repository/`
- [X] T014 [US2] `NewsController` público (`/news`, `/news/{slug}`, `/news/categories/tree`, `/news/tags/popular`) em `backend/Abipesca.API/Controllers/`
- [X] T015 [US2] Testes de visibilidade (anônimo × restrita × papel; rascunho/agendada/arquivada invisíveis; filtros combinados) em `backend/Abipesca.Tests/News/`

## Phase 5: User Story 3 — Organização (P2)

- [X] T016 [US3] `CategoryService` (árvore, ciclo profundo recusado, exclusão bloqueada) e `TagService` (merge sem duplicar) + rotas admin de categoria/tag
- [X] T017 [US3] Testes de ciclo, exclusão bloqueada, tags na hora sem duplicar, merge

## Phase 6: User Story 4 — Agendamento (P2)

- [X] T018 [US4] `ScheduledArticlesPublisher : BackgroundService` em `backend/Abipesca.Application/Jobs/`
- [X] T019 [US4] Testes: publica só vencidos; idempotente; agendar no passado recusado

## Phase 7: User Story 5 — Imagens (P3)

- [X] T020 [US5] `NewsImagesController` `POST /news/images?usage=cover|content` (assinatura dos bytes, 503 sem S3 ou sem `PublicBaseUrl` para content) em `backend/Abipesca.API/Controllers/`; URL da capa gerada na leitura
- [X] T021 [US5] Testes: tipo/assinatura/tamanho inválidos sem chamar o S3; 503s; imagem externa removida do conteúdo

## Phase 8: Polish

- [X] T022 Rodar `dotnet build`/`dotnet test` e o roteiro do `quickstart.md` (incl. smoke em Docker se viável)
- [X] T023 [P] Atualizar `CLAUDE.md` (módulo de notícias no backend, papel `editor`, variáveis `News__*`)

## Dependencies

- T001 → T002–T008 → histórias. US1 → US2 (precisa de artigos). US3, US4, US5 dependem só da fundação.
- T022–T023 por último.

## Implementation Strategy

MVP = US1 + US2. Uma implementação contínua pelo `dotnet-developer`, depois a validação.
