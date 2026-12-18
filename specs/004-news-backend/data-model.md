# Data Model: Notícias

Modelo, índices, enums e máquina de estados: `.claude/skills/dotnet-news/references/modelo-de-dados.md`,
**sem alterações**. Ajustes do Abipesca:

- `news_articles.author_id` → FK `app_users(user_id)` `ON DELETE RESTRICT`.
- Datas `timestamp without time zone` em UTC pelo `UtcDateTimeConverter` existente.
- Migração EF `AddNews`: cria as 5 tabelas `news_*` e insere o papel `editor` em `app_roles`
  (`ON CONFLICT (slug) DO NOTHING`). Nenhuma tabela do NNews é lida ou alterada.
- Rollback: `Down()` remove as tabelas `news_*`; o papel `editor` é mantido (pode já estar atribuído).
