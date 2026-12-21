# Tasks: Geração de artigos e imagens por IA (Qwen)

**Input**: `specs/010-qwen-ai-generation/` (plan.md, spec.md, research.md, data-model.md, contracts/ai-api.md)
**Tests**: testes unitários do backend para regras de domínio (cota, habilitação, validação da saída
da IA) — exigidos pela constitution para services novos.

## Phase 1: Setup

- [X] T001 [P] Criar `AiSettings` (BaseUrl, ImageBaseUrl, ApiKey, TextModel, ImageModel, limites, timeouts, `IsEnabled`) em backend/Abipesca.DTO/Settings/AiSettings.cs
- [X] T002 [P] Adicionar seção `Ai` (sem chave) em backend/Abipesca.API/appsettings.json e variáveis `Ai__*` em docker-compose.yml e .env.example
- [X] T003 [P] Aumentar `proxy_read_timeout` para 300s em `/api/abipesca/` no backoffice/nginx.conf

## Phase 2: Foundational

- [X] T004 Criar DTOs (AiStatusInfo, AiArticleRequest, AiArticleResult, AiImageRequest, AiReviewRequest, AiReviewResult, AiArticleDraft) em backend/Abipesca.DTO/Ai/AiDtos.cs
- [X] T005 [P] Criar entidade `AiGeneration` + enum `AiGenerationKind` em backend/Abipesca.Domain/Ai/AiGeneration.cs
- [X] T006 [P] Adicionar `TooManyRequestsException` em backend/Abipesca.Domain/Exceptions/DomainExceptions.cs e mapear para 429 em backend/Abipesca.API/Controllers/AbipescaControllerBase.cs
- [X] T007 Criar `IAiGenerationRepository<T>` (InsertAsync, CountSinceAsync) em backend/Abipesca.Infra.Interfaces/Repositories/IAiGenerationRepository.cs e implementação em backend/Abipesca.Infra/Repositories/AiGenerationRepository.cs
- [X] T008 Mapear `ai_generations` (snake_case, índice user_id+created_at, FK app_users) em backend/Abipesca.Infra/Context/AbipescaContext.cs e gerar migration `AddAiGenerations` em backend/Abipesca.Infra/Migrations/
- [X] T009 Criar `IAiAppService` (CompleteJsonAsync, GenerateImageAsync) em backend/Abipesca.Infra.Interfaces/AppServices/IAiAppService.cs e `AiAppService` (HttpClient nomeado, Bearer, timeouts, url/b64_json, download https ≤10MB) em backend/Abipesca.Infra/AppServices/AiAppService.cs
- [X] T010 Criar `IAiService`/`AiService` com status, cota e registro de gerações em backend/Abipesca.Domain/Ai/Services/AiService.cs; registrar settings, HttpClient e DI em backend/Abipesca.Application/Startup.cs
- [X] T011 Criar `AiController` com `GET /ai/status` (policy NewsEditor) em backend/Abipesca.API/Controllers/AiController.cs
- [X] T012 [P] Types e métodos de IA no módulo de notícias existente (sem provider novo): backoffice/src/types/news.ts, backoffice/src/Services/newsService.ts, backoffice/src/Contexts/NewsArticlesContext.tsx e backoffice/src/components/ai/useAiStatus.ts

## Phase 3: US1 — Gerar rascunho de notícia (P1) 🎯 MVP

**Independent test**: com chave configurada, "Gerar com IA" na lista cria um rascunho e abre a edição.

- [X] T013 [US1] Implementar `GenerateArticleAsync` (prompt com editorias, JSON → ArticleInsertInfo, corte de limites, editoria fallback + aviso, `IArticleService.InsertAsync`, registro) em backend/Abipesca.Domain/Ai/Services/AiService.cs
- [X] T014 [US1] Adicionar `POST /ai/articles` em backend/Abipesca.API/Controllers/AiController.cs
- [X] T015 [US1] Criar AiPromptModal (genérico) em backoffice/src/components/ai/AiPromptModal.tsx e botão "Gerar com IA" em backoffice/src/pages/news/ArticleListPage.tsx
- [X] T016 [P] [US1] Testes de AiService (desligado → 503, cota → 429, editoria inválida → fallback, JSON inválido → 502 e falha registrada) em backend/Abipesca.Tests/Ai/AiServiceTests.cs

## Phase 4: US2 — Gerar imagem (P2)

**Independent test**: na edição, "Gerar imagem" define a capa ou insere no conteúdo.

- [X] T017 [US2] Implementar `GenerateImageAsync` (S3 obrigatório, upload via `INewsImageService`) e capa opcional no `GenerateArticleAsync` (falha só da imagem vira aviso) em backend/Abipesca.Domain/Ai/Services/AiService.cs
- [X] T018 [US2] Adicionar `POST /ai/images` em backend/Abipesca.API/Controllers/AiController.cs
- [X] T019 [US2] Usar AiPromptModal para imagem (capa e conteúdo), ligar em backoffice/src/pages/news/ArticleEditPage.tsx e checkbox "gerar capa" no modal de geração de notícia
- [X] T020 [P] [US2] Testes (imagem sem S3 → 503, capa falha → rascunho com aviso) em backend/Abipesca.Tests/Ai/AiServiceTests.cs

## Phase 5: US3 — Revisar notícia (P3)

**Independent test**: "Revisar com IA" mostra a proposta; aceitar altera só o formulário.

- [X] T021 [US3] Implementar `ReviewArticleAsync` (carrega notícia, JSON {title,summary,content}, sanitiza, não grava) em backend/Abipesca.Domain/Ai/Services/AiService.cs
- [X] T022 [US3] Adicionar `POST /ai/articles/{id}/review` em backend/Abipesca.API/Controllers/AiController.cs
- [X] T023 [US3] Criar AiReviewModal em backoffice/src/components/ai/AiReviewModal.tsx e ligar em backoffice/src/pages/news/ArticleEditPage.tsx
- [X] T024 [P] [US3] Teste de revisão (conteúdo sanitizado, nada gravado) em backend/Abipesca.Tests/Ai/AiServiceTests.cs

## Phase 6: Polish

- [X] T025 [P] Textos pt/en em backoffice/src/i18n/locales/pt.ts e backoffice/src/i18n/locales/en.ts
- [X] T026 Atualizar CLAUDE.md (seção do backend: módulo de IA e `Ai__*`)
- [X] T027 Rodar `dotnet build`/`dotnet test` em backend/ e `npm run build` em backoffice/

## Dependencies

Setup → Foundational → US1 → US2 (reusa o modal de US1) → US3 → Polish. US3 independe de US2.

## Parallel Example

T001–T003 juntos; T005/T006/T012 juntos; testes [P] em paralelo com o frontend de cada story.

## Implementation Strategy

MVP = US1. Depois US2 e US3 incrementalmente, cada uma validada pelo teste independente.
