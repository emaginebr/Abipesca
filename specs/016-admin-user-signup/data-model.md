# Data Model: Cadastro de usuários só por admin

Sem mudança de schema (sem migration). Tabelas existentes: `app_users`, `app_roles`, `app_user_roles`.

## UserCreateInfo (entrada de `POST /users`)

| Campo | Tipo | Regra |
|---|---|---|
| name | string | obrigatório, até 120 caracteres (mesma regra do cadastro antigo) |
| email | string | obrigatório, formato válido; único sem diferenciar maiúsculas (gravado normalizado) |
| password | string | obrigatório, regra de força da troca de senha |
| isAdmin | bool | padrão false |
| isActive | bool | padrão true |
| roles | string[] | slugs existentes em `app_roles`; vazio permitido |

## Resultado
`UserInfo` existente (`userId`, `name`, `email`, `isAdmin`, `isActive`, `roles`, datas).

## Regras
- E-mail já existente → 400 com a mensagem do cadastro antigo.
- Slug de papel inexistente → 400 (igual à edição).
- Só admin (política `Admin`); não admin → 403; anônimo → 401.
