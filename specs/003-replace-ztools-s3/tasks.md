# Tasks: Substituir o zTools por S3 e remover os submodules NAuth e zTools

**Input**: `specs/003-replace-ztools-s3/` (plan.md, spec.md, research.md, data-model.md, quickstart.md)
**Tests**: sim — a spec define a US1 por testes automatizados do serviço.

## Phase 1: Setup

- [X] T001 Adicionar o pacote `AWSSDK.S3` em `backend/Abipesca.Infra/Abipesca.Infra.csproj`

## Phase 2: Foundational

Nenhuma.

## Phase 3: User Story 1 — Armazenamento de arquivos próprio (P1) 🎯 MVP

**Goal**: serviço S3 interno (skill `dotnet-s3`), sem endpoint.
**Independent Test**: `dotnet test backend/Abipesca.sln` com `S3AppServiceTests` e testes de subida.

- [X] T002 [P] [US1] Criar `S3Settings` (ServiceUrl, Region, BucketName, Folder=abipesca, AccessKey, SecretKey, PublicBaseUrl) em `backend/Abipesca.DTO/Settings/S3Settings.cs`
- [X] T003 [P] [US1] Criar DTOs de upload/resultado em `backend/Abipesca.DTO/Storage/S3Dtos.cs`
- [X] T004 [US1] Criar `IS3AppService` em `backend/Abipesca.Infra.Interfaces/AppServices/IS3AppService.cs`
- [X] T005 [US1] Implementar `S3AppService` (upload de imagem JPEG/PNG/WebP/GIF ≤ 5 MB, chave gerada `{Folder}/{prefixo}/{yyyy/MM}/{guid}{ext}`, download, exists, delete, URL pública/pré-assinada, proteção de path traversal, mapeamento de erros) em `backend/Abipesca.Infra/AppServices/S3AppService.cs`
- [X] T006 [US1] Registrar no `backend/Abipesca.Application/Startup.cs`: se `S3:BucketName` vazio, não registra; se preenchido, valida a configuração completa na subida (falha clara) e registra `IAmazonS3` + `IS3AppService`
- [X] T007 [P] [US1] Seção `S3` com valores vazios em `backend/Abipesca.API/appsettings.json` (e `Folder=abipesca`)
- [X] T008 [US1] Testes em `backend/Abipesca.Tests/Infra/S3AppServiceTests.cs` (tipo/tamanho recusados sem chamar o S3, chave sempre sob a pasta, nome malicioso ignorado, `..` em chave recusado) e em `backend/Abipesca.Tests/Application/StartupTests.cs` (sem bucket sobe; config parcial falha)

## Phase 4: User Story 2 — Ambiente sem zTools (P1)

**Goal**: compose e `.env.example` sem zTools, com variáveis S3.
**Independent Test**: `grep -i ztools docker-compose.yml .env.example` vazio.

- [X] T009 [P] [US2] Remover o serviço `ztools-api` e as variáveis `zTools__ApiUrl` de `nnews-api`/`bazzuca-api`; adicionar `S3__*` ao `abipesca-api` em `docker-compose.yml`
- [X] T010 [P] [US2] Remover `ZTOOLS_API_URL` e variáveis exclusivas do zTools; documentar `S3_*` (sem segredos) em `.env.example`

## Phase 5: User Story 3 — Repositório sem os submodules NAuth e zTools (P2)

**Goal**: submodules e restos removidos.
**Independent Test**: `.gitmodules` sem NAuth/nauth-react/zTools; pastas ausentes; testes/tsc verdes.

- [X] T011 [US3] `git submodule deinit -f` + `git rm -f` de `NAuth`, `nauth-react`, `zTools`; apagar `.git/modules/{NAuth,nauth-react,zTools}`
- [X] T012 [P] [US3] Remover `update-nauth.ps1` e as DLLs não referenciadas `mobile/Lib/NAuth.*.dll` e `mobile/Lib/NTools.*.dll`
- [X] T013 [P] [US3] Remover o bloco "NAuth Tables" (sequences, tabelas, seed) de `docker/postgres/migrations.sql` e ajustar o cabeçalho
- [X] T014 [P] [US3] Trocar o comentário `// NAuth` por `// Auth` em `admin/src/lib/constants.ts`; ajustar `admin/.env` local para `/api/abipesca`

## Phase 6: Polish

- [X] T015 Emendar a constitution para 1.4.0 (submodules restantes; S3 via `dotnet-s3`; variáveis `S3__*`; sem `nauth-guide`/`ztools-guide`) em `.specify/memory/constitution.md`
- [X] T016 [P] Atualizar `CLAUDE.md` (submodules, arquitetura sem zTools, S3) e `docs/system-design.md` (diagramas)
- [X] T017 Rodar a validação do `quickstart.md`

## Dependencies

- T001 → T005; T002/T003 → T004 → T005 → T006 → T008. US2 e US3 independentes da US1.
- T011 depois de T009 (compose não pode apontar para `./zTools` removido).
- T015–T017 por último.

## Parallel Example

T002, T003, T007, T009, T010, T012, T013, T014 em paralelo (arquivos distintos).

## Implementation Strategy

US1 (S3) → US2 (compose) → US3 (remoção) → docs. Cada fase mantém build e testes verdes.
