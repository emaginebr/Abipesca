# API

JSON em camelCase (`[JsonPropertyName]`), erros no formato padrão do projeto (ex.:
`{ sucesso, mensagem, erros }`). Rotas sem tenant. Datas em ISO 8601 UTC.

## Admin (`[Authorize(Policy = "NewsEditor")]`)

| Método | Rota | Corpo | Resposta |
|---|---|---|---|
| GET | `/news/articles?status&categoryId&tag&authorId&q&page&pageSize` | — | `PagedResult<ArticleSummaryInfo>` |
| GET | `/news/articles/{id}` | — | `ArticleInfo` (qualquer status) |
| POST | `/news/articles` | `ArticleInsertInfo` | 201 `ArticleInfo` |
| PUT | `/news/articles/{id}` | `ArticleUpdateInfo` | `ArticleInfo` |
| POST | `/news/articles/{id}/publish` | `{ publishedAt? }` | `ArticleInfo` (Published ou Scheduled) |
| POST | `/news/articles/{id}/unpublish` · `/archive` · `/restore` · `/submit` · `/reject` | — | `ArticleInfo` |
| DELETE | `/news/articles/{id}` | — | 204 (só Draft/Review; senão 409) |
| GET | `/news/categories` | — | `CategoryInfo[]` (árvore plana com `parentId`, todas) |
| POST / PUT / DELETE | `/news/categories[/{id}]` | `CategoryInsertInfo`/`UpdateInfo` | `CategoryInfo` / 204; 409 se tiver filhos/artigos |
| GET | `/news/tags?q&page&pageSize` | — | `PagedResult<TagInfo>` |
| POST / PUT / DELETE | `/news/tags[/{id}]` | `TagInsertInfo`/`UpdateInfo` | `TagInfo` / 204 |
| POST | `/news/tags/{sourceId}/merge/{targetId}` | — | `TagInfo` (destino) |
| POST | `/news/images` | multipart `file` | `{ key, url }`; 400 tipo/tamanho; 503 sem armazenamento |

`submit` pode ser liberado a quem só escreve (papel `writer`, se o projeto tiver); `publish`,
`approve`, `archive` exigem `NewsEditor`.

## Pública (`[AllowAnonymous]`, aplica `VisibleTo` com os papéis do token, se houver)

| Método | Rota | Resposta |
|---|---|---|
| GET | `/news?category&tag&q&page&pageSize` | `PagedResult<ArticleSummaryInfo>` |
| GET | `/news/{slug}` | `ArticleInfo` ou 404 |
| GET | `/news/categories/tree` | `CategoryInfo[]` com `articleCount` visível |
| GET | `/news/tags/popular?take=20` | `TagInfo[]` com `articleCount` visível |

Cache HTTP curto nas públicas (ex.: `Cache-Control: public, max-age=60` só para anônimo).

## Contratos

```ts
ArticleSummaryInfo { articleId, slug, title, summary, coverImageUrl|null, status, publishedAt|null,
                     category: { categoryId, slug, title }, tags: { slug, title }[],
                     author: { userId, name } }
ArticleInfo        = ArticleSummaryInfo + { content, contentType, roles: string[], createdAt, updatedAt,
                     coverImageKey|null }
ArticleInsertInfo  { title, slug?, summary?, content, contentType, categoryId, coverImageKey?,
                     tags: string[], roles: string[] }          // status nasce Draft; autor = sessão
ArticleUpdateInfo  = ArticleInsertInfo                           // status muda só pelas ações
CategoryInfo       { categoryId, parentId|null, slug, title, sortOrder, articleCount }
CategoryInsertInfo { title, parentId?, sortOrder? }
TagInfo            { tagId, slug, title, articleCount }
TagInsertInfo      { title }
```

## Validação (`dotnet-fluent-validation`)

- Artigo: `title` 3–200; `summary` ≤ 400; `content` obrigatório; `contentType` no enum; `categoryId`
  existente; `tags` ≤ 10, cada uma 2–60; `roles` só slugs existentes no sistema de papéis;
  `publishedAt` futuro quando agendar.
- Categoria: `title` 2–120; `parentId` diferente do próprio id (o ciclo profundo é regra de domínio).
- Tag: `title` 2–60.
- Paginação: `page ≥ 1`, `1 ≤ pageSize ≤ 50`; `q` com 2–100 caracteres.

## Códigos

400 validação/transição inválida · 401 sem token nas rotas admin · 403 sem papel · 404 não encontrado
ou não visível · 409 conflito (slug, exclusão bloqueada) · 503 armazenamento desligado.
