# Implementation Plan: Geração de artigos e imagens por IA (Qwen)

**Branch**: `010-qwen-ai-generation` | **Date**: 2026-12-19 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/010-qwen-ai-generation/spec.md`

## Summary

Editores (papel `editor` ou admin) passam a gerar, no backoffice, um **rascunho de notícia** a partir
de um pedido, **imagens** (capa ou conteúdo) e uma **proposta de revisão** de notícia existente. O
backend chama o Qwen pela API compatível com OpenAI (`/chat/completions` com saída JSON e
`/images/generations`) via `HttpClient` próprio — sem SDK novo. Tudo que a IA devolve passa pelos
serviços já existentes do módulo de notícias (`IArticleService.InsertAsync` valida, limpa o HTML, cria
slug e tags; `INewsImageService.UploadAsync` confere a assinatura da imagem e grava no S3). Cada
geração é registrada numa tabela nova `ai_generations`, que sustenta o limite diário por usuário e a
auditoria. O recurso fica desligado sem `Ai__ApiKey` (e a imagem também sem S3).

## Technical Context

**Language/Version**: C# / .NET 8 (backend); TypeScript 5.9 + React 19 (backoffice)
**Primary Dependencies**: ASP.NET Core, EF Core 9 + Npgsql, FluentValidation, `IHttpClientFactory`
(nenhuma dependência nova); backoffice: Vite 7, Tailwind 3.4, Radix Dialog, sonner, lucide-react
**Storage**: PostgreSQL (nova tabela `ai_generations`, migration EF); imagens no S3 existente
**Testing**: xUnit + Moq + FluentAssertions (`Abipesca.Tests`); `npm run build` (type check) no backoffice
**Target Platform**: Linux container (API) + navegador (backoffice)
**Project Type**: web-service + SPA admin
**Performance Goals**: texto ≤ 60 s, imagem ≤ 120 s por chamada (timeouts configuráveis)
**Constraints**: chave só em secret; saída da IA tratada como entrada não confiável; limite diário
por usuário (20 texto / 20 imagem); o service worker/app Conecta não muda
**Scale/Scope**: poucos editores; 3 endpoints de geração + 1 de status; 2 telas do backoffice ajustadas

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Sem submodules / dependências legadas**: nada de NAuth/zTools/NNews/Bazzuca; o cliente de IA
      é próprio (o `ChatGPT`/DALL-E do zTools não volta)
- [x] **Estrutura**: só `backend/` e `backoffice/`; `app/` e `mobile/` intocados (FR-011)
- [x] **Sem multi-tenant**
- [x] **Mobile legado**: sem mudanças
- [x] **Skills obrigatórias**: `dotnet-architecture` (entidade `AiGeneration`, repositório, service,
      AppService, DI, migration), `dotnet-s3` (reuso via `INewsImageService`), `react-architecture`
      (types/service/context/hook/provider de IA no backoffice)
- [x] **Agentes**: backend → `dotnet-developer`; backoffice → `react-developer`; testes → `qa-developer`
- [x] **Stack**: .NET 8 + EF Core + PostgreSQL snake_case / React + Vite + Tailwind
- [x] **Segurança**: `Ai__ApiKey` só em `.env`/secrets; nunca logada nem devolvida; frontend só vê
      `textEnabled`/`imageEnabled`
- [x] **Commits**: `fix:`

Re-check pós-design: sem violações; Complexity Tracking vazio.

## Project Structure

### Documentation (this feature)

```text
specs/010-qwen-ai-generation/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/ai-api.md
└── tasks.md
```

### Source Code (repository root)

```text
backend/
├── Abipesca.DTO/
│   ├── Ai/AiDtos.cs                       # requests/responses (status, article, image, review)
│   └── Settings/AiSettings.cs             # Ai:* (BaseUrl, ImageBaseUrl, ApiKey, modelos, limites, timeouts)
├── Abipesca.Infra.Interfaces/
│   ├── AppServices/IAiAppService.cs       # chat JSON + geração de imagem (OpenAI-compatible)
│   └── Repositories/IAiGenerationRepository.cs
├── Abipesca.Domain/
│   ├── Ai/AiGeneration.cs                 # entidade + enum AiGenerationKind
│   ├── Ai/Services/AiService.cs (+ IAiService)  # regras: habilitado, cota, prompt, validação, registro
│   └── Exceptions/DomainExceptions.cs     # + TooManyRequestsException
├── Abipesca.Infra/
│   ├── AppServices/AiAppService.cs        # HttpClient nomeado, Bearer, timeouts, download da imagem
│   ├── Repositories/AiGenerationRepository.cs
│   ├── Context/AbipescaContext.cs         # DbSet + mapeamento ai_generations
│   └── Migrations/*_AddAiGenerations.cs
├── Abipesca.Application/Startup.cs        # AiSettings, HttpClient, DI
├── Abipesca.API/
│   ├── Controllers/AiController.cs        # /ai/status, /ai/articles, /ai/images, /ai/articles/{id}/review
│   ├── Controllers/AbipescaControllerBase.cs  # 429 para TooManyRequestsException
│   └── appsettings.json                   # seção Ai (sem chave)
└── Abipesca.Tests/Ai/                     # AiServiceTests, AiAppServiceTests

backoffice/src/
├── types/ai.ts
├── Services/aiService.ts
├── Contexts/AiContext.tsx + hooks/useAi.ts (provider em main.tsx)
├── components/ai/                         # GenerateArticleModal, GenerateImageModal, ReviewArticleModal
├── pages/news/ArticleListPage.tsx         # botão "Gerar com IA"
├── pages/news/ArticleEditPage.tsx         # "Gerar imagem" (capa/conteúdo) e "Revisar com IA"
└── i18n/locales/{pt,en}.ts

docker-compose.yml, .env.example           # Ai__* (chave como secret)
```

**Structure Decision**: web application existente (backend Clean Architecture + backoffice). O módulo
de IA fica em `Ai/` em cada camada e **orquestra** os serviços de notícias em vez de duplicá-los.

## Complexity Tracking

Sem violações.
