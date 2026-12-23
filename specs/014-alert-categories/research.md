# Research: Categoria nos alertas

## D1 — Qual cadastro de categorias
- **Decisão**: reutilizar `news_categories` (mesma lista das notícias).
- **Motivo**: a spec pede "as categorias já cadastradas"; evita segundo cadastro/telas.
- **Alternativa**: tabela `alert_categories` própria — recusada (duplicação, sem pedido).

## D2 — Exclusão de categoria
- **Decisão**: FK `ON DELETE SET NULL`; `CategoryService.DeleteAsync` não muda (só bloqueia por filhos/notícias).
- **Motivo**: FR-007 — alertas não bloqueiam a exclusão e ficam sem categoria.

## D3 — Nome da categoria
- **Decisão**: sempre via join (navegação `Category`), nunca copiado no alerta.
- **Motivo**: renomear reflete na hora (edge case "Categoria renomeada").

## D4 — Filtro no app
- **Decisão**: filtro no cliente sobre os alertas carregados (feed de 90 dias, paginado de 20 com
  "carregar mais") e sobre o cache offline.
- **Motivo**: FR-014 (offline) e volume baixo; sem nova rota. Chips derivados dos alertas presentes.
- **Alternativa**: `?categoryId=` no `/me/alerts` — fica para quando o volume exigir.

## D5 — Categoria do alerta criado pela notícia
- **Decisão**: `ArticleAlertInsertInfo.categoryId` (opcional). O backoffice pré-preenche com a categoria
  da notícia; o backend aceita o valor enviado (null = sem categoria). Mudar a categoria da notícia
  depois não altera o alerta.
- **Motivo**: o editor pode trocar (FR-004) e a decisão fica explícita no formulário.

## D6 — Edição de alerta publicado
- **Decisão**: a categoria pode mudar em qualquer alerta (inclusive já publicado/enviado), sem reenviar push.
- **Motivo**: é só classificação no app; push já enviado não é afetado.

## D7 — Filtro do backoffice
- **Decisão**: `GET /news/alerts?categoryId=` filtra no servidor (lista paginada).
