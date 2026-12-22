# Implementation Plan: Geração completa de notícia por IA num único botão

**Branch**: `012-ai-single-generate` | **Date**: 2026-12-22 | **Spec**: [spec.md](spec.md)

## Summary

O "Gerar com IA" deixa de criar rascunho no banco: o backend passa a devolver uma **proposta** (título,
slug sugerido, resumo, conteúdo HTML sanitizado, editoria válida, tags e, opcionalmente, capa já enviada
ao armazenamento) e o backoffice preenche o formulário de criação, que só grava ao clicar em Salvar.
O botão fica na lista (abre o modal e leva ao formulário preenchido) e no formulário (preenche no lugar,
com confirmação se houver conteúdo). Saem os botões "Gerar imagem com IA" (capa e conteúdo) e
"Revisar com IA" e as rotas de backend que ficarem sem uso.

## Technical Context

- Backend .NET 8 Clean Architecture (`AiService`, `AiController`), xUnit + Moq
- Backoffice React 19 + Vite + TS (`ArticleEditPage`, `ArticleListPage`, `components/ai/*`, i18n pt/en)
- Sem migração de banco: `ai_generations` continua registrando cotas (kind Article/Image); o tipo Review
  fica só como histórico

## Constitution Check

- `dotnet-developer` → backend; `react-developer` → backoffice; `qa-developer` → testes ✅
- Sem submodules/legados; app Conecta e mobile intocados ✅ · Commits `fix:` ✅

## Design

### Backend (`research.md` D1–D4)

- `POST /ai/articles` → `AiArticleProposal { title, slug, summary, content, categoryId, tags[],
  coverImageKey?, coverImageUrl? }` + `warnings[]`. Não chama `IArticleService.InsertAsync`.
  - Slug: `SlugGenerator.Normalize(title)` (sugestão; unicidade continua garantida no Salvar)
  - Capa (`withCover`): gera e envia a imagem (`usage=cover`), devolve key+url; falha vira aviso
  - Registro em `ai_generations` sem `ArticleId`
- Removidos: `POST /ai/images`, `POST /ai/articles/{id}/review`, `GenerateImageAsync`,
  `ReviewArticleAsync`, `AiImageRequest`, `AiReviewRequest`, `AiReviewResult` e testes associados
- `GET /ai/status` inalterado

### Backoffice

- `AiGenerateModal` (novo, substitui uso de `AiPromptModal`/`AiReviewModal`): prompt + checkbox
  "Gerar imagem de capa" (desabilitado sem imagem/cota), estado de carregamento, erro amigável
- Lista: botão abre o modal; ao concluir, `navigate(ARTICLES_NEW, { state: { aiProposal } })`
- Formulário: botão "Gerar com IA" no cabeçalho, só em criação ou artigo não publicado; se o formulário
  tiver conteúdo, `ConfirmModal` antes de substituir; aplica proposta com `setForm` (status não muda)
- Formulário de criação lê `location.state.aiProposal` uma vez e limpa o state (`replace`)
- Remover `generateImage`/`reviewArticle` de service/context/types, `AiReviewModal.tsx`, botões e chaves
  i18n sem uso

## Project Structure

```
backend/Abipesca.DTO/Ai/AiDtos.cs                    # proposta; remove DTOs de imagem/revisão
backend/Abipesca.Domain/Ai/Services/AiService.cs     # GenerateArticleAsync → proposta
backend/Abipesca.API/Controllers/AiController.cs     # remove rotas images/review
backend/Abipesca.Tests/Ai/AiServiceTests.cs          # testes da proposta
backoffice/src/components/ai/AiGenerateModal.tsx     # novo
backoffice/src/components/ai/AiReviewModal.tsx       # removido
backoffice/src/pages/news/ArticleListPage.tsx
backoffice/src/pages/news/ArticleEditPage.tsx
backoffice/src/Services/newsService.ts, Contexts/NewsArticlesContext.tsx, types/news.ts
backoffice/src/i18n/locales/pt.ts, en.ts
```
