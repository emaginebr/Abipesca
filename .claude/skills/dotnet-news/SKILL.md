---
name: dotnet-news
description: Desenho completo de um sistema de notícias/blog em .NET 8 + React, agnóstico de projeto, extraído do NNews e corrigido. Artigos com slug, status (rascunho, revisão, agendado, publicado, arquivado) e publicação agendada; categorias em árvore; tags criadas na hora com merge; visibilidade por papel (sem papel = público); capa e imagens do conteúdo no S3 (skill dotnet-s3); editor rico com HTML sanitizado no servidor; busca, paginação, leitura pública por slug e painel admin. Usa dotnet-architecture, dotnet-auth, dotnet-s3, dotnet-fluent-validation, dotnet-test e as skills React. Use para planejar, implementar ou revisar um módulo de notícias, blog ou CMS de artigos.
allowed-tools: Read, Grep, Glob, Bash, Write, Edit, Task, Skill
user-invocable: true
---

# dotnet-news — desenho do sistema de notícias/blog

Esta skill descreve **o módulo de notícias inteiro**: modelo de dados, regras, estados, API, telas,
segurança e testes. Ela **não** repete as skills de base: camadas vêm da `dotnet-architecture`, login e
papéis da `dotnet-auth`, armazenamento de imagens da `dotnet-s3`, validação da
`dotnet-fluent-validation`, testes da `dotnet-test` e o frontend das skills React (`react-arch`,
`react-alert`, `react-modal`). Carregue cada uma antes da etapa correspondente.

O padrão foi extraído do **NNews** (CMS em produção: artigos, categorias, tags, papéis, imagens e
geração por IA) e generalizado. Os problemas encontrados nele estão corrigidos aqui e listados em
[Proibido](#proibido). Troque `{Project}` pelo nome do projeto.

## Entrada

`$ARGUMENTS` pode trazer o que implementar (ex.: "só o backend", "leitura pública", "revisar o módulo
existente"). Sem argumentos, implemente tudo na [ordem](#ordem-de-implementação). Leia antes a
constitution do projeto (`.specify/memory/constitution.md`) e o código existente: o que já existe tem
prioridade, e divergências viram pergunta.

## Princípios inegociáveis

1. **O módulo mora no backend do projeto.** Nada de serviço externo de CMS, nem de cliente para outra
   API de notícias. Instalação única: **sem multi-tenant** (nenhum identificador de organização em
   token, tabela, configuração ou requisição).
2. **Leitor anônimo só vê o que é público.** Público = `Published`, `published_at <= agora` e **sem
   papéis**. Artigo com papéis só aparece para quem tem pelo menos um deles. O filtro de visibilidade
   fica **num único lugar** (repositório/especificação), usado por todas as consultas públicas.
3. **HTML do conteúdo é sanitizado no servidor** ao gravar (lista de tags/atributos permitidos), venha
   do editor, de importação ou de IA. O frontend também sanitiza ao exibir.
4. **Imagens só pelo S3 do projeto** (skill `dotnet-s3`): tipo e tamanho validados, chave gerada pelo
   sistema, nunca base64 dentro do conteúdo.
5. **Autor vem da sessão**, nunca do corpo da requisição. Ações de escrita exigem papel de editor
   (política `NewsEditor`); administrador também pode.
6. **Slug é único no banco** (índice único), gerado no servidor, estável depois de publicado.
7. **Agendamento funciona sozinho**: um `BackgroundService` publica os artigos agendados vencidos.

## Arquitetura

Camadas da `dotnet-architecture`; armazenamento da `dotnet-s3`; autenticação da `dotnet-auth`.

```text
{Project}.DTO/News
├── ArticleDtos.cs     ArticleInfo, ArticleSummaryInfo, ArticleInsertInfo, ArticleUpdateInfo, ArticleQuery
├── CategoryDtos.cs    CategoryInfo, CategoryInsertInfo, CategoryUpdateInfo
├── TagDtos.cs         TagInfo, TagInsertInfo, TagUpdateInfo
└── PagedResult.cs     (reaproveite o do projeto, se existir)
{Project}.DTO/Settings/NewsSettings.cs        PageSize padrão/máximo, intervalo do agendador
{Project}.Domain
├── Models/Article.cs Category.cs Tag.cs ArticleTag.cs ArticleRole.cs
├── Enums/ArticleStatus.cs ContentType.cs
└── Services/ArticleService.cs CategoryService.cs TagService.cs SlugService.cs ContentSanitizer (interface)
{Project}.Infra.Interfaces
├── Repository/IArticleRepository.cs ICategoryRepository.cs ITagRepository.cs
└── AppServices/IHtmlSanitizerAppService.cs   (+ IS3AppService da dotnet-s3)
{Project}.Infra
├── Context/Configurations/*.cs   tabelas, índices únicos, FKs
├── Repository/*.cs                filtro de visibilidade centralizado
├── AppServices/HtmlSanitizerAppService.cs (pacote HtmlSanitizer)
└── Migrations/
{Project}.Application
├── Startup (registro, política NewsEditor, NewsSettings validado)
└── Jobs/ScheduledArticlesPublisher.cs  (BackgroundService)
{Project}.API/Controllers
├── NewsArticlesController.cs  NewsCategoriesController.cs  NewsTagsController.cs  NewsImagesController.cs  (admin)
└── PublicNewsController.cs    (leitura pública, anônima)
frontend/src
├── types/news.ts  Services/newsService.ts  Contexts/NewsContext.tsx  hooks/useArticles.ts useCategories.ts useTags.ts
├── components/news/  ArticleEditor RichTextEditor MarkdownEditor ArticleViewer TagInput ImageUpload StatusBadge ...
└── pages/news/       admin: ArticleList ArticleEdit Categories Tags | público: NewsHome ArticlePage CategoryPage TagPage
```

## Mapa das referências

| Arquivo | Conteúdo |
|---|---|
| [references/modelo-de-dados.md](references/modelo-de-dados.md) | tabelas, colunas, índices, enums e máquina de estados do artigo |
| [references/regras.md](references/regras.md) | slugs, tags na hora, merge, categorias em árvore, visibilidade, agendamento, sanitização, imagens, busca |
| [references/api.md](references/api.md) | rotas admin e públicas, contratos JSON, paginação, erros |
| [references/frontend.md](references/frontend.md) | serviço/contexto/hooks, editor, upload, telas admin e públicas, i18n |
| [references/testes.md](references/testes.md) | testes unitários obrigatórios e roteiro manual |
| [references/ia-opcional.md](references/ia-opcional.md) | extensão opcional: gerar/revisar artigo com IA |

Leia a referência da etapa antes de implementá-la.

## Ordem de implementação

1. **Leitura**: constitution, solução, autenticação existente (claims e papéis), `PagedResult` e
   tratamento de erros do projeto. Se já houver módulo de notícias, vá para
   [Revisar um módulo existente](#revisar-um-módulo-existente).
2. **Pré-requisitos**: autenticação pela `dotnet-auth` (o módulo usa o id do usuário e os papéis das
   claims) e armazenamento pela `dotnet-s3` (`IS3AppService`). Se faltarem, implemente-os antes.
3. **Modelo de dados e migração** ([modelo-de-dados.md](references/modelo-de-dados.md)).
4. **Domínio**: modelos com métodos de transição, serviços, slug e sanitização
   ([regras.md](references/regras.md)).
5. **Repositórios** com o filtro de visibilidade único.
6. **Validação** dos DTOs de entrada (`dotnet-fluent-validation`).
7. **API** admin e pública ([api.md](references/api.md)); política `NewsEditor`.
8. **Agendador** `ScheduledArticlesPublisher`.
9. **Testes** do backend ([testes.md](references/testes.md)).
10. **Frontend** admin e leitura pública ([frontend.md](references/frontend.md)).
11. **Documentação** (`docs/NEWS.md` pelo agente `analyst`).

Distribuição entre agentes, quando o projeto usa os agentes padrão:

| Etapas | Agente | Skills que ele carrega |
|---|---|---|
| 2–8 | `dotnet-developer` | `dotnet-architecture`, `dotnet-auth`, `dotnet-s3`, `dotnet-fluent-validation`, `dotnet-env` |
| 9 | `qa-developer` (ou o próprio `dotnet-developer`) | `dotnet-test` (e `dotnet-test-api` para testes HTTP) |
| 10 | `react-developer` | `react-arch`, `react-alert`, `react-modal`, `frontend-design` |
| layout/visual | `ux-designer` | `ui-ux-pro-max`, `design-system` (entrega specs, não `.tsx`) |
| variáveis S3, compose, deploy | `devops-engineer` | `dotnet-env`, `k8s-deploy` ou `deploy-prod` |
| 11 | `analyst` | `doc-manager`, `mermaid-chart` |

Passe a cada agente esta skill (`dotnet-news`) e a referência da etapa dele. Backend e frontend podem
rodar em paralelo depois que [api.md](references/api.md) estiver fechado.

## Decisões padrão (mude só se o projeto pedir)

| Tema | Padrão |
|---|---|
| Status | `Draft=1`, `Review=2`, `Scheduled=3`, `Published=4`, `Archived=5` (sem valor 0) |
| Tipo de conteúdo | `Html=1` (editor rico) e `Markdown=2`; sem texto puro |
| Data de publicação | `published_at` separado de `created_at`/`updated_at`; agendado = `Scheduled` + `published_at` futuro |
| Slug do artigo | gerado do título, único, imutável depois da primeira publicação (editor pode mudar enquanto rascunho) |
| Papéis | slugs de papel do sistema de autenticação; sem papel = público |
| Escrita | política `NewsEditor` = papel `editor` **ou** administrador |
| Paginação | `page` 1-based, `pageSize` padrão 10, máximo 50 |
| Ordem | públicas por `published_at` desc; admin por `updated_at` desc |
| Busca | `ILIKE` em título e resumo (+ índice `pg_trgm` quando o volume pedir) |
| Imagens | jpeg/png/webp/gif, até 5 MB, validadas no módulo e gravadas via `IS3AppService.UploadAsync` (pasta `news`) |
| Exclusão | artigo: exclusão definitiva só de rascunho; publicado vai para `Archived` |
| Agendador | a cada 1 minuto |
| IA | fora do padrão; só com pedido explícito ([ia-opcional.md](references/ia-opcional.md)) |

## Revisar um módulo existente

Confira, nesta ordem, e corrija o que faltar:

1. Anônimo consegue ver artigo com papel, rascunho ou agendado futuro? (teste com papéis `null`)
2. O HTML é sanitizado no servidor antes de gravar? Há `dangerouslySetInnerHTML` sem DOMPurify?
3. O autor vem da sessão? A escrita exige papel, ou só login?
4. Slug do artigo e da tag têm índice único no banco?
5. Há algo que publique os agendados (job), ou o método existe mas nunca é chamado?
6. Uploads validam tipo e tamanho e usam chave gerada pelo sistema? Há imagem base64 no conteúdo?
7. Os valores do enum de status batem entre banco, DTO, validação e frontend?
8. Há N+1 ao gravar tags ou ao listar artigos com categoria/tags?

## Proibido

- Multi-tenant, cabeçalho `X-Tenant-Id`, banco por cliente ou segredo de JWT por cliente.
- Depender de NAuth, zTools, NNews ou qualquer serviço externo para slug, arquivo ou autenticação.
- Confiar em `authorId`, `status` de publicação imediata sem permissão, ou slug vindos do cliente sem
  passar pelas regras do servidor.
- Gravar ou exibir HTML sem sanitizar; `escapeValue: false` com texto do usuário no i18n.
- Imagem base64 dentro do conteúdo; upload sem validação de tipo/tamanho; nome de arquivo do cliente
  na chave.
- Filtro de visibilidade duplicado em cada consulta, ou que ignore o caso "sem papéis".
- `.GetAwaiter().GetResult()`, `console.log` de headers/tokens, recriar o cliente HTTP a cada render.
- Enum de status com valores diferentes entre camadas, ou valor 0 como padrão de coluna.

## Checklist final

- [ ] Tabelas com índices únicos (slug de artigo, slug de tag, título de categoria por pai) e FKs corretas
- [ ] Máquina de estados aplicada também em criar/editar (não só em métodos soltos)
- [ ] Filtro de visibilidade único; anônimo só vê público; testes de papéis `null`, vazio e com papel
- [ ] HTML sanitizado no servidor e no cliente; Markdown renderizado sem HTML bruto
- [ ] Capa e imagens do conteúdo via `dotnet-s3`; editor envia imagem ao servidor em vez de base64
- [ ] Autor da sessão; escrita exige `NewsEditor`; leitura pública anônima
- [ ] Agendador publicando vencidos; idempotente
- [ ] Tags na hora sem N+1; merge de tags; categoria sem ciclo e sem exclusão com filhos/artigos
- [ ] Paginação com teto; busca; leitura por slug
- [ ] Frontend admin (lista com filtros, edição, categorias, tags) e público (home, artigo, categoria, tag)
- [ ] Testes do domínio, visibilidade e sanitização verdes
