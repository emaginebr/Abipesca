# Tasks: Categoria nos alertas e filtro por categoria no app

**Input**: [plan.md](plan.md), [spec.md](spec.md), [data-model.md](data-model.md), [contracts/alerts-api.md](contracts/alerts-api.md)
**Tests**: testes unitários do backend (validação/serviço) e do app (chips) — padrão do projeto.

## Phase 1: Setup

- [X] T001 Nenhuma dependência nova; confirmar build atual verde (`dotnet build backend/Abipesca.sln`)

## Phase 2: Foundational (backend — bloqueia todas as histórias)

- [X] T002 Adicionar `CategoryId long?` e navegação `Category?` em backend/Abipesca.Domain/Alerts/Alert.cs
- [X] T003 Configurar FK `category_id` → `news_categories` (`OnDelete SetNull`) e índice `ix_alerts_category_id` em backend/Abipesca.Infra/Context/AbipescaContext.cs
- [X] T004 Gerar migração `AddAlertCategory` em backend/Abipesca.Infra/Migrations/
- [X] T005 Adicionar `AlertCategoryRef`, `categoryId` em `AlertInsertInfo`/`ArticleAlertInsertInfo`, `category` em `AlertInfo`/`MemberAlertInfo` e `categoryId` em `ArticleAlertInfo` em backend/Abipesca.DTO/Alerts/AlertDtos.cs
- [X] T006 Mapear categoria em backend/Abipesca.Domain/Alerts/AlertMapper.cs
- [X] T007 Incluir `Category` nas consultas e filtro opcional `categoryId` em `SearchAsync` em backend/Abipesca.Infra/Repositories/AlertRepository.cs e backend/Abipesca.Infra.Interfaces/Repositories/IAlertRepositories.cs

## Phase 3: User Story 1 — Editor define a categoria (P1) 🎯 MVP

**Teste independente**: criar alerta com categoria no backoffice; aparece na lista e no filtro; categoria inexistente → 400.

- [X] T008 [US1] Validar categoria existente ("Categoria não encontrada.") e gravar `CategoryId` em insert/update/upsert do artigo; `SearchAsync(page,pageSize,categoryId)` em backend/Abipesca.Domain/Alerts/Services/AlertService.cs e IAlertServices.cs
- [X] T009 [US1] Aceitar `categoryId` na query de `GET /news/alerts` em backend/Abipesca.API/Controllers/NewsAlertsController.cs
- [X] T010 [P] [US1] Testes de categoria (válida, inexistente, null, upsert do artigo, filtro) em backend/Abipesca.Tests/Alerts/AlertServiceTests.cs
- [X] T011 [P] [US1] Tipos e serviço com `categoryId`/`category` em backoffice/src/types/alerts.ts, backoffice/src/types/news.ts e backoffice/src/Services/alertService.ts
- [X] T012 [US1] Select "Categoria" (com "Sem categoria"), sugestão pela notícia escolhida e rótulo na pré-visualização em backoffice/src/pages/alerts/AlertEditPage.tsx e backoffice/src/components/alerts/AlertPreview.tsx
- [X] T013 [US1] Coluna e filtro por categoria em backoffice/src/pages/alerts/AlertListPage.tsx
- [X] T014 [US1] Select de categoria na seção "Criar alerta para esta notícia" (inicial = categoria da notícia) em backoffice/src/pages/news/ArticleEditPage.tsx
- [X] T015 [P] [US1] Textos pt/en em backoffice/src/i18n/locales/pt.ts e en.ts

## Phase 4: User Story 2 — Associado filtra por categoria no app (P1)

**Teste independente**: na aba Alertas, chips "Todos" + categorias presentes filtram a lista, inclusive offline.

- [X] T016 [P] [US2] `category` em `MemberAlert` em app/src/types/alerts.ts
- [X] T017 [P] [US2] Função `buildCategoryChips` + `filterByCategory` em app/src/utils/alertCategories.ts com testes em app/src/utils/alertCategories.test.ts
- [X] T018 [US2] Fileira de chips, filtro, vazio "Nenhum alerta nesta categoria." em app/src/pages/AlertsPage.tsx
- [X] T019 [US2] Rótulo da categoria em caixa alta na cor do alerta em app/src/components/alerts/AlertItem.tsx
- [X] T020 [P] [US2] Textos pt/en em app/src/i18n/pt.ts e en.ts

## Phase 5: User Story 3 — Sino no cabeçalho (P2)

- [X] T021 [US3] Botão sino → `/alerts` com ponto quando há não lidos em app/src/components/AppHeader.tsx

## Phase 6: Polish

- [X] T022 Atualizar seção de alertas em CLAUDE.md (categoria, filtro do app, sino)
- [X] T023 `dotnet test`, `npm run build` (backoffice e app), `npm run test` (app)
- [X] T024 Validar o quickstart no Docker (WSL) e no navegador

## Dependencies

- Phase 2 → US1/US2/US3. US2 depende só do backend (T005–T007); US3 independe de US1/US2.
- Paralelo: backend (T008–T010) ‖ backoffice (T011–T015) ‖ app (T016–T021) após a Phase 2.

## Implementation Strategy

MVP = Phase 2 + US1; depois US2 e US3; validar tudo no Docker no fim.
