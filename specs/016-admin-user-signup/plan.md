# Implementation Plan: Cadastro de usuários só por admin

**Branch**: `016-admin-user-signup` | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/016-admin-user-signup/spec.md`

## Summary

O autocadastro deixa de existir. A API troca o `POST /auth/register` anônimo por `POST /users`
(política Admin), que cria o usuário com senha inicial, admin, ativo e papéis. O backoffice ganha
"Novo usuário" no menu Usuários (tela `/users/new`) e perde todas as entradas de cadastro (`/register`
redireciona ao login). O app Conecta perde a tela de cadastro: "Criar conta" abre a página externa de
associação e `/register` redireciona ao login.

## Technical Context

**Language/Version**: C# / .NET 8; TypeScript 5.9 (React 19 + Vite 7)
**Primary Dependencies**: EF Core + Npgsql, FluentValidation (backend); react-router, react-i18next, sonner, lucide-react
**Storage**: PostgreSQL — tabela `app_users`/`app_user_roles` existentes, **sem migration**
**Testing**: xUnit + Moq (`Abipesca.Tests`); Vitest no app
**Target Platform**: API Linux container; backoffice e app SPA servidos por nginx
**Project Type**: web (backend + backoffice + app)
**Performance Goals**: N/A (operação administrativa pontual)
**Constraints**: só admin cria conta (servidor recusa com 403); e-mail único sem diferenciar maiúsculas
**Scale/Scope**: 1 rota nova, 1 rota removida, 1 tela nova, 2 telas removidas

## Constitution Check

- Sem submodules/dependências legadas ✅ · Mobile legado não recebe funcionalidade (fica com o cadastro quebrado, aceito na spec) ✅
- Skills: `dotnet-architecture`/`dotnet-auth`/`dotnet-fluent-validation` (backend), `react-alert` (toasts) ✅
- Agentes: `dotnet-developer` → `backend/`; `react-developer` → `backoffice/` e `app/`; `qa-developer` → testes ✅
- app e backoffice continuam independentes (nenhum importa do outro) ✅
- `.env` só com secrets: a URL da página de associação é constante pública no código do app ✅
- Commits `fix:` ✅ · Pós-design: sem violações.

## Design

Detalhes em [research.md](research.md), [data-model.md](data-model.md) e
[contracts/users-api.md](contracts/users-api.md).

### Backend
- `DTO/Users/UserCreateInfo.cs`: `name`, `email`, `password`, `isAdmin`, `isActive` (padrão true), `roles`.
- `Application/Validators/AdminValidators.cs`: `UserCreateInfoValidator` (mesmas regras de nome/e-mail
  do cadastro antigo e de senha da troca de senha).
- `IUserService.CreateAsync` / `UserService.CreateAsync`: valida, recusa e-mail duplicado (mesma
  mensagem do cadastro antigo), grava hash PBKDF2, aplica papéis existentes (slug desconhecido → 400,
  igual à edição), retorna `UserInfo`.
- `UsersController`: `POST /users` → 201 com `UserInfo` (controller já está sob `ADMIN_POLICY`).
- Remover `POST /auth/register`, `IAuthService.RegisterAsync`, `RegisterInfo` e seu validador.

### Backoffice
- `pages/auth/UserCreatePage.tsx` (nova, rota `ROUTES.USER_NEW = '/users/new'`, `requireAdmin`):
  formulário igual à edição + senha/confirmação; `Toggle` extraído para `components/auth/Toggle.tsx`
  e reutilizado pelas duas telas.
- `Navbar`: item "Novo usuário" no grupo Usuários (desktop e mobile); remove os botões "Cadastrar".
- Remove `RegisterPage`, `register` do `AuthContext`/`authService`/tipos; `/register` → `<Navigate to=login>`;
  remove links de cadastro do login e da página inicial; `authService.createUser`.
- i18n pt/en para a tela nova.

### App Conecta
- Remove `RegisterPage` e `register` do `AuthContext`/`authService`/tipos; `/register` → `<Navigate to="/login">`.
- Login: "Criar conta" vira `<a href="https://abipesca.com.br/seja-um-associado/#formulario" target="_blank" rel="noopener noreferrer">`.

## Project Structure

### Documentation (this feature)

```text
specs/016-admin-user-signup/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/users-api.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
backend/
├── Abipesca.DTO/Users/UserCreateInfo.cs            # novo
├── Abipesca.DTO/Auth/AuthDtos.cs                   # remove RegisterInfo
├── Abipesca.Application/Validators/{Admin,Auth}Validators.cs
├── Abipesca.Application/Startup.cs                 # registro de validadores
├── Abipesca.Domain/{Interfaces,Services}/{IUserService,UserService,IAuthService,AuthService}.cs
├── Abipesca.API/Controllers/{UsersController,AuthController}.cs
└── Abipesca.Tests/Domain/{UserServiceTests,AuthServiceTests}.cs
backoffice/src/
├── App.tsx, lib/constants.ts, components/Navbar.tsx, components/auth/Toggle.tsx
├── pages/auth/{UserCreatePage,UserEditPage}.tsx, pages/{LoginPage,HomePage}.tsx
├── Contexts/AuthContext.tsx, Services/authService.ts, types/auth.ts, i18n/locales/{pt,en}.ts
app/src/
├── App.tsx (rotas), pages/auth/LoginPage.tsx
├── Contexts/AuthContext.tsx, Services/authService.ts, types/auth.ts, i18n
```

**Structure Decision**: web application já existente (backend + backoffice + app); nenhuma pasta nova além do
componente `Toggle`.

## Complexity Tracking

Sem violações.
