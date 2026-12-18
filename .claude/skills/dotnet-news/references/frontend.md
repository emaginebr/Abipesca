# Frontend (React + Vite + TypeScript + Tailwind)

Implementado **dentro do app** do projeto (não como biblioteca separada), seguindo a `react-arch`:
`types → Services → Contexts → hooks`. Toasts com a `react-alert` (sonner), confirmações com a
`react-modal`, visual com a `frontend-design`/specs do `ux-designer`. Sem multi-tenant, sem cabeçalho
`X-Tenant-Id`.

## Camada de dados

- `types/news.ts`: os contratos de [api.md](api.md) e os enums com **os mesmos números** do backend.
- `Services/newsService.ts`: um serviço por recurso ou um só com métodos agrupados; usa o cliente HTTP
  do projeto (`fetch` com o token do `useAuth()`), lendo o token **a cada chamada** (não recrie o
  cliente a cada render). Nunca logue headers.
- `Contexts/NewsContext.tsx` + `hooks/useArticles.ts`, `useCategories.ts`, `useTags.ts`: estado
  `{ data, loading, error }`, `lastQuery` para `refresh()` depois de salvar/excluir. Filtros
  **combináveis** num objeto de consulta (não uma cadeia "ou isto ou aquilo").
- Erros voltam para a página; a página decide o toast.

## Componentes

| Componente | Responsabilidade |
|---|---|
| `ArticleEditor` | formulário controlado: título, slug (editável só se nunca publicado), resumo, categoria (select em árvore), tipo de conteúdo, capa (`ImageUpload`), conteúdo, `TagInput`, visibilidade ("Todos" ou papéis); `onSave` retorna promise |
| `RichTextEditor` | `react-quill-new` com **handler de imagem** que faz upload em `/news/images` e insere a URL (nunca base64); toolbar enxuta (títulos, negrito/itálico, listas, link, imagem, citação, código) |
| `MarkdownEditor` | abas editar/visualizar com `react-markdown` + `remark-gfm`, sem HTML bruto |
| `ArticleViewer` | renderiza HTML com **DOMPurify** antes de `dangerouslySetInnerHTML`; Markdown com `react-markdown`; datas com o locale do app |
| `TagInput` | chips com autocomplete (`/news/tags?q=`), cria tag nova ao confirmar, limite 10 |
| `ImageUpload` | valida tipo/tamanho no cliente (mesmas regras do servidor), preview com `URL.createObjectURL`, envia e devolve `{ key, url }` |
| `StatusBadge` | cor e rótulo traduzido por status |
| `CategoryTreeSelect`, `TagMergeModal`, `ConfirmModal` | auxiliares |

## Telas admin (protegidas, só `NewsEditor`)

- **Artigos**: tabela com capa, título, categoria, status, data; filtros (status, categoria, tag, busca),
  paginação; ações por linha conforme o status (publicar, agendar, despublicar, arquivar, restaurar,
  excluir só rascunho).
- **Editar/Novo**: `ArticleEditor`; botões "Salvar rascunho", "Enviar para revisão", "Publicar agora",
  "Agendar" (com data/hora local convertida para UTC); prévia com `ArticleViewer`.
- **Categorias**: árvore com criar/editar/mover/excluir (mensagem do 409 quando bloqueado).
- **Tags**: lista com contagem, renomear, excluir (confirmação) e mesclar.

## Telas públicas (anônimas)

- **Home de notícias** `/noticias`: lista paginada, filtros por categoria/tag na URL, busca.
- **Artigo** `/noticias/:slug`: título, capa, autor, data, categoria, tags, conteúdo; 404 amigável.
- **Categoria** `/noticias/categoria/:slug` e **Tag** `/noticias/tag/:slug`.
- Metadados de SEO (`<title>`, `description` do `summary`, Open Graph com a capa) quando o app tiver
  suporte a head.

## i18n e estilo

- Todos os textos pelo i18next do app (pt-BR padrão); nada de locale fixo em datas; nunca interpolar
  texto do usuário com `escapeValue: false`.
- Tailwind com as cores do projeto e `dark:` em tudo; ícones `lucide-react`.
- Estados de carregando, vazio e erro em todas as listas.

## Dependências

`react-quill-new`, `react-markdown`, `remark-gfm`, `dompurify` (+ `@types/dompurify` se necessário).
Não traga dependências não usadas.
