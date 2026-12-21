# Data Model

## AiGeneration (tabela `ai_generations`)

| Coluna | Tipo | Regra |
|---|---|---|
| `ai_generation_id` | bigint identity PK | |
| `user_id` | bigint NOT NULL | FK `app_users` (restrict) |
| `kind` | int NOT NULL | `AiGenerationKind`: Article=1, Image=2, Review=3 |
| `success` | boolean NOT NULL | |
| `article_id` | bigint NULL | notícia criada (Article) ou revisada (Review) |
| `image_key` | varchar(512) NULL | chave S3 da imagem gerada |
| `error` | varchar(500) NULL | mensagem curta da falha (nunca a chave) |
| `created_at` | timestamp with time zone NOT NULL | |

Índice: `ix_ai_generations_user_id_created_at (user_id, created_at)` — consulta da cota.

Sem prompt guardado (evita reter texto livre do editor; não é exigido pela spec).

## Cota

- Texto = `kind IN (Article, Review)`; Imagem = `kind = Image`.
- Janela: `created_at >= hoje 00:00 UTC`.
- Limites: `Ai:DailyTextLimit` (20), `Ai:DailyImageLimit` (20).

## Proposta de revisão (não persistida)

`{ title, summary, content }` — content já sanitizado.

## AiSettings (`Ai:*`)

| Chave | Padrão | Observação |
|---|---|---|
| `BaseUrl` | `https://dashscope-intl.aliyuncs.com/compatible-mode/v1` | chat |
| `ImageBaseUrl` | vazio (= BaseUrl) | host do workspace para imagens |
| `ApiKey` | vazio | **secret**; vazio = IA desligada |
| `TextModel` | `qwen-plus` | |
| `ImageModel` | `qwen-image` | |
| `DailyTextLimit` / `DailyImageLimit` | 20 / 20 | |
| `TextTimeoutSeconds` / `ImageTimeoutSeconds` | 60 / 120 | |
