# Implementation Plan: Substituir o zTools por S3 e remover os submodules NAuth e zTools

**Branch**: `003-replace-ztools-s3` | **Date**: 2026-12-18 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `specs/003-replace-ztools-s3/spec.md`

## Summary

Adicionar ao backend o armazenamento S3 próprio (skill `dotnet-s3`) apenas como infraestrutura
interna (sem endpoint), tirar o zTools do ambiente, remover os submodules `NAuth`, `nauth-react` e
`zTools` (com `update-nauth.ps1` e DLLs antigas não referenciadas em `mobile/Lib`), deixar de criar as
tabelas do NAuth em instalações novas e atualizar constitution/documentação.

## Technical Context

**Language/Version**: C# / .NET 8
**Primary Dependencies**: AWSSDK.S3 (nova, exigida pela skill `dotnet-s3`)
**Storage**: bucket S3-compatível (DigitalOcean Spaces) para arquivos; PostgreSQL sem mudança de
schema do backend
**Testing**: xUnit + Moq + FluentAssertions (`backend/Abipesca.Tests`)
**Target Platform**: Linux container (`abipesca-api`)
**Project Type**: web-service + infra/repositório
**Performance Goals**: N/A
**Constraints**: imagens JPEG/PNG/WebP/GIF ≤ 5 MB; caminho sempre sob `S3:Folder`; credenciais só em
`.env`; nenhum arquivo dos submodules restantes alterado
**Scale/Scope**: ~12 arquivos novos no backend, ~10 arquivos de infra/doc, 3 submodules removidos

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Submodules read-only**: só se **remove** o registro de `NAuth`, `nauth-react`, `zTools` do
      repositório pai (pedido explícito); nenhum arquivo dentro de submodule é editado
- [x] **Sem novas dependências legadas**: remove NAuth/zTools
- [x] **Sem multi-tenant**: nada de organização no S3 (pasta única `S3:Folder`)
- [x] **Mobile legado**: só remoção de DLLs mortas, sem funcionalidade
- [x] **Estrutura**: código novo só em `backend/`
- [x] **Skills obrigatórias**: `dotnet-s3`, `dotnet-architecture`, `dotnet-test`
- [x] **Agentes**: `dotnet-developer` (backend), `devops-engineer`-escopo (compose/.env) e `analyst`
      (docs) — executado pelo orquestrador
- [x] **Stack**: .NET 8
- [x] **Segurança**: AccessKey/SecretKey só em `.env`; `appsettings*.json` com valores vazios
- [x] **Commits**: `fix:`

**Post-design re-check**: passa. Emenda necessária: constitution 1.4.0 (lista de submodules,
skills e variáveis).

## Project Structure

### Documentation (this feature)

```text
specs/003-replace-ztools-s3/
├── plan.md, research.md, data-model.md, quickstart.md, tasks.md
└── checklists/requirements.md
```

### Source Code (repository root)

```text
backend/
├── Abipesca.DTO/Settings/S3Settings.cs            # novo
├── Abipesca.DTO/Storage/S3Dtos.cs                  # novo
├── Abipesca.Infra.Interfaces/AppServices/IS3AppService.cs   # novo
├── Abipesca.Infra/AppServices/S3AppService.cs      # novo (+ AWSSDK.S3)
├── Abipesca.Application/Startup.cs                 # registro condicional + validação
├── Abipesca.API/appsettings*.json                  # seção S3 (valores vazios)
└── Abipesca.Tests/Infra/S3AppServiceTests.cs       # novo
docker-compose.yml, .env.example                    # sem zTools; variáveis S3
docker/postgres/migrations.sql                      # sem tabelas NAuth
.gitmodules, NAuth/, nauth-react/, zTools/, update-nauth.ps1, mobile/Lib/{NAuth,NTools}.*.dll   # removidos
.specify/memory/constitution.md, CLAUDE.md, docs/system-design.md, admin/src/lib/constants.ts
```

**Structure Decision**: tudo de código novo em `backend/` (camadas da skill `dotnet-architecture`).

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Registro do S3 condicional ao `S3:BucketName` | Nenhum uso exposto ainda; ambientes atuais não têm bucket | Exigir sempre bloquearia a subida sem benefício; config parcial continua falhando na subida |
