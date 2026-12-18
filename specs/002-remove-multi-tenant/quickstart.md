# Quickstart: validar a remoção do multi-tenant

```bash
# 1. Testes do backend (inclui o teste de ausência da claim tenant_id)
dotnet test backend/Abipesca.sln

# 2. Nenhuma referência a tenant fora de submodules, .claude/ e specs históricas
grep -rni "tenant" . \
  --exclude-dir={NAuth,NNews,zTools,BazzucaMedia,nauth-react,nnews-react,node_modules,bin,obj,.git,.claude,specs} \
  | grep -v "Sync Impact Report\|^./.specify/memory/constitution.md:[0-9]*:- " 

# 3. Nenhum arquivo de submodule alterado
git status --short NAuth NNews zTools BazzucaMedia nauth-react nnews-react
```

Esperado: testes verdes; o grep só retorna a regra de proibição e o histórico da constitution;
nenhum submodule no `git status` além do estado prévio.
