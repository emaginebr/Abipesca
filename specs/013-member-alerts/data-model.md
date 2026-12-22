# Data Model: Alertas para associados

Migração EF nova (`AddAlerts`), tabelas em snake_case como o restante do backend.

## alerts

| Coluna | Tipo | Regras |
|---|---|---|
| `alert_id` | bigserial PK | |
| `kind` | int | `AlertKind`: Standalone=1 (Avulso), Article=2 (Notícia), External=3 (Externo) |
| `source` | int | `AlertSource`: Manual=1, Article=2 (criado pelo cadastro da notícia) |
| `message` | varchar(140) | obrigatório, trim, 1 frase (sem quebra de linha) |
| `icon` | varchar(32) | uma das chaves de ícone (research D6) |
| `color` | varchar(16) | uma das chaves de cor (research D6) |
| `article_id` | bigint null FK → `news_articles` ON DELETE CASCADE | obrigatório se `kind=Article`; nulo nos outros |
| `external_url` | varchar(2048) null | obrigatório se `kind=External`: URL absoluta `https://`; nulo nos outros |
| `status` | int | `AlertStatus`: Pending=1, Published=2 |
| `published_at` | timestamptz null | preenchido ao publicar |
| `push_sent_at` | timestamptz null | marcado uma única vez quando o envio é reivindicado |
| `author_id` | bigint FK → `app_users` | quem criou |
| `created_at` / `updated_at` | timestamptz | |

Índices: `(status, published_at desc)`; `(push_sent_at) WHERE status = 2 AND push_sent_at IS NULL`;
**único parcial** `(article_id) WHERE source = 2` (no máximo um alerta automático por notícia).

Transições: Manual → criado já `Published` (`published_at = agora`). Article-source → `Pending` até a
notícia estar publicada e vencida; o worker passa a `Published`. Editar não muda `published_at` nem
`push_sent_at` (FR-005: sem reenvio).

## push_subscriptions

| Coluna | Tipo | Regras |
|---|---|---|
| `push_subscription_id` | bigserial PK | |
| `user_id` | bigint FK → `app_users` ON DELETE CASCADE | |
| `endpoint` | varchar(2048) **único** | URL do serviço de push do navegador |
| `p256dh` | varchar(256) | chave pública do navegador |
| `auth` | varchar(64) | segredo de autenticação do navegador |
| `user_agent` | varchar(256) null | só diagnóstico |
| `created_at` / `last_success_at` | timestamptz | |

Registrar o mesmo `endpoint` de novo (outro usuário no mesmo aparelho) → upsert trocando o `user_id`.
Removida no logout, ao desativar no Perfil, ou quando o serviço de push responde 404/410.

## alert_reads

| Coluna | Tipo | Regras |
|---|---|---|
| `user_id` | bigint PK FK → `app_users` ON DELETE CASCADE | |
| `last_read_at` | timestamptz | "Marcar tudo como lido" grava agora |

Sem registro = nunca leu (todos os alertas dos últimos 90 dias contam como novos).
