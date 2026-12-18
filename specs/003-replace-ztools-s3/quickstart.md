# Quickstart: validar a feature 003

```bash
dotnet test backend/Abipesca.sln                       # inclui S3AppServiceTests
cd admin && npx tsc && cd ..                            # painel sem erros de tipo

# submodules removidos
git config -f .gitmodules --get-regexp path             # só nnews-react, BazzucaMedia (e outros mantidos)
ls NAuth nauth-react zTools 2>&1 | grep -c "No such"    # 3

# nenhuma referência a zTools/NAuth como dependência (fora de submodules, .claude, specs)
grep -rniE "ztools|nauth" . --exclude-dir={NNews,BazzucaMedia,nnews-react,node_modules,bin,obj,.git,.claude,specs,dist,.vs}
# esperado: só menções históricas/compatibilidade (iss/aud do token, migração CopyNAuthUsers,
# verificação BCrypt, projeto mobile NAuth.Maui, histórico da constitution)

grep -n "ztools" -i docker-compose.yml .env.example     # vazio
grep -n "CREATE TABLE IF NOT EXISTS users\b" docker/postgres/migrations.sql   # vazio
```

Opcional (bucket real): preencher `S3__*` no `.env`, subir `abipesca-api` e verificar no log que a
configuração foi validada.
