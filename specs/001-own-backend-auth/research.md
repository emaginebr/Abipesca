# Research — Backend próprio com autenticação (001-own-backend-auth)

## R1. Formato do token aceito por NNews e Bazzuca (submodules read-only)

- **Decision**: o backend emite JWT HS256 com `iss=NAuth`, `aud=NAuth.API` (configuráveis em
  `Jwt:Issuer`/`Jwt:Audience`, com esses valores como padrão do Abipesca) e, além das claims padrão
  da skill `dotnet-auth` (`sub`, `email`, `name`, `jti`), as claims que os submodules leem:
  `userId`, `http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier`,
  `.../claims/name`, `.../claims/emailaddress`, `isAdmin` (`true`/`false`), uma
  `http://schemas.microsoft.com/ws/2008/06/identity/claims/role` por papel (slug) e `tenant_id`
  (`Jwt:TenantId`).
- **Rationale**: `NAuthHandler` (NAuth/NAuth/ACL/NAuthHandler.cs:64-89) valida issuer `NAuth`,
  audience `NAuth.API`, só HS256, `ClockSkew=0`, e lê `userId` (long). `UserClient.GetUserInSession`
  lê `ClaimTypes.Name/Email/Role` e `isAdmin`. NNews resolve o secret por
  `Tenants:{tenant_id}:JwtSecret` e cai em `NAuth:JwtSecret`; ambos resolvem o tenant pela claim
  `tenant_id`. Sem essas claims o token é recusado.
- **Chave**: o NAuth usa `Encoding.ASCII`, a skill usa `Encoding.UTF8` — mesmos bytes para secret
  ASCII. A subida do backend **recusa** secret não-ASCII ou < 32 bytes.
- **Alternatives**: issuer próprio (`abipesca`) — rejeitado: exige alterar submodules.

## R2. Onde ficam os dados de usuários

- **Decision**: tabelas novas do backend (`app_users`, `app_roles`, `app_user_roles`,
  `password_resets`) criadas por migrações EF Core. Uma migração copia (uma vez, idempotente) os
  dados de `users`, `roles`, `user_roles` do NAuth, preservando `user_id`/`role_id`, e ajusta as
  sequences de identidade para `max(id)+1`.
- **Rationale**: a constitution proíbe alterar tabelas de submodules; reaproveitar `users` faria a
  troca de hash (BCrypt → PBKDF2) quebrar o NAuth num rollback. Tabelas separadas deixam o NAuth
  intacto (rollback = voltar a rota do nginx). Ids preservados mantêm `articles.author_id` e
  `clients.user_id` válidos (não há FK para `users`).
- **Alternatives**: script SQL manual separado — rejeitado (passo manual esquecível); migração EF
  com `to_regclass('public.users')` roda sozinha e não falha em banco sem NAuth.

## R3. Senhas migradas (BCrypt) e padrão novo (PBKDF2)

- **Decision**: `PasswordHashAppService` (skill `dotnet-auth`, PBKDF2 do ASP.NET Core Identity)
  verifica também hashes legados BCrypt (prefixo `$2`) com `BCrypt.Net-Next`, devolvendo
  `NeedsRehash=true`; o `AuthService` regrava em PBKDF2 no primeiro login (FR-015).
- **Rationale**: única forma de o usuário entrar com a senha antiga sem reset. A dependência
  BCrypt fica restrita à verificação de legado.

## R4. E-mail de recuperação

- **Decision**: skill `dotnet-mailersend` (MailerSend API v1 via `IHttpClientFactory`) com
  `MailerSend:ApiKey`, `FromEmail`, `FromName`; o link é `App:FrontendUrl + /reset-password/{token}`.
  Token aleatório de 32 bytes (Base64Url), guardado só como SHA-256 em `password_resets`, validade
  1 h, uso único. Sem API key configurada, o envio é pulado com log de aviso (sem o token).
- **Rationale**: o NAuth enviava via zTools (legado, proibido). SHA-256 basta para token aleatório
  de alta entropia (não é senha).

## R5. Limite de tentativas

- **Decision**: `Microsoft.AspNetCore.RateLimiting` nativo: política fixa por IP (10 req/min) em
  `login`, `register`, `forgot-password` e `reset-password`; excesso → 429.
- **Alternatives**: bloqueio por conta — rejeitado (permite travar a conta de terceiros).

## R6. Autorização de administração

- **Decision**: política `Admin` = claim `isAdmin == "true"` (coluna `is_admin`), igual ao que os
  submodules usam. Papéis (roles) são dados atribuíveis, repassados no token.

## R7. Admin (React)

- **Decision**: remover `nauth-react` do admin e criar o módulo de auth do próprio admin seguindo a
  skill `react-arch` (types → service → context → hook): `AuthProvider` com token em
  `localStorage` (`abipesca_token`), `useAuth()` com a mesma forma usada hoje (`token`, `user`,
  `isAuthenticated`, `login`, `logout`), páginas reescritas com Tailwind. API em
  `VITE_API_URL || '/api/abipesca'`.
- **Rationale**: `nnews-react` só declara `nauth-react` no package.json (não importa em `src/`), e
  `bazzuca-react` não depende dele; os providers recebem o header `Authorization` pronto.

## R8. Mobile (MAUI)

- **Decision**: substituir o `UserClient` do NAuth no projeto `mobile/NAuth.Maui` por um
  `AbipescaAuthClient` (HttpClient, System.Text.Json) com os mesmos métodos usados pelos
  ViewModels; remover o `PackageReference` NAuth. Renomear o projeto fica fora do escopo (evita
  churn em XAML/namespaces).

## R9. Infra

- **Decision**: serviço `abipesca-api` (porta 8080) no `docker-compose.yml`, rota nginx
  `/api/abipesca/` → `abipesca-api:8080/`. O serviço `nauth-api` e a rota `/api/nauth/` são
  removidos (FR-003); rollback = reverter o commit. `zTools` permanece (usado pelo NNews).
  Pipeline k8s ainda não existe no repositório — fora do escopo.

## R10. Runtime local

- SDK 9.0.309 instalado com runtimes ASP.NET Core 8.0.x: compila e testa `net8.0`.
- EF Core: constitution pede 9.x; `Npgsql.EntityFrameworkCore.PostgreSQL` 9.x suporta net8.0.
