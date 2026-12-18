# Tasks: Backend próprio com autenticação substituindo o NAuth

**Input**: `specs/001-own-backend-auth/` (plan.md, spec.md, research.md, data-model.md, contracts/api.md, quickstart.md)

**Tests**: a constitution exige testes do backend (`qa-developer`); incluídos só os que provam os
invariantes críticos (compatibilidade do token com os submodules, senha legada, regras do AuthService).

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup

- [X] T001 Criar a solução `backend/Abipesca.sln` com os projetos `Abipesca.DTO`, `Abipesca.Infra.Interfaces`, `Abipesca.Domain`, `Abipesca.Infra`, `Abipesca.Application`, `Abipesca.API` (net8.0) e `Abipesca.Tests` (xUnit), com as referências entre camadas da skill `dotnet-architecture`
- [X] T002 Adicionar pacotes: EF Core 9 + Npgsql (Infra), JwtBearer 8 (Application), Microsoft.Extensions.Identity.Core + BCrypt.Net-Next (Infra), FluentValidation.DependencyInjectionExtensions (Application), Swashbuckle (API), Moq + FluentAssertions (Tests) em `backend/*/*.csproj`
- [X] T003 [P] Criar `backend/.gitignore`/`backend/Dockerfile` (multi-stage sdk:8.0 → aspnet:8.0, porta 8080, curl para healthcheck)

---

## Phase 2: Foundational (bloqueia todas as histórias)

- [X] T004 [P] Settings em `backend/Abipesca.DTO/Settings/` (`JwtSettings` com Issuer `NAuth`, Audience `NAuth.API`, `TenantId`, `ExpirationDays=90`; `MailerSendSettings`; `AppSettings.FrontendUrl`; `BootstrapSettings`)
- [X] T005 [P] DTOs em `backend/Abipesca.DTO/{Auth,Users,Roles}/` conforme `contracts/api.md` (`[JsonPropertyName]` camelCase) e `ErrorResult {sucesso,mensagem,erros}`
- [X] T006 [P] Modelos de domínio `User`, `Role`, `PasswordReset` em `backend/Abipesca.Domain/Models/` e exceções (`UnauthorizedException`, `ConflictException`, `ValidationException`, `NotFoundException`) em `backend/Abipesca.Domain/Exceptions/`
- [X] T007 Contratos `IUserRepository`, `IRoleRepository`, `IPasswordResetRepository`, `IJwtTokenAppService`, `IPasswordHashAppService`, `IMailSenderAppService` em `backend/Abipesca.Infra.Interfaces/`
- [X] T008 `AbipescaContext` com mapeamento snake_case das tabelas `app_users`, `app_roles`, `app_user_roles`, `password_resets` (data-model.md) em `backend/Abipesca.Infra/Context/AbipescaContext.cs`
- [X] T009 Repositórios EF em `backend/Abipesca.Infra/Repositories/`
- [X] T010 [P] `JwtTokenAppService` (claims padrão + compat NAuth: `userId`, NameIdentifier, Name, Email, `isAdmin`, Role por slug, `tenant_id`) em `backend/Abipesca.Infra/AppServices/JwtTokenAppService.cs`
- [X] T011 [P] `PasswordHashAppService` (PBKDF2 + verificação de BCrypt legado com `NeedsRehash`) em `backend/Abipesca.Infra/AppServices/PasswordHashAppService.cs`
- [X] T012 `Startup` em `backend/Abipesca.Application/Startup.cs`: DbContext, DI, validação na subida (secret ASCII ≥ 32 bytes, ExpirationDays > 0), JwtBearer compatível, política `Admin` (`isAdmin=true`), rate limiter `auth` (10/min por IP), FluentValidation
- [X] T013 `Program.cs`, `AbipescaControllerBase` (tratamento de exceções → 400/401/403/404/409), `ClaimsPrincipalExtensions`, `HealthController`, Swagger Bearer em `backend/Abipesca.API/`
- [X] T014 `appsettings.json`/`appsettings.Development.json`/`appsettings.Docker.json`/`appsettings.Production.json` (secrets vazios) em `backend/Abipesca.API/`
- [X] T015 Migração EF inicial (tabelas) em `backend/Abipesca.Infra/Migrations/` e `Database.Migrate()` na subida
- [X] T016 [P] Teste: token gerado é aceito pelos parâmetros de validação do `NAuthHandler` (issuer/audience/ASCII key/HS256/ClockSkew 0) e contém `userId`, `isAdmin`, roles e `tenant_id` em `backend/Abipesca.Tests/Infra/JwtTokenAppServiceTests.cs`
- [X] T017 [P] Teste: PBKDF2 ok/errado e BCrypt legado válido com `NeedsRehash=true` em `backend/Abipesca.Tests/Infra/PasswordHashAppServiceTests.cs`

**Checkpoint**: `dotnet build` e `dotnet test` verdes.

---

## Phase 3: US1 — Entrar no painel e usar conteúdo/redes sociais (P1) 🎯 MVP

**Independent test**: login no `/admin` com usuário válido → telas de artigos e redes sociais funcionam; login inválido → mensagem genérica; inativo → negado; sair → exige login.

- [X] T018 [US1] `AuthService.LoginAsync`/`GetMeAsync` (mensagem genérica, inativo negado, rehash) em `backend/Abipesca.Domain/Services/AuthService.cs`
- [X] T019 [US1] `AuthController` `POST /auth/login` (rate limit) e `GET /auth/me` em `backend/Abipesca.API/Controllers/AuthController.cs`
- [X] T020 [P] [US1] Teste do `AuthService` (credencial inválida = mesma mensagem; inativo; rehash legado) em `backend/Abipesca.Tests/Domain/AuthServiceTests.cs`
- [X] T021 [P] [US1] Tipos e serviço HTTP de auth em `admin/src/types/auth.ts` e `admin/src/services/authService.ts`
- [X] T022 [US1] `AuthProvider` (token em localStorage `abipesca_token`, 401 → logout) em `admin/src/contexts/AuthContext.tsx` e hook `admin/src/hooks/useAuth.ts`
- [X] T023 [US1] Trocar `NAuthProvider`/`useAuth` do nauth-react em `admin/src/App.tsx`, `admin/src/components/{ProtectedRoute,Navbar,UserMenu}.tsx`, `admin/src/pages/HomePage.tsx`
- [X] T024 [US1] Reescrever `admin/src/pages/LoginPage.tsx` e `admin/src/pages/auth/DashboardPage.tsx` sem nauth-react
- [X] T025 [US1] Remover `nauth-react` de `admin/package.json` e do build em `docker/nginx/Dockerfile`; `VITE_API_URL` → `/api/abipesca`
- [X] T026 [US1] Serviço `abipesca-api` em `docker-compose.yml`, rota `/api/abipesca/` em `docker/nginx/nginx.conf`, remover `nauth-api` e `/api/nauth/`, variáveis em `.env.example`

**Checkpoint**: MVP — painel funciona com o backend próprio.

---

## Phase 4: US2 — Usuários existentes mantêm as contas (P1)

**Independent test**: banco com dados do NAuth → após subir, usuários/papéis/vínculos existem com os mesmos ids; login com senha antiga funciona; novos ids não colidem.

- [X] T027 [US2] Migração EF de dados (cópia idempotente de `users`/`roles`/`user_roles` quando existirem, e-mail duplicado → menor id, `setval` das identidades) em `backend/Abipesca.Infra/Migrations/`
- [X] T028 [US2] Bootstrap do primeiro admin (`Bootstrap:AdminEmail/AdminPassword`, só se o usuário não existir ou não tiver senha) em `backend/Abipesca.Application/BootstrapAdmin.cs`

---

## Phase 5: US3 — Recuperar e trocar a senha (P2)

**Independent test**: pedido de recuperação responde igual para e-mail existente/inexistente; link vale 1 h e uma vez; troca exige senha atual.

- [X] T029 [P] [US3] `MailerSendAppService` (skill `dotnet-mailersend`; sem ApiKey → aviso e não envia) em `backend/Abipesca.Infra/AppServices/MailerSendAppService.cs`
- [X] T030 [US3] `AuthService.ForgotPasswordAsync`/`ResetPasswordAsync`/`ChangePasswordAsync` (token 32 bytes, SHA-256, 1 h, uso único, invalida pendentes) em `backend/Abipesca.Domain/Services/AuthService.cs`
- [X] T031 [US3] Endpoints `forgot-password`, `reset-password`, `change-password` em `backend/Abipesca.API/Controllers/AuthController.cs`
- [X] T032 [P] [US3] Testes de reset (token expirado/usado; resposta igual) em `backend/Abipesca.Tests/Domain/AuthServiceTests.cs`
- [X] T033 [US3] Reescrever `admin/src/pages/auth/{ForgotPasswordPage,ResetPasswordPage,ChangePasswordPage}.tsx`

---

## Phase 6: US4 — Cadastro e perfil (P2)

- [X] T034 [US4] `AuthService.RegisterAsync` (409 e-mail em uso, nunca admin) e `UpdateMeAsync` + endpoints `register`, `PUT /auth/me`
- [X] T035 [US4] Reescrever `admin/src/pages/auth/{RegisterPage,ProfilePage}.tsx`

---

## Phase 7: US5 — Administração de usuários e papéis (P3)

- [X] T036 [US5] `UserService` (busca paginada, editar, ativar/desativar, papéis; admin não remove o próprio admin nem se desativa) e `RoleService` em `backend/Abipesca.Domain/Services/`
- [X] T037 [US5] `UsersController` e `RolesController` (política Admin) em `backend/Abipesca.API/Controllers/`
- [X] T038 [US5] Reescrever `admin/src/pages/auth/{SearchUsersPage,UserEditPage,RolesPage}.tsx` (default exports mantidos)

---

## Phase 8: US6 — App mobile pelo novo backend (P3)

- [X] T039 [US6] `AbipescaAuthClient` (login, register, me, update, change/forgot/reset) em `mobile/NAuth.Maui/Services/AbipescaAuthClient.cs`
- [X] T040 [US6] Trocar `UserClient`/DTOs NAuth em `mobile/NAuth.Maui/Services/*`, ViewModels e `mobile/Abipesca.Main/MauiProgram.cs`; remover `PackageReference NAuth` dos `.csproj`; URL da API → `/api/abipesca`

---

## Phase 9: Polish

- [X] T041 Emendar a constitution (resolve `TODO(auth)`: auth própria via `dotnet-auth`, token compatível) em `.specify/memory/constitution.md`
- [X] T042 [P] Atualizar `CLAUDE.md` (arquitetura: `/api/abipesca`, sem NAuth; comandos do backend)
- [X] T043 Rodar `dotnet test`, `npm run build` (admin) e build do mobile; `grep` por NAuth/zTools fora dos submodules (SC-006)

---

## Dependencies & Execution Order

- Setup → Foundational → US1 (MVP) → US2 → US3/US4 (paralelas) → US5 → US6 → Polish.
- US2 depende só do Foundational (tabelas), mas deve estar no ar antes do corte em produção.
- US3–US5 no admin dependem de T021–T023 (serviço/provider de auth).
- US6 depende dos endpoints de US1, US3 e US4.

## Parallel Opportunities

- T004, T005, T006 em paralelo; T010, T011 em paralelo; T016, T017 em paralelo.
- US1: T020 e T021 em paralelo com T018/T019.
- US3: T029 em paralelo com T030; US3 e US4 entre si.

## Implementation Strategy

MVP = Phases 1–3 (login próprio + painel). Depois US2 (migração, obrigatório antes de produção),
US3/US4, US5, US6 e Polish. Cada checkpoint com `dotnet build/test` e `npm run build`.
