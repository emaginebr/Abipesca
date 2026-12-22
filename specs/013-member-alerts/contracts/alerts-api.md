# Contrato da API — Alertas

Base `/api/abipesca` (nginx). JSON camelCase. Erros no padrão existente (`400` validação, `404`, `409`).

## Editor (policy `NewsEditor`) — `news/alerts`

| Método | Rota | Corpo / Resposta |
|---|---|---|
| GET | `/news/alerts?page=&pageSize=` | `PagedResult<AlertInfo>` (mais recentes primeiro; inclui pendentes) |
| GET | `/news/alerts/{id}` | `AlertInfo` |
| POST | `/news/alerts` | `AlertInsertInfo` → `201 AlertInfo` (publicado na hora) |
| PUT | `/news/alerts/{id}` | `AlertInsertInfo` → `AlertInfo` (não reenvia push) |
| DELETE | `/news/alerts/{id}` | `204` |

```jsonc
// AlertInsertInfo
{ "kind": 1|2|3, "message": "até 140", "icon": "flag", "color": "yellow",
  "articleId": 12 /* kind=2, notícia publicada */, "externalUrl": "https://..." /* kind=3 */ }

// AlertInfo
{ "alertId": 1, "kind": 2, "source": 1, "message": "...", "icon": "flag", "color": "yellow",
  "articleId": 12, "articleTitle": "...", "articleSlug": "...", "externalUrl": null,
  "status": 2, "publishedAt": "2026-12-22T12:00:00Z", "pushSentAt": "...",
  "author": { "userId": 1, "name": "..." }, "createdAt": "...", "updatedAt": "..." }
```

Alertas com `source=2` (criados pela notícia) não mudam de `kind` nem de notícia pela edição.

## Notícia — alerta embutido

`ArticleInsertInfo`/`ArticleUpdateInfo` ganham `"alert": { "message", "icon", "color" } | null`.
`ArticleInfo` ganha `"alert": { "alertId", "message", "icon", "color", "status", "publishedAt" } | null`.

## Associado (usuário logado) — `me/alerts`

| Método | Rota | Resposta |
|---|---|---|
| GET | `/me/alerts?page=&pageSize=` | `{ items: MemberAlertInfo[], page, pageSize, total, unreadCount, lastReadAt }` (publicados, últimos 90 dias) |
| GET | `/me/alerts/unread-count` | `{ "unreadCount": 2 }` |
| POST | `/me/alerts/read` | `204` (marca tudo como lido = agora) |

```jsonc
// MemberAlertInfo
{ "alertId": 1, "kind": 2, "message": "...", "icon": "flag", "color": "yellow",
  "articleSlug": "slug-ou-null", "articleUnavailable": false, "externalUrl": null,
  "publishedAt": "...", "isNew": true }
```

## Push — `me/push-subscriptions` e configuração

| Método | Rota | Corpo / Resposta |
|---|---|---|
| GET | `/push/config` (anônimo) | `{ "enabled": true, "vapidPublicKey": "B..." }` |
| POST | `/me/push-subscriptions` | `{ endpoint, keys: { p256dh, auth } }` → `204` (upsert) |
| DELETE | `/me/push-subscriptions` | `{ endpoint }` → `204` (idempotente) |

## Payload da notificação (servidor → service worker)

```json
{ "title": "ABIPESCA", "body": "mensagem do alerta", "url": "/app/news/slug | /app/alerts | https://externo", "alertId": 1, "tag": "alert-1" }
```
