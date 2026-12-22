# Research: Alertas para associados

## D1 — Envio de Web Push

- **Decision**: Web Push padrão (RFC 8030/8291) com chaves **VAPID**, pelo pacote NuGet
  `Lib.Net.Http.WebPush` (cliente `PushServiceClient`, criptografia aes128gcm). Encapsulado em
  `IWebPushAppService` (Infra.Interfaces) / `WebPushAppService` (Infra), como os demais app services.
- **Rationale**: funciona em Chrome/Edge/Firefox e Safari iOS 16.4+ sem serviço de terceiros (FCM,
  OneSignal) nem conta extra; o pacote é mantido e cobre a criptografia do payload.
- **Alternatives**: Firebase Cloud Messaging (conta Google, SDK no app, vendor lock-in); OneSignal
  (terceiro recebendo dados dos associados); implementar a criptografia à mão (risco sem ganho).
- **Config**: `Push:VapidPublicKey` e `Push:Subject` (`mailto:`) em appsettings (não são segredo);
  `Push:VapidPrivateKey` é **secret** → `.env` `PUSH__VAPIDPRIVATEKEY`. Sem chave privada o push fica
  desligado (alertas continuam aparecendo na lista), igual ao padrão do módulo de IA.

## D2 — Quando e como o push é enviado (sem bloquear o salvamento)

- **Decision**: padrão *outbox* com um único `BackgroundService` (`AlertsWorker`, intervalo
  `Alerts:WorkerIntervalSeconds`, padrão 10 s) que, a cada ciclo:
  1. **Libera alertas vinculados a notícia**: alertas `Pending` cuja notícia já está publicada e com
     `PublishedAt <= agora` passam a `Published` (`PublishedAt` = agora).
  2. **Envia push**: alertas `Published` com `PushSentAt == null` são reivindicados com update
     condicional (`PushSentAt = agora WHERE PushSentAt IS NULL`) e enviados a todas as inscrições.
- **Rationale**: o salvamento no backoffice só grava; o envio acontece fora da requisição. O update
  condicional garante **uma** notificação por alerta mesmo com mais de uma instância da API. Cobre
  tanto a publicação imediata quanto a agendada (`ScheduledArticlesPublisher` publica a notícia por
  bulk update, sem eventos — o worker observa o estado em vez de depender de hook).
- **Alternatives**: enviar dentro da requisição (atrasa o salvar, falha some); fila externa (infra nova
  sem necessidade); hook no `ArticleService` (não cobre o bulk update do agendador).
- **Latência**: ≤ intervalo do agendador de notícias (30 s) + intervalo do worker (10 s) → atende SC-002.

## D3 — Inscrições inválidas

- **Decision**: resposta 404/410 do serviço de push → inscrição apagada; outras falhas → log
  (sem o endpoint completo) e segue para as próximas. Envio em paralelo limitado (ex.: 8 simultâneos).
- **Rationale**: FR-015; uma falha não derruba o lote.

## D4 — Alerta criado pelo cadastro da notícia

- **Decision**: `ArticleInsertInfo`/`ArticleUpdateInfo` ganham `alert?: { message, icon, color }`.
  O `ArticleService` delega ao `IAlertService.UpsertForArticleAsync(articleId, info, authorId)`:
  cria/atualiza **o** alerta automático da notícia (`Source = Article`, índice único parcial em
  `article_id WHERE source = article`) enquanto ele estiver `Pending`; depois de publicado, ignora
  (FR-008). `alert = null` com alerta ainda `Pending` → remove o pendente (desmarcou a opção).
  `ArticleInfo` devolve `alert { message, icon, color, status, publishedAt }` para o formulário.
- **Rationale**: o formulário salva tudo de uma vez; a regra de "no máximo um" fica no banco + serviço.
- **Excluir notícia**: só rascunho/revisão podem ser excluídos, logo o alerta automático ainda está
  pendente → FK `ON DELETE CASCADE`. Alertas manuais do tipo Notícia só podem apontar para notícias
  publicadas, que não são excluíveis (só arquivadas).

## D5 — Notícia indisponível

- **Decision**: o feed do associado resolve a notícia com a regra única de visibilidade
  (`ArticleQueries.VisibleTo` com os papéis do leitor). Se não estiver visível, o item volta com
  `articleSlug = null` e `articleUnavailable = true`; o app mostra "Esta notícia não está mais
  disponível". A notificação usa o mesmo cálculo no momento do envio.

## D6 — Ícones e cores

- **Decision**: conjuntos fixos de **chaves** validadas no backend; cada front mapeia a chave para o
  ícone `lucide-react` e para a cor da paleta. Ícones (12): `trending-up`, `trending-down`, `flag`,
  `scale` (regulação), `calendar`, `alert-triangle`, `info`, `fish`, `ship`, `file-text`, `megaphone`,
  `bell`. Cores (6): `green`, `red`, `navy`, `blue`, `yellow`, `gray`.
- **Rationale**: o backend não guarda CSS nem SVG; renomear ícones no front não quebra dados.

## D7 — Service worker do app (push + clique)

- **Decision**: manter `generateSW` do `vite-plugin-pwa` e acrescentar `workbox.importScripts:
  ['push-sw.js']` com `app/public/push-sw.js` tratando `push` (mostra a notificação com título
  "ABIPESCA", corpo = mensagem, ícone do app, `data.url`) e `notificationclick` (foca uma janela do
  app e navega para `data.url`, ou abre uma nova; link externo abre direto).
- **Rationale**: mudança mínima no PWA existente (skill `react-pwa`); sem trocar para `injectManifest`.

## D8 — Leitura e logout

- **Decision**: tabela `alert_reads (user_id PK, last_read_at)`; não lidos = alertas publicados depois
  de `last_read_at` (nos últimos 90 dias). "Marcar tudo como lido" grava `agora`.
  No logout o app chama `DELETE /me/push-subscriptions` com o endpoint **antes** de limpar o token e
  chama `subscription.unsubscribe()`.
