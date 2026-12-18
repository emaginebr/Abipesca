# Implementation Plan: Notícias no backend próprio

**Branch**: `004-news-backend` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/004-news-backend/spec.md`

## Summary

Módulo de notícias/blog dentro de `backend/`, seguindo **integralmente** a skill `dotnet-news`
(modelo, regras, API, testes), com os ajustes do Abipesca em [research.md](./research.md): tabelas
`news_*` (sem tocar no NNews), política `NewsEditor` (papel `editor` ou admin), autor de `app_users`,
imagens pelo `IS3AppService` existente. Só backend; começa vazio.

## Technical Context

**Language/Version**: C# / .NET 8
**Primary Dependencies**: ASP.NET Core 8, EF Core 9 + Npgsql, FluentValidation, HtmlSanitizer (Ganss.Xss), AWSSDK.S3 (já presente)
**Storage**: PostgreSQL (tabelas `news_*`), S3 do projeto para imagens
**Testing**: xUnit + Moq + FluentAssertions (`Abipesca.Tests`)
**Target Platform**: container Linux (`abipesca-api`)
**Project Type**: web-service
**Performance Goals**: primeira página pública < 1 s com 10.000 notícias (índices da skill)
**Constraints**: sem multi-tenant, sem NAuth/zTools/NNews; HTML sanitizado no servidor; agendador ≤ 1 min
**Scale/Scope**: 5 tabelas, ~20 endpoints, 1 BackgroundService

## Constitution Check

- [x] **Submodules read-only**: nada em `NNews/`, `BazzucaMedia/`, `nnews-react/`
- [x] **Sem dependências legadas**: não usa NNews (nem como pacote), NAuth ou zTools
- [x] **Sem multi-tenant**: nenhum identificador de organização
- [x] **Mobile legado**: nada em `mobile/`
- [x] **Estrutura**: só `backend/` (+ `specs/`)
- [x] **Skills obrigatórias**: `dotnet-news` + `dotnet-architecture`, `dotnet-auth`, `dotnet-s3`, `dotnet-fluent-validation`, `dotnet-test`
- [x] **Agentes**: `dotnet-developer` (código), `qa-developer` (testes)
- [x] **Stack**: .NET 8 + EF Core + PostgreSQL snake_case
- [x] **Segurança**: sanitização no servidor, autor da sessão, política de escrita, upload validado
- [x] **Commits**: `fix:`

Sem violações. Re-check pós-design: igual.

## Project Structure

### Documentation (this feature)

```text
specs/004-news-backend/
├── plan.md, research.md, data-model.md, quickstart.md
├── contracts/api.md
└── tasks.md
```

### Source Code

```text
backend/
├── Abipesca.DTO/News/                       # DTOs camelCase + NewsSettings
├── Abipesca.Domain/News/                    # Article, Category, Tag, enums, regras/transições, services
├── Abipesca.Infra.Interfaces/               # INews*Repository, IHtmlSanitizerAppService
├── Abipesca.Infra/
│   ├── Context/AbipescaContext.cs           # mapeamento news_*
│   ├── Repository/News*Repository.cs        # VisibleTo num único lugar
│   ├── AppServices/HtmlSanitizerAppService.cs
│   └── Migrations/*_AddNews.cs
├── Abipesca.Application/                    # DI, política NewsEditor, validators, ScheduledArticlesPublisher
├── Abipesca.API/Controllers/                # NewsAdmin*, News (público), NewsImages
└── Abipesca.Tests/News/                     # testes obrigatórios da skill
```

**Structure Decision**: camadas existentes do backend, pasta `News/` em cada uma.

## Complexity Tracking

Nenhuma violação.
