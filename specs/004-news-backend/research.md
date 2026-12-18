# Research: Notícias no backend próprio

A fonte de verdade do desenho é a skill `dotnet-news` (`.claude/skills/dotnet-news/`). Aqui ficam só
as decisões específicas do Abipesca.

## R1 — Onde mora o módulo

- **Decision**: dentro da solução `backend/Abipesca.sln`, nas camadas existentes (DTO/News,
  Domain/Services, Infra/Repository, API/Controllers), sem projeto novo.
- **Rationale**: constitution (um backend próprio, Clean Architecture); a skill descreve as camadas.
- **Alternatives**: projeto `Abipesca.News` separado — complexidade sem ganho.

## R2 — Tabelas sem conflito com o NNews

- **Decision**: prefixo `news_` (`news_categories`, `news_articles`, `news_tags`,
  `news_article_tags`, `news_article_roles`), como na skill. As tabelas do NNews (`articles`,
  `categories`, `tags`, `article_tags`, `article_roles`) ficam intocadas (FR-009).
- **Rationale**: mesmo banco; nomes distintos evitam colisão e permitem remover o NNews depois.

## R3 — Papel de editor e política

- **Decision**: política `NewsEditor` = claim `ClaimTypes.Role == "editor"` **ou** `isAdmin == "true"`
  (o backend já emite ambas). Uma migração EF insere o papel `editor` em `app_roles` se não existir
  (`ON CONFLICT (slug) DO NOTHING`), para o administrador poder atribuí-lo (FR-010).
- **Alternatives**: papel novo de "admin de notícias" — desnecessário.

## R4 — Autor

- **Decision**: `author_id` FK → `app_users.user_id` (`ON DELETE RESTRICT`); valor de `GetUserId()`
  da sessão. O nome do autor vem do join com `app_users`.
- **Rationale**: ids de usuário do backend próprio; a skill exige autor da sessão.

## R5 — Datas

- **Decision**: reaproveitar o `UtcDateTimeConverter` já existente no `AbipescaContext` (colunas
  `timestamp without time zone` gravadas e lidas como UTC).

## R6 — Sanitização, slugs, busca, agendador

- **Decision**: como na skill — pacote `HtmlSanitizer` (Ganss.Xss) atrás de `IHtmlSanitizerAppService`;
  slug em ASCII kebab-case com sufixo numérico; busca `ILIKE` em título/resumo com `%`/`_` escapados;
  `ScheduledArticlesPublisher : BackgroundService` a cada `News:SchedulerIntervalSeconds` (padrão 30).
- **Imagens**: upload valida tipo + assinatura dos bytes + tamanho e chama o `UploadImageAsync` já
  existente do backend (mesmos limites) com o prefixo `news`. Sem S3 registrado → 503.
  - **Capa**: grava a **chave**; a URL é gerada na leitura (`GetUrlAsync`), funciona com URL pública
    ou pré-assinada.
  - **Imagens do conteúdo** ficam embutidas no HTML, então precisam de URL **estável**: exigem
    `S3:PublicBaseUrl`. Sem ele, o upload de imagem de conteúdo responde 503 com a explicação (a capa
    continua funcionando). O sanitizador só mantém `<img>` cujo `src` comece com `S3:PublicBaseUrl`.

## R7 — Fora do escopo

- Telas do painel (próxima feature), migração do NNews, geração por IA, tradução.
