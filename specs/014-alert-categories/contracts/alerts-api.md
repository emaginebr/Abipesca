# Contrato — mudanças nas rotas de alertas (014)

Base `/api/abipesca`. Somente adições; nada muda de forma incompatível.

## Editor (`NewsEditor`)
- `GET /news/alerts?page=&pageSize=&categoryId=` — `categoryId` opcional filtra pela categoria.
- `POST /news/alerts`, `PUT /news/alerts/{id}` — corpo ganha `"categoryId": 3 | null`.
  - Categoria inexistente → **400** `"Categoria não encontrada."`.
- `AlertInfo` ganha `"category": {"categoryId": 3, "title": "Mercado"} | null`.

## Formulário da notícia
- `alert` do payload da notícia: `{message, icon, color, categoryId?}`.
- Resumo `alert` da notícia ganha `categoryId`.

## Associado
- `GET /me/alerts` — cada item ganha `"category": {"categoryId": 3, "title": "Mercado"} | null`.
