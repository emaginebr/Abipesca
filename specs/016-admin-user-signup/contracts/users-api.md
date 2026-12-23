# Contract: criação de usuários

## POST /users  (novo — política Admin)

Request:
```json
{ "name": "Maria Silva", "email": "maria@exemplo.org", "password": "Senha@123",
  "isAdmin": false, "isActive": true, "roles": ["editor"] }
```

| Status | Quando |
|---|---|
| 201 | criado; corpo = `UserInfo` |
| 400 | validação (nome, e-mail, senha), e-mail duplicado, papel inexistente |
| 401 | sem token |
| 403 | usuário autenticado não admin |

## POST /auth/register  (removido)
Deixa de existir; qualquer chamada recebe 404/405 e nenhuma conta é criada.

## Inalterados
`POST /auth/login`, `GET /auth/me`, esqueci/redefinir/trocar senha, `GET|PUT /users...`, `/roles...`.

## Front-ends
- Backoffice: rota `/users/new` (admin); `/register` → redireciona a `/login`.
- App: `/register` → redireciona a `/login`; "Criar conta" → `https://abipesca.com.br/seja-um-associado/#formulario` (nova aba).
