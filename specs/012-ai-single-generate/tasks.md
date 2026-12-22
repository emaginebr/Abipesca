# Tasks: Geração completa de notícia por IA num único botão

## Phase 1: Backend (proposta)
- [X] T001 Criar `AiArticleProposal` e trocar `AiArticleResult` para conter a proposta; remover `AiImageRequest`, `AiReviewRequest`, `AiReviewResult` em backend/Abipesca.DTO/Ai/
- [X] T002 `GenerateArticleAsync` devolve proposta (slug sugerido, tags normalizadas, editoria válida, capa opcional enviada ao armazenamento com aviso em falha) sem inserir artigo; remover `GenerateImageAsync` e `ReviewArticleAsync` em backend/Abipesca.Domain/Ai/Services/AiService.cs
- [X] T003 Remover rotas `POST /ai/images` e `POST /ai/articles/{id}/review` em backend/Abipesca.API/Controllers/AiController.cs
- [X] T004 Atualizar testes em backend/Abipesca.Tests/Ai/AiServiceTests.cs (proposta sem InsertAsync, capa ok/falha, slug, remoção dos testes de imagem/revisão)

## Phase 2: US1 — botão único na lista (P1)
- [X] T005 [US1] Atualizar types/news.ts, Services/newsService.ts e Contexts/NewsArticlesContext.tsx (proposta; remover generateImage/reviewArticle)
- [X] T006 [US1] Criar backoffice/src/components/ai/AiGenerateModal.tsx (prompt + opção de capa) e remover AiReviewModal.tsx
- [X] T007 [US1] ArticleListPage: modal novo e navegação para ARTICLES_NEW com a proposta no state
- [X] T008 [US1] ArticleEditPage: aplicar proposta recebida no state em modo criação (uma vez)

## Phase 3: US2 — gerar dentro do formulário (P2)
- [X] T009 [US2] ArticleEditPage: botão "Gerar com IA" (criação e não publicados), confirmação ao substituir, remover botões de imagem e revisão

## Phase 4: Polish
- [X] T010 i18n pt/en: chaves novas e remoção das sem uso
- [ ] T011 `dotnet build`/`dotnet test`, `npm run build` e verificação no Docker
