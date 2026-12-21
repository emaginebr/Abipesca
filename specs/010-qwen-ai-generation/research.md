# Research: Geração por IA (Qwen)

## 1. Protocolo do provedor

- **Decision**: chamar o Qwen pelo modo compatível com OpenAI (Alibaba Model Studio / DashScope):
  `POST {BaseUrl}/chat/completions` com `response_format: {"type":"json_object"}` para texto e
  `POST {ImageBaseUrl}/images/generations` para imagem. Autenticação `Authorization: Bearer {ApiKey}`.
- **Rationale**: o usuário pediu "qwen compatível com a OpenAI"; o formato é estável e trocável por
  outro provedor compatível só por configuração.
- **Notas**: o host do endpoint de imagem compatível é específico do workspace
  (`{WorkspaceId}.<região>.maas.aliyuncs.com/compatible-mode/v1`); o de chat é o público
  (`https://dashscope-intl.aliyuncs.com/compatible-mode/v1`). Por isso `ImageBaseUrl` é separado
  (vazio = usa `BaseUrl`). O modo de imagem é síncrono e devolve **URL** (`b64_json` é ignorado); o
  cliente aceita os dois formatos (`data[0].url` → download; `data[0].b64_json` → decode).
- **Alternatives**: SDK `OpenAI` NuGet (dependência nova só para 2 chamadas — rejeitado); API nativa
  assíncrona da DashScope (exige polling de task — rejeitado, o compatível basta).

## 2. Modelos padrão

- **Decision**: `TextModel = qwen-plus`, `ImageModel = qwen-image` (ambos configuráveis).
- **Rationale**: bom custo/qualidade para texto em português; `qwen-image` é o modelo de imagem do
  modo compatível.

## 3. Saída estruturada do artigo

- **Decision**: prompt de sistema pede JSON `{ title, summary, content, categoryId, tags[] }` com
  `content` em HTML simples (`p`, `h2`, `h3`, `ul`, `ol`, `li`, `strong`, `em`, `blockquote`), em
  português, e recebe a lista de editorias (`id`, `title`). A resposta é desserializada com
  tolerância (remove cercas ```json, ignora campos extras); JSON inválido → falha registrada e 502→503
  amigável.
- **Rationale**: a saída vira `ArticleInsertInfo` e passa por `IArticleService.InsertAsync`, que já
  valida, sanitiza o HTML, gera slug e cria tags (FR-002, FR-007). Antes disso o serviço de IA corta
  título/resumo aos limites do validador e limita as tags a 10, para não falhar por excesso.
- **Editoria inválida (FR-003)**: não existe "editoria padrão" no módulo; usa-se a **primeira
  editoria da lista** (mesma ordem da árvore) e devolve-se um aviso. Sem nenhuma editoria → 400
  "Cadastre uma editoria antes de gerar notícias".

## 4. Capa junto do rascunho (FR-005)

- **Decision**: gerar a imagem **antes** de inserir o artigo; se falhar, segue sem capa e devolve
  aviso. O pedido da imagem usa o título gerado. Conta na cota de imagem.

## 5. Revisão (FR-006)

- **Decision**: `POST /ai/articles/{id}/review` devolve `{ title, summary, content }` sanitizado, sem
  gravar. O backoffice mostra atual × proposta; "Aceitar" aplica ao formulário e o editor salva pelo
  fluxo normal (que valida de novo). Nenhuma entidade nova para a proposta.

## 6. Limite diário e auditoria (FR-009, FR-012)

- **Decision**: tabela `ai_generations` (uma linha por chamada, sucesso ou falha). Cota = linhas do
  usuário desde 00:00 UTC do dia, por tipo (texto = artigo + revisão; imagem). Falhas também contam
  (evita abuso por pedidos que falham caro).
- **Rationale**: o rate limiter em memória do ASP.NET não persiste nem é diário; a tabela já é exigida
  para auditoria.
- **Concorrência**: verificação-então-insere pode exceder a cota em 1 com cliques simultâneos —
  aceitável (limite de custo, não de segurança); o botão fica desabilitado durante a geração.
- **Resposta**: 429 com mensagem "Limite diário de gerações atingido." (nova `TooManyRequestsException`).

## 7. Erros e tempo máximo

- **Decision**: timeouts por chamada com `CancellationTokenSource` (60 s texto, 120 s imagem);
  `HttpClient.Timeout` maior que ambos. Falha/timeout/HTTP ≠ 2xx do provedor → `ServiceUnavailableException`
  (503) com mensagem amigável; detalhe só no log (sem a chave, sem o corpo inteiro).
- **nginx**: `proxy_read_timeout` padrão é 60 s → aumentar para 180 s em `/api/abipesca/` do
  backoffice (imagem pode passar de 60 s).

## 8. Imagem gerada → S3

- **Decision**: baixar a imagem (URL do provedor, só `https`, limite de 10 MB) e passar por
  `INewsImageService.UploadAsync(stream, contentType, "ia.png", usage)`, que confere tipo/assinatura e
  grava em `news/` no S3. Reuso total; imagem fica estável (URL do provedor expira).
