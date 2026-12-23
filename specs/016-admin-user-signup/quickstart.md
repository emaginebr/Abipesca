# Quickstart: validar o cadastro só por admin

1. `dotnet test backend/Abipesca.sln`; `npm run build` em `backoffice/` e `app/`; `npm run test` em `app/`.
2. Subir no Docker (WSL) `abipesca-api`, `abipesca-backoffice`, `abipesca-app`.
3. API:
   - `POST /api/abipesca/auth/register` anônimo → 404/405, nenhuma conta criada.
   - `POST /api/abipesca/users` sem token → 401; com token de editor não admin → 403.
   - Com token admin → 201; repetir com o mesmo e-mail em maiúsculas → 400.
4. Backoffice (`http://localhost:3000/backoffice/`):
   - Deslogado: sem "Cadastrar" no topo, no login e na página inicial; `/backoffice/register` → login.
   - Admin: menu Usuários → "Novo usuário" → preencher → usuário aparece na busca; logar com ele.
   - Editor não admin: item "Novo usuário" não aparece e `/backoffice/users/new` é bloqueado.
5. App (`http://localhost:3001/app/`): "Criar conta" abre a página de associação em nova aba;
   `/app/register` → login.
6. Limpar os usuários de teste criados.
