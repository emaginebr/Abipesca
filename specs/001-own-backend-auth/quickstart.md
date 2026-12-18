# Quickstart — 001-own-backend-auth

## Local (sem Docker)

```bash
cd backend
dotnet build Abipesca.sln
dotnet test Abipesca.sln
# API (precisa de PostgreSQL local; ajuste appsettings.Development.json)
dotnet run --project Abipesca.API
```

## Docker (WSL2 — skill wsl-docker)

`.env` precisa de `JWT_SECRET` (ASCII, ≥ 64 chars, o mesmo de NNews/Bazzuca), `TENANT_ID`
(o mesmo tenant usado hoje pelos tokens), e opcionalmente `MAILERSEND_API_KEY`,
`MAILERSEND_FROM_EMAIL`, `APP_FRONTEND_URL`, `BOOTSTRAP_ADMIN_EMAIL`/`BOOTSTRAP_ADMIN_PASSWORD`.

```bash
docker compose up --build abipesca-api nginx
```

Na subida, o backend aplica as migrações e copia usuários/papéis do NAuth (uma vez).

## Roteiro de verificação

1. `POST /api/abipesca/auth/login` com um usuário migrado e a senha antiga → 200 + token.
2. Com o token: `GET /api/nnews/...` e `GET /api/bazzuca/...` → 200 (token aceito pelos submodules).
3. Painel `/admin`: login, artigos, redes sociais, perfil, troca de senha, usuários e papéis.
4. `POST /auth/login` com senha errada 11× em 1 min → 429.
5. `docker compose logs abipesca-api | grep -i -E "password|token"` → nenhum valor sensível.
6. Desligar o NAuth (já fora do compose) e repetir 1–3.

## Primeiro admin

Se nenhum admin tiver senha (ex.: admin semeado no NAuth só com `recovery_hash`), defina
`BOOTSTRAP_ADMIN_EMAIL` e `BOOTSTRAP_ADMIN_PASSWORD`: na subida, o backend cria esse usuário como
admin ou define a senha dele **somente se ele ainda não tiver senha**. Remova as variáveis depois.
