# Contrato HTTP — Notícias

Base pública: `/api/abipesca` (nginx remove o prefixo; o backend recebe `/news/...`).

O contrato completo (rotas admin e públicas, DTOs camelCase, validação, códigos de erro) é o de
`.claude/skills/dotnet-news/references/api.md`, **sem alterações**, com estes ajustes do Abipesca:

| Ponto | Valor no Abipesca |
|---|---|
| Política de escrita | `NewsEditor` = papel `editor` **ou** `isAdmin == "true"` |
| Papéis aceitos em `roles` | slugs existentes em `app_roles` |
| `author` | `{ userId, name }` de `app_users` |
| Upload | `POST /news/images?usage=cover|content` (multipart `file`) → `{ key, url }` |
| Upload `usage=content` sem `S3:PublicBaseUrl` | 503 `{ sucesso:false, mensagem }` |
| Sem S3 configurado | 503 em `/news/images`; demais rotas normais |
| Corpo de erro | `{ sucesso, mensagem, erros }` (padrão do backend) |
