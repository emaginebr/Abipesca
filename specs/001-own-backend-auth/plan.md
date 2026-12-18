# Implementation Plan: Backend próprio com autenticação substituindo o NAuth

**Branch**: `001-own-backend-auth` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-own-backend-auth/spec.md`

## Summary

Criar o backend próprio do Abipesca em `backend/` (.NET 8, Clean Architecture, EF Core 9 +
PostgreSQL) com autenticação JWT da skill `dotnet-auth`, emitindo o token no formato que NNews e
Bazzuca já validam (issuer `NAuth`, audience `NAuth.API`, claims `userId`/`isAdmin`/roles/
`tenant_id`). Usuários e papéis do NAuth são copiados para tabelas próprias por migração EF,
preservando ids; senhas BCrypt legadas funcionam e são regravadas em PBKDF2 no 1º login.
Recuperação de senha por MailerSend. O admin troca o `nauth-react` por um módulo de auth próprio;
o app mobile troca o `UserClient` do NAuth por um cliente HTTP próprio. `nauth-api` sai do
compose/nginx; entra `abipesca-api` em `/api/abipesca/`.

## Technical Context

**Language/Version**: C# / .NET 8 (backend e mobile); TypeScript 5.9 / React 19 (admin)
**Primary Dependencies**: ASP.NET Core 8, EF Core 9 + Npgsql, Microsoft.AspNetCore.Authentication.JwtBearer 8,
Microsoft.Extensions.Identity.Core (PBKDF2), BCrypt.Net-Next (só verificação de legado),
FluentValidation, Swashbuckle; admin: axios, react-router, sonner, i18next (já instalados)
**Storage**: PostgreSQL 16, banco compartilhado `abipesca`, tabelas novas `app_*` e `password_resets`
**Testing**: xUnit + Moq + FluentAssertions (`backend/Abipesca.Tests`); `npm run build` no admin
**Target Platform**: Linux container (Docker/nginx); Android (MAUI)
**Project Type**: web-service + SPA + mobile
**Performance Goals**: login < 1 s p95 (PBKDF2 padrão); SC-003 < 10 s ponta a ponta
**Constraints**: submodules read-only; token compatível com `NAuthHandler`; secret ASCII ≥ 32 bytes
**Scale/Scope**: dezenas a centenas de usuários; 9 telas de auth no admin; 7 telas no mobile

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Submodules read-only**: nada é alterado em `NAuth/`, `NNews/`, `zTools/`, `BazzucaMedia/`,
      `nauth-react/`, `nnews-react/`; o token se adapta a eles (research R1).
- [x] **Sem novas dependências legadas**: o backend não usa NAuth/zTools; admin e mobile deixam de
      usar NAuth (remoção líquida).
- [~] **Estrutura**: backend em `backend/` ✔, mobile em `mobile/` ✔; o admin continua em `admin/`
      (rename para `frontend/` é o `TODO(estrutura)` já registrado — ver Complexity Tracking).
- [x] **Skills obrigatórias**: `dotnet-architecture`, `dotnet-auth`, `dotnet-fluent-validation`,
      `dotnet-mailersend`, `dotnet-env`, `react-arch`, `react-alert`, `maui-architecture`.
- [x] **Agentes**: backend → `dotnet-developer`; testes → `qa-developer`; admin → `react-developer`;
      mobile → `dotnet-mobile-developer`; compose/nginx/env → `devops-engineer`.
- [x] **Stack**: .NET 8 + EF Core 9 + PostgreSQL snake_case; React + Vite + Tailwind; .NET MAUI.
- [x] **Segurança**: secret só em env; sem log de senha/token; mensagens genéricas; rate limit.
- [x] **Commits**: `fix:` por padrão.
- [!] **Emenda necessária**: a constitution diz "Autenticação via token do NAuth (até `TODO(auth)`),
      sem login/cadastro próprio". Esta feature resolve o `TODO(auth)` → emendar a constitution
      (MINOR) na implementação.

**Re-check pós-design**: sem novas violações; mantido o desvio de pasta do admin.

## Project Structure

### Documentation (this feature)

```text
specs/001-own-backend-auth/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/api.md
└── tasks.md
```

### Source Code (repository root)

```text
backend/
├── Abipesca.sln
├── Dockerfile
├── Abipesca.DTO/            # Auth/, Users/, Roles/, Settings/ (JwtSettings, MailerSendSettings, AppSettings, BootstrapSettings)
├── Abipesca.Infra.Interfaces/ # Repositories/ (IUserRepository, IRoleRepository, IPasswordResetRepository), AppServices/ (IJwtTokenAppService, IPasswordHashAppService, IMailerSendAppService)
├── Abipesca.Domain/         # Models/ (User, Role, PasswordReset), Services/ (AuthService, UserService, RoleService), Exceptions/
├── Abipesca.Infra/          # Context/AbipescaContext, Repositories/, AppServices/, Migrations/
├── Abipesca.Application/    # Startup (DI, auth, rate limit, validação de settings), Validators/
├── Abipesca.API/            # Controllers/ (Auth, Users, Roles, Health), Extensions/, Program.cs
└── Abipesca.Tests/          # Domain/, Infra/ (JwtTokenAppService compat NAuth, PasswordHash legado)

admin/src/
├── types/auth.ts
├── services/authService.ts
├── contexts/AuthContext.tsx   # AuthProvider
├── hooks/useAuth.ts
└── pages/auth/*               # reescritas sem nauth-react

mobile/NAuth.Maui/Services/    # AbipescaAuthClient substitui NAuth.ACL.UserClient
docker-compose.yml, docker/nginx/{nginx.conf,Dockerfile}, .env.example
```

**Structure Decision**: Option web + mobile com backend em `backend/` (Clean Architecture da
skill `dotnet-architecture`), admin no lugar atual (`admin/`) e mobile em `mobile/`.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Admin continua em `admin/` (constitution pede `frontend/`) | Escopo é auth; rename mexe em Dockerfile, CI e paths | Renomear junto aumentaria o diff e o risco sem relação com a feature; segue no `TODO(estrutura)` |
| Issuer/audience `NAuth`/`NAuth.API` no token próprio | Únicos valores aceitos pelos submodules read-only | Issuer `abipesca` exigiria mudar NNews/Bazzuca |
| Dependência BCrypt.Net-Next | Verificar senhas migradas do NAuth (FR-015) | Forçar reset de todos os usuários viola US2 |
