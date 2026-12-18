# Contrato HTTP — Abipesca API

Base pública: `/api/abipesca` (nginx remove o prefixo → backend recebe `/auth/...`, `/users/...`,
`/roles/...`). JSON camelCase. Erros: `{ "sucesso": false, "mensagem": "...", "erros": [..] }`.
Autenticação: `Authorization: Bearer <token>`.

## Tipos

```ts
UserInfo   { userId: number; name: string; email: string; isAdmin: boolean; isActive: boolean;
             roles: string[]; createdAt: string; updatedAt: string }
AuthResult { token: string; expiresAt: string; user: UserInfo }
RoleInfo   { roleId: number; slug: string; name: string }
PagedResult<T> { items: T[]; page: number; pageSize: number; total: number }
```

## Auth (`/auth`)

| Método | Rota | Auth | Corpo | Resposta |
|---|---|---|---|---|
| POST | `/auth/register` | anônimo, rate limit | `{name,email,password}` | 201 `AuthResult`; 409 e-mail em uso; 400 validação |
| POST | `/auth/login` | anônimo, rate limit | `{email,password}` | 200 `AuthResult`; 401 "Email ou senha inválidos." |
| GET | `/auth/me` | token | — | 200 `UserInfo` |
| PUT | `/auth/me` | token | `{name}` | 200 `UserInfo` |
| POST | `/auth/change-password` | token | `{currentPassword,newPassword}` | 204; 400 senha atual errada |
| POST | `/auth/forgot-password` | anônimo, rate limit | `{email}` | 204 sempre |
| POST | `/auth/reset-password` | anônimo, rate limit | `{token,newPassword}` | 204; 400 link inválido/expirado |

Senha: mínimo 8 caracteres. Rate limit excedido: 429.

## Usuários (`/users`) — política Admin (403 sem `isAdmin`)

| Método | Rota | Corpo/Query | Resposta |
|---|---|---|---|
| GET | `/users` | `?search=&page=1&pageSize=20` | `PagedResult<UserInfo>` (busca em nome/e-mail) |
| GET | `/users/{id}` | — | `UserInfo`; 404 |
| PUT | `/users/{id}` | `{name,email,isAdmin,isActive,roles:string[]}` | `UserInfo`; 409 e-mail em uso |

Um admin não pode remover o próprio `isAdmin` nem se desativar (400).

## Papéis (`/roles`)

| Método | Rota | Auth | Corpo | Resposta |
|---|---|---|---|---|
| GET | `/roles` | token | — | `RoleInfo[]` |
| POST | `/roles` | Admin | `{slug,name}` | 201 `RoleInfo`; 409 slug em uso |
| PUT | `/roles/{id}` | Admin | `{slug,name}` | `RoleInfo` |
| DELETE | `/roles/{id}` | Admin | — | 204 (remove os vínculos) |

## Saúde

`GET /health` → 200 (anônimo), usado pelo healthcheck do compose.
