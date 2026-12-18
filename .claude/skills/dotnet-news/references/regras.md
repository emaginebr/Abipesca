# Regras de negócio

## Slugs

- Um `SlugService` local (sem serviço externo): minúsculas, remove acentos
  (`string.Normalize(FormD)` + remover `NonSpacingMark`), troca o que não for `[a-z0-9]` por `-`, junta
  hifens repetidos, corta nas bordas e no tamanho máximo da coluna.
- Unicidade: busque **de uma vez** os slugs existentes com o mesmo prefixo
  (`slug = x OR slug LIKE 'x-%'`) e escolha o próximo sufixo `-2`, `-3`... O índice único é a garantia
  final; em violação de unicidade por concorrência, tente de novo uma vez.
- Artigo: o editor pode enviar um slug desejado enquanto o artigo nunca foi publicado; o servidor o
  normaliza. Depois da primeira publicação, o slug não muda.

## Tags

- Entrada do artigo: lista de títulos (`tags: string[]`), não string separada por vírgula.
- Normalize (trim, remove vazios, deduplica sem diferenciar maiúsculas/acentos), limite de 10 por artigo.
- Resolva tudo em **uma consulta** (`WHERE slug IN (...)`), crie as que faltam em lote e substitua os
  vínculos do artigo (sem N+1).
- Merge (`origem → destino`): move os vínculos que ainda não existem no destino, apaga a origem, numa
  transação.
- Tag sem artigo pode ser apagada; com artigos, apagar remove os vínculos (cascade) — a UI confirma.

## Categorias

- Árvore com `parent_id`. Ao definir o pai, suba a cadeia de ancestrais e recuse se encontrar a própria
  categoria (impede ciclo em qualquer profundidade). Profundidade máxima: 3 níveis.
- Não excluir categoria com subcategorias ou artigos (409 com mensagem clara).
- Leitura pública só lista categorias com pelo menos um artigo visível ao leitor; `articleCount` conta
  só os visíveis.

## Visibilidade (um único lugar)

```csharp
// IQueryable<Article> VisibleTo(this IQueryable<Article> q, IReadOnlyCollection<string>? roles, DateTime now)
q.Where(a => a.Status == ArticleStatus.Published && a.PublishedAt <= now)
 .Where(a => !a.Roles.Any() || (roles != null && roles.Count > 0 && a.Roles.Any(r => roles.Contains(r.RoleSlug))));
```

- Anônimo → `roles = null` → só artigos sem papéis. Este é o caso que o NNews errava.
- Usuário logado → papéis das claims (`ClaimTypes.Role`).
- Administrador e editor, nas **rotas admin**, veem tudo; nas **rotas públicas**, seguem a regra acima
  (o que o leitor vê é o que o editor confere).
- Toda consulta pública (lista, por categoria, por tag, busca, por slug, contagens) usa `VisibleTo`.
  Artigo não visível por slug responde **404**, nunca 403 (não revela existência).

## Agendamento

`ScheduledArticlesPublisher : BackgroundService`, a cada `NewsSettings.SchedulerIntervalSeconds`
(padrão 60):

```sql
UPDATE news_articles SET status = 4, updated_at = now()
WHERE status = 3 AND published_at <= now();
```

Idempotente (rodar duas vezes não muda nada), uma instrução só (`ExecuteUpdateAsync`), log da quantidade
publicada, exceções logadas sem derrubar o host. Com várias réplicas, a instrução continua segura.

## Sanitização do conteúdo

- `IHtmlSanitizerAppService` (Infra) com o pacote **HtmlSanitizer** (Ganss.Xss), configurado com lista
  permitida: `p br h2 h3 h4 strong em u s blockquote code pre ul ol li a img figure figcaption table
  thead tbody tr th td hr span`; atributos `href`, `src`, `alt`, `title`, `class` (só classes do
  editor), `target`, `rel`; esquemas `http`, `https`, `mailto`.
- `img src` só do domínio público do S3 do projeto (`S3:PublicBaseUrl`/`ServiceUrl`); demais são
  removidos.
- Links externos recebem `rel="noopener noreferrer nofollow"`.
- Markdown é gravado como texto; ao exibir, renderize sem HTML bruto (no React, `react-markdown` sem
  `rehype-raw`). Se o projeto renderizar Markdown no servidor, sanitize a saída.
- `summary` é texto puro (remova tags).

## Imagens

- `POST /news/images` (editor): `multipart/form-data` campo `file`. O módulo valida **antes** de
  enviar: tipo por content type **e** assinatura dos primeiros bytes (jpeg/png/webp/gif) e tamanho
  (1 byte a 5 MB). Depois chama `IS3AppService.UploadAsync(stream, file.FileName, contentType,
  subFolder: "news")` da `dotnet-s3`, que gera a chave (`{guid}.{ext}`) sem usar o nome do cliente.
  Resposta: `{ key, url }` (`url` de `GetUrlAsync`). Se o projeto já tiver um método de upload de
  imagem com essas validações, reaproveite-o.
- Capa: o artigo guarda `coverImageKey`; a leitura devolve `coverImageUrl`.
- Imagens do conteúdo: o editor faz upload e insere a `url`. Nunca base64.
- Sem armazenamento configurado (bucket vazio), o endpoint responde 503 com mensagem e a UI esconde o
  upload.
- Limpeza de imagens órfãs: fora do padrão (anote como melhoria futura).

## Busca e paginação

- `q` (mín. 2 caracteres) em `title` e `summary` com `EF.Functions.ILike` e `%` escapado.
- Paginação com teto de `pageSize` (50). `PagedResult<T>`: `items, page, pageSize, totalCount,
  totalPages, hasPrevious, hasNext`.
- Filtros combináveis na lista admin: `status`, `categoryId`, `tag`, `authorId`, `q`. Nas públicas:
  `category` (slug), `tag` (slug), `q`.
- Listas usam projeção para `ArticleSummaryInfo` (sem `content`) e carregam categoria e tags com
  `Include`/projeção numa consulta só.
