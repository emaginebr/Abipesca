# Implementation Plan: Alertas para associados (avulso, notícia, externo) com Web Push

**Branch**: `013-member-alerts` | **Date**: 2026-12-22 | **Spec**: [spec.md](spec.md)

## Summary

Novo módulo de alertas no backend (`alerts`, `push_subscriptions`, `alert_reads`), cadastro no
backoffice (tela própria + opção "Criar alerta" no formulário da notícia), aba **Alertas** no app
Conecta (lista com ícone/cor, não lidos, marcar como lido) e notificações Web Push (VAPID) enviadas por
um worker em segundo plano, uma única vez por alerta, inclusive para alertas que aguardam a publicação
agendada da notícia.

## Technical Context

- **Backend**: .NET 8 Clean Architecture, EF Core + PostgreSQL (migração nova), FluentValidation,
  xUnit + Moq. Novo pacote `Lib.Net.Http.WebPush` (Infra). Worker `BackgroundService` no padrão do
  `ScheduledArticlesPublisher`.
- **Backoffice**: React 19 + Vite + TS + Tailwind; padrão types/service/context (skill `react-arch`),
  modais Radix, i18n pt/en, lucide-react.
- **App Conecta**: PWA `vite-plugin-pwa` (generateSW) + `importScripts` de `push-sw.js`; nova rota
  `/alerts` e aba no `BottomNav`; Vitest.
- **Config**: `Push:VapidPublicKey`, `Push:Subject`, `Alerts:WorkerIntervalSeconds` em appsettings;
  secret `PUSH__VAPIDPRIVATEKEY` no `.env` (regra: `.env` só com secrets). Sem a chave, push desligado.
- **Performance**: lista do app paginada (20) e limitada a 90 dias; envio com paralelismo limitado.

## Constitution Check

- Sem submodules/dependências legadas (NAuth/zTools/NNews/Bazzuca) ✅ — Web Push direto, sem terceiros.
- Agentes: `dotnet-developer` → `backend/`; `react-developer` → `backoffice/` e `app/`;
  `qa-developer` → testes; `devops-engineer` → compose/`.env.example` ✅
- Mobile MAUI legado intocado ✅ · app e backoffice não importam um do outro ✅
- Auth própria (`dotnet-auth`); editor = policy `NewsEditor`; rotas `me/*` exigem login ✅
- `.env` só com secrets ✅ · Commits `fix:` ✅
- Pós-design: sem violações; nenhuma entrada em Complexity Tracking.

## Design

Detalhes: [research.md](research.md) (D1–D8), [data-model.md](data-model.md),
[contracts/alerts-api.md](contracts/alerts-api.md).

### Backend

- **Domain** `Abipesca.Domain/Alerts/`: `Alert` (entidade + regras de tipo/destino), enums
  `AlertKind`/`AlertSource`/`AlertStatus`, `AlertIcons`/`AlertColors` (chaves válidas),
  `IAlertService`/`AlertService` (CRUD do editor, `UpsertForArticleAsync`, feed do associado, não lidos,
  marcar lido, `ReleaseDueAsync`, `DispatchPendingPushAsync`), `IPushSubscriptionService`.
- **DTO** `Abipesca.DTO/Alerts/`: `AlertInsertInfo`, `AlertInfo`, `MemberAlertInfo`, `MemberAlertPage`,
  `ArticleAlertInfo`, `PushSubscriptionInfo`, `PushSettings`, `AlertsSettings`; validators.
- **Infra**: `AlertRepository`, `PushSubscriptionRepository`, `AlertReadRepository`; DbSets e
  configuração no `AbipescaContext`; migração `AddAlerts`; `WebPushAppService` (VAPID, 404/410 → remove).
- **Application**: registros DI + `AlertsWorker` (libera pendentes e envia push).
- **API**: `NewsAlertsController` (`news/alerts`), `MeAlertsController` (`me/alerts`,
  `me/push-subscriptions`), `PushController` (`push/config`).
- **Notícia**: `ArticleInsertInfo.Alert` → `ArticleService` chama `UpsertForArticleAsync`;
  `ArticleInfo.Alert` preenchido.

### Backoffice

- Tipos/serviço/context `alerts`; páginas `AlertListPage` e `AlertEditPage` (tipo, mensagem com
  contador 140, `AlertIconColorPicker` com pré-visualização, seletor de notícia publicada ou URL);
  item "Alertas" no menu; seção "Criar alerta para esta notícia" no `ArticleEditPage` (mostra
  "Alerta enviado em …" quando publicado).

### App Conecta

- `alertService`, `AlertsContext` (lista, não lidos, marcar lido, cache offline), `AlertsPage`,
  `AlertItem` (ícone/cor, horário relativo, toque por tipo), aba "Alertas" com badge.
- `pushService` (suporte, permissão, assinar/cancelar com `/push/config`), `PushPrompt` (convite na aba,
  explicações iOS/sem suporte/negado), opção no Perfil; logout remove a inscrição.
- `public/push-sw.js` + `workbox.importScripts`.

## Project Structure

### Documentation

```
specs/013-member-alerts/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md, tasks.md
├── contracts/alerts-api.md
└── checklists/requirements.md
```

### Source Code

```
backend/
├── Abipesca.DTO/Alerts/*, Abipesca.DTO/Settings/{PushSettings,AlertsSettings}.cs
├── Abipesca.Domain/Alerts/{Alert.cs,AlertEnums.cs,AlertCatalog.cs,Services/*}
├── Abipesca.Infra.Interfaces/{Repository,AppServices}/* (alerts, push)
├── Abipesca.Infra/{Repositories,AppServices,Context,Migrations}/*
├── Abipesca.Application/{Startup.cs,Jobs/AlertsWorker.cs}
├── Abipesca.API/Controllers/{NewsAlertsController,MeAlertsController,PushController}.cs
└── Abipesca.Tests/Alerts/*
backoffice/src/{types/alerts.ts,Services/alertService.ts,Contexts/AlertsContext.tsx,
  components/alerts/*,pages/alerts/*,pages/news/ArticleEditPage.tsx,i18n/locales/*}
app/src/{Services/alertService.ts,Services/pushService.ts,Contexts/AlertsContext.tsx,
  components/alerts/*,pages/AlertsPage.tsx,components/BottomNav.tsx,routes.tsx,i18n/*}
app/public/push-sw.js, app/vite.config.ts
docker-compose.yml, .env.example, CLAUDE.md
```

## Complexity Tracking

Nenhuma violação.
