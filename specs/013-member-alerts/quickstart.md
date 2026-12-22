# Quickstart: Alertas

## Preparação

1. Gerar o par VAPID uma vez (ex.: `npx web-push generate-vapid-keys`).
2. Chave pública em `backend/Abipesca.API/appsettings.json` → `Push:VapidPublicKey`; `Push:Subject`
   (`mailto:...`). Chave privada só no `.env`: `PUSH__VAPIDPRIVATEKEY=...`.
3. `docker compose up -d --build abipesca-api abipesca-backoffice abipesca-app`.

## Verificação

1. **US1** — Backoffice → Alertas → criar um Avulso, um de Notícia (notícia publicada) e um Externo.
   No app (`http://localhost:3001/app/alerts`): três itens, ícone/cor corretos, toques corretos.
2. **US2** — Na aba Alertas tocar "Ativar notificações" e permitir. Criar um alerta no backoffice →
   notificação em ≤ 1 min; tocar → destino correto. Perfil → desativar → não recebe mais.
3. **US3** — Nova notícia com "Criar alerta" marcado, agendada para daqui a 2 min → o alerta não aparece
   antes; aparece e notifica depois. Salvar a notícia de novo → não há segundo alerta.
4. **US4** — Contador na aba = não lidos; "Marcar tudo como lido" zera; reabrir mantém zerado.
5. **US5** — Editar texto de alerta → app atualiza, sem push; excluir → some do app.

Push exige HTTPS ou `localhost`: em Docker local use `http://localhost:3001` no Chrome/Edge.
