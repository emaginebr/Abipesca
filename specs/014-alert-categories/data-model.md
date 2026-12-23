# Data Model: Categoria nos alertas

## alerts (alterada)

| Coluna | Tipo | Regra |
|---|---|---|
| `category_id` | bigint NULL | FK → `news_categories.category_id`, `ON DELETE SET NULL`; índice `ix_alerts_category_id` |

- Migração `AddAlertCategory`: só adiciona a coluna, a FK e o índice. Alertas existentes ficam com NULL.
- Validação: se informado, a categoria deve existir → 400 "Categoria não encontrada.".

## Entidades
- **Alert**: `CategoryId long?`, `Category Category?`.
- **Category** (news): inalterada.

## DTOs
- `AlertCategoryRef { categoryId: long, title: string }`
- `AlertInsertInfo.categoryId?: long` · `ArticleAlertInsertInfo.categoryId?: long`
- `AlertInfo.category: AlertCategoryRef | null` · `ArticleAlertInfo.categoryId: long | null`
- `MemberAlertInfo.category: AlertCategoryRef | null`
