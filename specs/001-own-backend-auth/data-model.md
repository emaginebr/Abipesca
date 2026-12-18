# Data Model — 001-own-backend-auth

Tabelas novas do backend (EF Core, snake_case, `timestamp without time zone`, FKs `ClientSetNull`).
Nenhuma tabela de submodule é alterada.

## app_users

| Coluna | Tipo | Regras |
|---|---|---|
| `user_id` | bigint identity PK (`app_users_pkey`) | preservado do NAuth na migração; sequence ajustada para `max+1` |
| `name` | varchar(120) not null | 1–120 chars |
| `email` | varchar(180) not null, índice único `ix_app_users_email` | sempre `trim().lower()` |
| `password_hash` | varchar(255) null | PBKDF2 (novo) ou BCrypt `$2…` (legado, regravado no 1º login) |
| `is_admin` | boolean not null default false | cadastro público nunca define `true` |
| `is_active` | boolean not null default true | NAuth `status = 1` → `true`; demais → `false` |
| `created_at` | timestamp not null | |
| `updated_at` | timestamp not null | |

## app_roles

| Coluna | Tipo | Regras |
|---|---|---|
| `role_id` | bigint identity PK (`app_roles_pkey`) | preservado do NAuth |
| `slug` | varchar(80) not null, índice único | minúsculas, `[a-z0-9-]` |
| `name` | varchar(80) not null | |

## app_user_roles

| Coluna | Tipo | Regras |
|---|---|---|
| `user_id` | bigint FK `fk_app_user_role_user` → app_users | PK composta (`app_user_roles_pkey`) |
| `role_id` | bigint FK `fk_app_user_role_role` → app_roles | excluir papel remove vínculos (no service, não cascade) |

## password_resets

| Coluna | Tipo | Regras |
|---|---|---|
| `password_reset_id` | bigint identity PK | |
| `user_id` | bigint FK `fk_app_user_password_reset` | |
| `token_hash` | varchar(64) not null, índice único | SHA-256 hex do token |
| `expires_at` | timestamp not null | criação + 1 h |
| `used_at` | timestamp null | preenchido ao usar; token usado/expirado é inválido |
| `created_at` | timestamp not null | |

Estado: `pendente` → (`usado` | `expirado`). Novo pedido não invalida os anteriores ainda válidos
(cada um expira sozinho); redefinir a senha marca **todos** os pendentes do usuário como usados.

## Migração de dados (uma vez)

Executada por migração EF quando `to_regclass('public.users')` existe:

```sql
INSERT INTO app_users (user_id, name, email, password_hash, is_admin, is_active, created_at, updated_at)
OVERRIDING SYSTEM VALUE
SELECT user_id, name, lower(trim(email)), password, is_admin, status = 1, created_at, updated_at FROM users
ON CONFLICT DO NOTHING;
-- idem roles (role_id, slug, name) e user_roles
SELECT setval(pg_get_serial_sequence('app_users','user_id'), GREATEST((SELECT max(user_id) FROM app_users), 1));
```

Usuários do NAuth com e-mail duplicado (case-insensitive): fica o de menor `user_id`.

## Token (sessão) — claims

`sub`, `jti`, `email`, `name`, `userId`, `nameidentifier`, `ClaimTypes.Name`, `ClaimTypes.Email`,
`isAdmin`, `ClaimTypes.Role` (1 por slug), `tenant_id`. `iss=NAuth`, `aud=NAuth.API`, HS256,
`exp` = agora + `Jwt:ExpirationDays` (90).
