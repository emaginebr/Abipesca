# Contract: API de IA (`/api/abipesca/ai`)

Todas as rotas: `Authorization: Bearer`, policy `NewsEditor` (papel `editor` ou admin) → 401/403.
Erros no corpo padrão `{ sucesso: false, mensagem, erros }`.

| Status | Quando |
|---|---|
| 400 | pedido inválido (prompt vazio/longo, usage inválido, nenhuma editoria cadastrada) |
| 404 | notícia inexistente (revisão) |
| 429 | limite diário do tipo atingido |
| 502 | falha/timeout do provedor ou resposta inválida da IA |
| 503 | IA desligada (sem `Ai__ApiKey`) ou S3 desligado (imagem) |

## GET /ai/status

```json
{ "textEnabled": true, "imageEnabled": true, "textRemaining": 18, "imageRemaining": 20 }
```

## POST /ai/articles

```json
{ "prompt": "string (3..2000)", "withCover": false }
```

201 →

```json
{ "article": { /* ArticleInfo, status Draft */ }, "warnings": ["Editoria sugerida não existe; usada a editoria X."] }
```

## POST /ai/images

```json
{ "prompt": "string (3..1000)", "usage": "cover" | "content" }
```

200 → `{ "key": "abipesca/news/2026/12/....png", "url": "https://..." }` (mesmo formato de `POST /news/images`).

## POST /ai/articles/{articleId}/review

```json
{ "instructions": "string opcional (até 1000)" }
```

200 → `{ "title": "...", "summary": "...", "content": "<p>...</p>" }` — nada é gravado.
