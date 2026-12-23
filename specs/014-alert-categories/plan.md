# Implementation Plan: Categoria nos alertas e filtro por categoria no app

**Branch**: `014-alert-categories` | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

## Summary

O alerta ganha uma categoria opcional (FK para `news_categories`, `ON DELETE SET NULL`). O backoffice
escolhe a categoria no cadastro do alerta e na seção de alerta do formulário da notícia, mostra-a na
lista e filtra por ela. O feed do associado devolve `category {categoryId,title}`; o app Conecta mostra a
fileira de chips do protótipo ("Todos" + categorias presentes) filtrando no cliente, o rótulo da
categoria no item e um sino no cabeçalho do Feed com ponto de não lidos.

## Technical Context

- **Backend**: .NET 8 Clean Architecture, EF Core + PostgreSQL (migração `AddAlertCategory`),
  FluentValidation, xUnit + Moq. Sem pacotes novos.
- **Backoffice**: React 19 + Vite + TS + Tailwind; reaproveita o serviço de categorias de notícias.
- **App Conecta**: React + Vite PWA; filtro local sobre os alertas carregados (inclui cache offline); Vitest.
- **Escopo fora**: preferência de push por categoria, busca no servidor por categoria, lista própria de
  categorias de alerta, mobile legado.

## Constitution Check

- Sem submodules/dependências legadas ✅ · Mobile MAUI intocado ✅ · app e backoffice independentes ✅
- Agentes: `dotnet-developer` → `backend/`; `react-developer` → `backoffice/` e `app/` ✅
- Rotas do editor seguem a policy `NewsEditor`; feed exige login ✅ · `.env` inalterado ✅ · Commits `fix:` ✅
- Pós-design: sem violações; nada em Complexity Tracking.

## Design

Detalhes: [research.md](research.md), [data-model.md](data-model.md),
[contracts/alerts-api.md](contracts/alerts-api.md).

### Backend

- `Alert.CategoryId long?` + navegação `Category`; `AbipescaContext`: FK `category_id` →
  `news_categories.category_id` `OnDelete(SetNull)`, índice `ix_alerts_category_id`; migração.
- DTOs: `AlertInsertInfo.CategoryId`, `ArticleAlertInsertInfo.CategoryId`; `AlertInfo.Category`,
  `ArticleAlertInfo.CategoryId`, `MemberAlertInfo.Category` (`AlertCategoryRef {categoryId,title}`).
- `AlertService`: valida a categoria (`INewsCategoryRepository.ExistsAsync`, "Categoria não encontrada.")
  em insert/update/upsert do artigo; `SearchAsync(page,pageSize,categoryId)`; alertas criados pelo artigo
  aceitam troca de categoria pelo editor mesmo depois de publicados (só a categoria e o conteúdo mudam).
- Repositório inclui `Category` nas consultas de editor e feed; filtro opcional `categoryId` no editor.
- `GET /news/alerts?categoryId=` (opcional).

### Backoffice

- `AlertEditPage`: select "Categoria" (com "Sem categoria"), sugestão da categoria da notícia ao escolher
  a notícia (só se o editor não tiver mexido no campo); categoria na pré-visualização.
- `AlertListPage`: coluna/rótulo de categoria e select de filtro (`categoryId` na query).
- `ArticleEditPage`: select de categoria na seção do alerta, inicial = categoria da notícia.
- i18n pt/en.

### App Conecta

- Tipos: `MemberAlert.category?: {categoryId,title} | null`.
- `AlertsPage`: chips (função pura `buildCategoryChips(alerts)` testada), estado `selected`,
  lista filtrada, vazio "Nenhum alerta nesta categoria."; "Marcar tudo como lido" inalterado.
- `AlertItem`: rótulo da categoria em caixa alta na cor do alerta ao lado do ponto de novo.
- `AppHeader`: botão sino → `/alerts`, ponto quando `unreadCount > 0` (do `AlertsContext`).
- i18n pt/en.

## Project Structure

```
specs/014-alert-categories/{spec,plan,research,data-model,quickstart,tasks}.md, contracts/alerts-api.md
backend/Abipesca.{Domain/Alerts,DTO/Alerts,Infra/{Context,Repositories,Migrations},
                  Infra.Interfaces/Repositories,Application/Validators/Alerts,API/Controllers,Tests/Alerts}
backoffice/src/{types/alerts.ts,Services/alertService.ts,pages/alerts/*,components/alerts/AlertPreview.tsx,
                pages/news/ArticleEditPage.tsx,types/news.ts,i18n/locales/*}
app/src/{types/alerts.ts,pages/AlertsPage.tsx,components/alerts/AlertItem.tsx,components/AppHeader.tsx,
         utils/alertCategories.ts(+test),i18n/*}
CLAUDE.md
```

## Complexity Tracking

Nenhuma violação.
