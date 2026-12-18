# Tasks: Remover o padrão multi-tenant do Abipesca

**Input**: Design documents from `/specs/002-remove-multi-tenant/`
**Prerequisites**: plan.md, spec.md, research.md, quickstart.md

**Tests**: o teste existente do token é ajustado para exigir a ausência da claim (prova do FR-001).

## Phase 1: Setup

Nenhuma tarefa (sem novos projetos ou dependências).

## Phase 2: Foundational

Nenhuma tarefa bloqueante.

## Phase 3: User Story 1 — Projeto sem o conceito de tenant (P1) 🎯 MVP

**Goal**: token, backend, infra e documentação sem tenant.
**Independent Test**: `dotnet test backend/Abipesca.sln` verde e o grep do quickstart sem ocorrências.

- [X] T001 [US1] Ajustar o teste para exigir que o token NÃO tenha a claim `tenant_id` e remover `TenantId` do setup em `backend/Abipesca.Tests/Infra/JwtTokenAppServiceTests.cs`
- [X] T002 [US1] Remover `TenantId` e `DEFAULT_TENANT_ID` de `backend/Abipesca.DTO/Settings/JwtSettings.cs`
- [X] T003 [US1] Remover a claim `tenant_id`, a constante `CLAIM_TENANT_ID` e a menção no comentário em `backend/Abipesca.Infra/AppServices/JwtTokenAppService.cs`
- [X] T004 [P] [US1] Remover `Jwt:TenantId` de `backend/Abipesca.API/appsettings.json`
- [X] T005 [P] [US1] Remover `Jwt__TenantId` do serviço `abipesca-api` em `docker-compose.yml`
- [X] T006 [P] [US1] Remover `JWT_TENANT_ID` e seu comentário de `.env.example`
- [X] T007 [P] [US1] Remover `tenant_id` da descrição do token em `CLAUDE.md`

## Phase 4: User Story 2 — Regra impedindo o padrão (P2)

**Goal**: constitution proíbe multi-tenant e o plano verifica isso.
**Independent Test**: regra presente na constitution e gate presente no plan-template.

- [X] T008 [US2] Emendar `.specify/memory/constitution.md` para 1.3.0: remover `tenant_id` da linha de compatibilidade do token e a variável `Jwt__TenantId`; adicionar a regra "**NÃO** usar o padrão multi-tenant" (instalação única) nos princípios
- [X] T009 [P] [US2] Adicionar o gate "Sem multi-tenant" em `.specify/templates/plan-template.md`

## Phase 5: Polish

- [X] T010 Rodar a validação do `quickstart.md` (testes, grep, `git status` dos submodules)

## Dependencies

- T001 → T002 → T003 (o teste falha primeiro; T002/T003 o tornam verde e mantêm o build).
- T004–T007 e T009 independentes. T008 depois de T007 (mesma narrativa). T010 por último.

## Parallel Example

T004, T005, T006, T007 e T009 podem ser feitos juntos (arquivos diferentes).

## Implementation Strategy

MVP = US1. US2 é pequena e entra na mesma entrega.
