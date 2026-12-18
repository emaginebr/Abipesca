# Quickstart: validar a separação

```bash
cd app && npm install && npm run test && npm run build && npm run preview   # /app/
cd backoffice && npm install && npx tsc -b                                   # build completo ainda falha por bazzuca-react (pré-existente)
cd backend && dotnet test Abipesca.sln
grep -rn "frontend/" .specify/memory/constitution.md CLAUDE.md .specify/templates .claude/agents  # só histórico
```

Manual (docker compose no WSL ou nginx equivalente):

1. `/backoffice/` abre o painel; `/` redireciona para `/backoffice`.
2. `/admin`, `/admin/users?x=1` e `/admin/reset-password/abc` → 301 para `/backoffice/...` com o mesmo
   caminho e parâmetros.
3. `/app/` abre o Conecta; login no painel vale no app.
4. Esqueci a senha → e-mail com link `/backoffice/reset-password/{token}`.
