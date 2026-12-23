# Tasks: Cadastro de usuários só por admin

**Input**: specs/016-admin-user-signup/ (spec, plan, research, data-model, contracts/users-api.md)
**Tests**: unitários do backend para a criação e a remoção do cadastro anônimo (regra de segurança).

## Phase 1: Foundational (backend — bloqueia as telas)

- [X] T001 Criar `UserCreateInfo` em backend/Abipesca.DTO/Users/UserCreateInfo.cs
- [X] T002 Criar `UserCreateInfoValidator` em backend/Abipesca.Application/Validators/AdminValidators.cs e registrá-lo em backend/Abipesca.Application/Startup.cs
- [X] T003 Adicionar `CreateAsync` em backend/Abipesca.Domain/Interfaces/IUserService.cs e backend/Abipesca.Domain/Services/UserService.cs (e-mail único normalizado, hash PBKDF2, papéis existentes)
- [X] T004 Adicionar `POST /users` (201) em backend/Abipesca.API/Controllers/UsersController.cs
- [X] T005 Remover `POST /auth/register`, `RegisterAsync`, `RegisterInfo` e `RegisterInfoValidator` (AuthController, IAuthService, AuthService, AuthDtos, AuthValidators, Startup)
- [X] T006 Testes: `UserService.CreateAsync` (sucesso, e-mail duplicado, papel inexistente, validação) em backend/Abipesca.Tests/Domain/UserServiceTests.cs; remover testes de registro em backend/Abipesca.Tests/Domain/AuthServiceTests.cs

## Phase 2: User Story 1 — Admin cadastra pelo menu (P1)

**Independent test**: admin abre Usuários → Novo usuário, cria a conta, ela aparece na busca e consegue logar.

- [X] T007 [P] [US1] Extrair `Toggle` para backoffice/src/components/auth/Toggle.tsx e usar em backoffice/src/pages/auth/UserEditPage.tsx
- [X] T008 [US1] `UserCreateInfo` em backoffice/src/types/auth.ts e `createUser` em backoffice/src/Services/authService.ts
- [X] T009 [US1] Criar backoffice/src/pages/auth/UserCreatePage.tsx (nome, e-mail, senha+confirmação, admin, ativo, papéis)
- [X] T010 [US1] `ROUTES.USER_NEW = '/users/new'` em backoffice/src/lib/constants.ts; rota `requireAdmin` em backoffice/src/App.tsx; item "Novo usuário" no grupo Usuários em backoffice/src/components/Navbar.tsx
- [X] T011 [P] [US1] Textos pt/en em backoffice/src/i18n/locales/{pt,en}.ts

## Phase 3: User Story 2 — Backoffice sem autocadastro (P1)

**Independent test**: deslogado, nenhum botão/link de cadastro; `/backoffice/register` leva ao login.

- [X] T012 [US2] Remover botões "Cadastrar" (desktop e mobile) de backoffice/src/components/Navbar.tsx
- [X] T013 [US2] Remover links de cadastro de backoffice/src/pages/LoginPage.tsx e backoffice/src/pages/HomePage.tsx
- [X] T014 [US2] Apagar backoffice/src/pages/auth/RegisterPage.tsx; `/register` → `<Navigate replace>` ao login em backoffice/src/App.tsx; remover `register`/`RegisterInfo` de AuthContext, authService, types e chaves i18n sem uso

## Phase 4: User Story 3 — App aponta para a associação (P2)

**Independent test**: "Criar conta" abre a página de associação em nova aba; `/app/register` leva ao login.

- [X] T015 [US3] Link externo `MEMBERSHIP_URL` em app/src/pages/auth/LoginPage.tsx (nova aba, `rel="noopener noreferrer"`)
- [X] T016 [US3] Apagar app/src/pages/auth/RegisterPage.tsx; `/register` → `<Navigate replace>` ao login nas rotas do app; remover `register`/`RegisterInfo` de AuthContext, authService, types e i18n sem uso

## Phase 5: Polish

- [X] T017 `dotnet test`, `npm run build` (backoffice e app), `npm run test` (app)
- [X] T018 Validação no Docker conforme quickstart.md e limpeza dos dados de teste
- [X] T019 Atualizar CLAUDE.md (cadastro só por admin, `POST /users`, link de associação no app)

## Dependencies

Phase 1 → Phases 2, 3 e 4 (2 e 3 tocam Navbar/App.tsx: sequenciais; 4 é independente) → Phase 5.
MVP: Phase 1 + US1 + US2.
