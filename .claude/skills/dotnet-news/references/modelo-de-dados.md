# Modelo de dados

PostgreSQL via EF Core, tabelas e colunas em `snake_case`, chaves `bigint` identity. Datas gravadas
em **UTC** no tipo de data usado pelo projeto (se o projeto usa `timestamp without time zone`, use um
conversor que grava e lê como UTC). Nenhuma coluna de tenant/organização.

## Tabelas

### `news_categories`

| Coluna | Tipo | Regras |
|---|---|---|
| `category_id` | bigint PK | identity |
| `parent_id` | bigint null | FK → `news_categories`, `ON DELETE RESTRICT` |
| `title` | varchar(120) | obrigatório |
| `slug` | varchar(140) | obrigatório, **único** |
| `sort_order` | int | padrão 0 |
| `created_at`, `updated_at` | timestamp | UTC |

Índices: único `(slug)`; único `(parent_id, lower(title))` (títulos repetidos só em pais diferentes);
`(parent_id)`.

### `news_articles`

| Coluna | Tipo | Regras |
|---|---|---|
| `article_id` | bigint PK | identity |
| `category_id` | bigint | FK → `news_categories`, `ON DELETE RESTRICT` |
| `author_id` | bigint | FK → tabela de usuários do projeto (`dotnet-auth`), `ON DELETE RESTRICT` |
| `title` | varchar(200) | obrigatório |
| `slug` | varchar(220) | obrigatório, **único** |
| `summary` | varchar(400) null | resumo para listas e SEO; se vazio, derivado do conteúdo (texto puro, 300 caracteres) |
| `content` | text | já **sanitizado** |
| `content_type` | int | `ContentType` (sem 0) |
| `status` | int | `ArticleStatus` (sem 0), padrão `1` (Draft) |
| `cover_image_key` | varchar(512) null | chave no S3 (não a URL) |
| `published_at` | timestamp null | obrigatório quando `Scheduled`/`Published` |
| `created_at`, `updated_at` | timestamp | UTC |

Índices: único `(slug)`; `(status, published_at desc)`; `(category_id)`; `(author_id)`.
Guardar a **chave** da imagem e montar a URL na leitura (`IS3AppService.GetUrlAsync`) permite trocar
domínio/CDN sem migrar dados.

### `news_tags`

| Coluna | Tipo | Regras |
|---|---|---|
| `tag_id` | bigint PK | identity |
| `title` | varchar(60) | obrigatório |
| `slug` | varchar(80) | obrigatório, **único** |

### `news_article_tags`

PK `(article_id, tag_id)`; FK artigo `ON DELETE CASCADE`; FK tag `ON DELETE CASCADE`; índice `(tag_id)`.

### `news_article_roles`

PK `(article_id, role_slug)`; `role_slug varchar(80)`; FK artigo `ON DELETE CASCADE`. Só o slug do papel
(o nome vem do sistema de autenticação). Sem linhas = artigo público.

## Enums

```csharp
public enum ArticleStatus { Draft = 1, Review = 2, Scheduled = 3, Published = 4, Archived = 5 }
public enum ContentType { Html = 1, Markdown = 2 }
```

Os mesmos números no DTO, na validação e no `types/news.ts`. Nunca use 0 como valor válido nem como
padrão de coluna.

## Máquina de estados do artigo

```text
Draft ──submit──▶ Review ──approve──▶ (Published | Scheduled)
  ▲                 │
  └────reject───────┘
Draft ──publish(editor)──▶ Published         Draft ──schedule(data futura)──▶ Scheduled
Scheduled ──job (published_at <= agora)──▶ Published
Scheduled ──unschedule──▶ Draft
Published ──archive──▶ Archived ──restore──▶ Draft
Published ──unpublish──▶ Draft
```

Regras:

- Transições são **métodos do modelo** (`Publish(now)`, `Schedule(date, now)`, `Archive()`,
  `Unpublish()`, `SubmitForReview()`, `Reject()`), e criar/editar **passam por eles**. Uma transição
  inválida lança exceção de domínio (400).
- `Publish` sem `published_at` usa `now`; com data futura vira `Scheduled`.
- `Schedule` exige data > `now` (+ 1 minuto de folga).
- O slug é congelado na primeira vez que o artigo vira `Published`.
- Excluir: só `Draft`/`Review` são apagados de verdade; os demais devem ser arquivados.
