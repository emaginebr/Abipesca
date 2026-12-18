# Implementation Plan: Remover o padrão multi-tenant do Abipesca

**Branch**: `002-remove-multi-tenant` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/002-remove-multi-tenant/spec.md`

## Summary

Remover o identificador de tenant do token emitido pelo backend próprio, junto com a configuração,
constante e teste associados; tirar a variável de tenant da infraestrutura e da documentação; emendar
a constitution proibindo o padrão multi-tenant. Submodules e `.claude/` ficam intocados. A quebra das
telas que dependem de NNews/Bazzuca foi aceita pelo usuário (FR-006).

## Technical Context

**Language/Version**: C# / .NET 8 (backend)
**Primary Dependencies**: sem novas dependências
**Storage**: N/A (nenhuma mudança de schema; o tenant nunca foi persistido)
**Testing**: xUnit (`backend/Abipesca.Tests`)
**Target Platform**: Linux container (`abipesca-api`)
**Project Type**: web-service + documentação/infra
**Performance Goals**: N/A
**Constraints**: não alterar submodules nem `.claude/`; manter `iss=NAuth`, `aud=NAuth.API` e demais
claims (o restante da compatibilidade com os legados não faz parte desta remoção)
**Scale/Scope**: ~9 arquivos

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Submodules read-only**: nenhuma alteração em submodules
- [x] **Sem novas dependências legadas**: remove-se, não se adiciona
- [x] **Mobile legado**: `mobile/` não é tocado
- [x] **Estrutura**: mudanças só em `backend/`, infra raiz e docs
- [x] **Skills obrigatórias**: `dotnet-auth` (o token segue o padrão da skill, sem claim extra)
- [x] **Agentes**: backend (`dotnet-developer`), infra (`devops-engineer`), docs — mudança pequena,
      feita diretamente
- [x] **Stack**: sem mudanças
- [x] **Segurança**: nenhum secret envolvido
- [x] **Commits**: prefixo `fix:`
- [!] **Emenda necessária**: a constitution 1.2.0 lista `tenant_id` entre as claims obrigatórias de
      compatibilidade e `Jwt__TenantId` como variável obrigatória → emendar (MINOR, 1.3.0) removendo
      essas linhas e adicionando a proibição explícita de multi-tenant + gate no plan-template.

Pós-design: sem violações restantes.

## Project Structure

### Documentation (this feature)

```text
specs/002-remove-multi-tenant/
├── plan.md
├── research.md
├── quickstart.md
└── tasks.md
```

Sem `data-model.md` (nenhuma entidade muda) e sem `contracts/` (as rotas HTTP não mudam; só o
conteúdo do token perde uma claim, descrito no research).

### Source Code (repository root)

```text
backend/
├── Abipesca.DTO/Settings/JwtSettings.cs            # remove TenantId + DEFAULT_TENANT_ID
├── Abipesca.Infra/AppServices/JwtTokenAppService.cs # remove claim tenant_id
├── Abipesca.API/appsettings.json                    # remove Jwt:TenantId
└── Abipesca.Tests/Infra/JwtTokenAppServiceTests.cs  # teste passa a exigir AUSÊNCIA da claim
docker-compose.yml                                   # remove Jwt__TenantId
.env.example                                         # remove JWT_TENANT_ID
CLAUDE.md                                            # remove menção a tenant_id
.specify/memory/constitution.md                      # emenda 1.3.0
.specify/templates/plan-template.md                  # gate "Sem multi-tenant"
```

**Structure Decision**: edição pontual dos arquivos acima; sem novos projetos.

## Complexity Tracking

Sem violações a justificar.
