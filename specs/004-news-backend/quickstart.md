# Quickstart: validar o módulo de notícias

```bash
dotnet test backend/Abipesca.sln          # inclui os testes obrigatórios da skill dotnet-news
```

Roteiro manual (API local ou Docker; token de um usuário com papel `editor`):

1. `POST /news/categories {title:"Pesca"}` e `POST /news/articles` com tags novas → 201, status Draft,
   slug gerado, autor = usuário do token.
2. `POST /news/articles/{id}/publish` → Published; `GET /news/{slug}` anônimo → 200.
3. `PUT` com `roles:["editor"]` → anônimo recebe 404 no slug e não vê na lista; token editor vê.
4. `publish` com `publishedAt` daqui a 2 min → Scheduled; em até 1 min após a hora aparece em `/news`.
5. Conteúdo com `<script>` e `onclick` → gravado sem eles.
6. `POST /news/images?usage=cover` com PNG válido → `{key,url}`; com `.exe` renomeado → 400.
7. Usuário sem `editor` e sem admin → 403 em qualquer rota admin.
8. Tabelas `articles`/`categories`/`tags` do NNews inalteradas.
