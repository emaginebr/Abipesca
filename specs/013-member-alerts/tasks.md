# Tasks: Alertas para associados com Web Push

**Input**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md),
[contracts/alerts-api.md](contracts/alerts-api.md)
**Tests**: unitários do backend (xUnit) para as regras críticas (validação, um alerta por notícia, envio
único, inscrição inválida) e Vitest no app para o mapeamento de destino/ícone.

## Phase 1: Setup

- [X] T001 Adicionar `Lib.Net.Http.WebPush` em `backend/Abipesca.Infra/Abipesca.Infra.csproj`
- [X] T002 [P] `PushSettings` (`VapidPublicKey`, `VapidPrivateKey`, `Subject`, `Enabled`) e `AlertsSettings` (`WorkerIntervalSeconds`) em `backend/Abipesca.DTO/Settings/`; seções `Push`/`Alerts` em `backend/Abipesca.API/appsettings.json`
- [X] T003 [P] `Push__VapidPrivateKey=${PUSH__VAPIDPRIVATEKEY}` em `docker-compose.yml` e `PUSH__VAPIDPRIVATEKEY=` comentado em `.env.example`

## Phase 2: Foundational (bloqueia todas as histórias)

- [X] T004 Entidade `Alert` + enums `AlertKind`/`AlertSource`/`AlertStatus` + catálogo `AlertCatalog` (12 ícones, 6 cores) em `backend/Abipesca.Domain/Alerts/`
- [X] T005 [P] Entidades `PushSubscription` e `AlertRead` em `backend/Abipesca.Domain/Alerts/`
- [X] T006 DTOs (`AlertInsertInfo`, `AlertInfo`, `MemberAlertInfo`, `MemberAlertPage`, `ArticleAlertInfo`, `PushSubscriptionInfo`, `PushConfigInfo`) em `backend/Abipesca.DTO/Alerts/AlertDtos.cs`
- [X] T007 Mapeamento EF (tabelas `alerts`, `push_subscriptions`, `alert_reads`, índices e único parcial) em `backend/Abipesca.Infra/Context/AbipescaContext.cs` + migração `AddAlerts`
- [X] T008 Interfaces e repositórios `IAlertRepository`, `IPushSubscriptionRepository`, `IAlertReadRepository` em `backend/Abipesca.Infra.Interfaces/Repository/` e `backend/Abipesca.Infra/Repositories/`

## Phase 3: US1 — Editor cria alerta, associado vê no app (P1) 🎯 MVP

- [X] T009 [US1] Validator `AlertInsertInfoValidator` (mensagem ≤140 sem quebra, ícone/cor do catálogo, destino por tipo, `https://`) em `backend/Abipesca.Domain/Alerts/`
- [X] T010 [US1] `IAlertService`/`AlertService`: criar (publicado na hora, notícia precisa estar publicada), obter, listar (editor) e feed do associado (90 dias, `VisibleTo` para a notícia, `articleUnavailable`) em `backend/Abipesca.Domain/Alerts/Services/`
- [X] T011 [US1] `NewsAlertsController` (`news/alerts`, policy `NewsEditor`) e `MeAlertsController` GET `me/alerts` em `backend/Abipesca.API/Controllers/`; DI em `backend/Abipesca.Application/Startup.cs`
- [X] T012 [P] [US1] Testes `AlertServiceTests` (validação por tipo, notícia não publicada recusada, feed com notícia indisponível) em `backend/Abipesca.Tests/Alerts/`
- [X] T013 [P] [US1] Backoffice: `types/alerts.ts`, `Services/alertService.ts`, `Contexts/AlertsContext.tsx` em `backoffice/src/`
- [X] T014 [US1] Backoffice: `components/alerts/AlertIconColorPicker.tsx` (+ pré-visualização) e `pages/alerts/AlertEditPage.tsx` (tipo, mensagem com contador, notícia publicada ou URL), rota e item de menu, i18n pt/en
- [X] T015 [P] [US1] App: `Services/alertService.ts`, `Contexts/AlertsContext.tsx`, `utils/alertVisuals.ts` (chave → ícone lucide/cor) em `app/src/`
- [X] T016 [US1] App: `pages/AlertsPage.tsx` + `components/alerts/AlertItem.tsx` (horário relativo, toque por tipo, aviso de notícia indisponível, vazio, offline), rota `/alerts` protegida, aba "Alertas" no `BottomNav`, i18n
- [X] T017 [P] [US1] Vitest do destino por tipo e do catálogo em `app/src/utils/alertVisuals.test.ts`

## Phase 4: US2 — Web Push (P2)

- [X] T018 [US2] `IWebPushAppService`/`WebPushAppService` (VAPID, payload JSON, 404/410 → `Gone`) em `backend/Abipesca.Infra.Interfaces/AppServices/` e `backend/Abipesca.Infra/AppServices/`
- [X] T019 [US2] `IPushSubscriptionService` (upsert por endpoint, remover) + `AlertService.DispatchPendingPushAsync` (reivindicação condicional `push_sent_at`, envio paralelo limitado, remove inscrições `Gone`, URL de destino) em `backend/Abipesca.Domain/Alerts/Services/`
- [X] T020 [US2] `AlertsWorker` (BackgroundService: `ReleaseDueAsync` + `DispatchPendingPushAsync`) em `backend/Abipesca.Application/Jobs/`; rotas `GET push/config`, `POST/DELETE me/push-subscriptions`
- [X] T021 [P] [US2] Testes: envio único, inscrição 410 removida, push desligado sem chave em `backend/Abipesca.Tests/Alerts/`
- [X] T022 [US2] App: `public/push-sw.js` (push + notificationclick) e `workbox.importScripts` em `app/vite.config.ts`
- [X] T023 [US2] App: `Services/pushService.ts`, `components/alerts/PushPrompt.tsx` (convite, iOS sem instalação, negado, sem suporte), opção no `ProfilePage`, remoção da inscrição no logout

## Phase 5: US3 — Alerta no cadastro da notícia (P2)

- [X] T024 [US3] `ArticleInsertInfo.Alert`/`ArticleInfo.Alert`; `AlertService.UpsertForArticleAsync` + `ReleaseDueAsync`; `ArticleService` chama o upsert em criar/editar e preenche `Alert`
- [X] T025 [P] [US3] Testes: rascunho não publica, publicação libera, segundo salvamento não duplica, desmarcar remove pendente
- [X] T026 [US3] Backoffice: seção "Criar alerta para esta notícia" no `pages/news/ArticleEditPage.tsx` (pré-preenche título, "Alerta enviado em …"), tipos e i18n

## Phase 6: US4 — Não lidos (P3)

- [X] T027 [US4] Backend: `unreadCount`/`isNew` no feed, `GET me/alerts/unread-count`, `POST me/alerts/read`
- [X] T028 [US4] App: badge na aba, indicador "novo", "Marcar tudo como lido"

## Phase 7: US5 — Gerenciar (P3)

- [X] T029 [US5] Backend: editar (sem reenvio; alerta de notícia mantém tipo/notícia) e excluir
- [X] T030 [US5] Backoffice: `pages/alerts/AlertListPage.tsx` (lista, editar, excluir com `ConfirmModal`)

## Phase 8: Polish

- [X] T031 [P] `CLAUDE.md` (módulo de alertas/push, secret `PUSH__VAPIDPRIVATEKEY`)
- [X] T032 `dotnet test`, `npm run build` (backoffice e app), `npm run test` (app)
- [X] T033 Docker: rebuild e roteiro do [quickstart.md](quickstart.md)

## Dependencies

Setup → Foundational → US1 → (US2 ‖ US3) → US4 → US5 → Polish. US2 e US3 dependem só da US1; o worker
(T020) serve a US2 e a liberação de pendentes da US3.

## Parallel

- Backend (T009–T012) em paralelo com Backoffice (T013–T014) e App (T015–T017) depois da Phase 2.
- US2 backend (T018–T021) ‖ US2 app (T022–T023).

## Implementation Strategy

MVP = Phases 1–3 (alertas visíveis no app sem push). Depois push, alerta pela notícia, não lidos e gestão.
