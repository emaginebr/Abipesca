# Research: Homologação no Kubernetes

## D1 — Estrutura dos manifestos
- **Decisão**: diretório próprio `deploy/k8s/abipesca-homolog` (não overlay), pois ainda não há produção
  no k8s. Quando produção vier, vira base + overlays.
- **Alternativa**: base `deploy/k8s/abipesca` + overlay (padrão avabot) — adiado: exigiria inventar produção agora.

## D2 — Roteamento
- **Decisão**: um Ingress com três regras de host. `app.` e `backoffice.` vão para o nginx de cada front,
  que já faz proxy de `/api/abipesca/` para o Service `abipesca-api:8080` (mesmo nome do compose). `api.`
  vai direto para a API (`/` → 8080, sem prefixo, como nas rotas do controller).
- **Motivo**: FR-003 (mesma origem, sem CORS, imagens iguais às locais).
- `proxy-read-timeout` 300 s no Ingress (geração com IA) e `proxy-body-size` 50m (uploads), alinhados ao nginx.

## D3 — Ambiente .NET
- **Decisão**: `ASPNETCORE_ENVIRONMENT=Homolog` + `appsettings.Homolog.json` (skill `dotnet-env`).
- **Efeito**: Swagger ligado (`!IsProduction()`), CORS desligado (`IsDevelopment()` só), forwarded headers já ativos.

## D4 — Banco
- **Decisão**: PostgreSQL gerenciado da DigitalOcean; connection string no secret
  `ABIPESCA_HOMOLOG_CONNECTION_STRING` (environment `homolog`). Migrations aplicadas pela API ao subir.
- **Pré-requisito do usuário**: criar o banco/usuário e incluir o cluster como trusted source (`sslmode=require`).

## D5 — Segredos e travas
- Obrigatórios: `KUBECONFIG`, `GHCR_PULL_USER`, `GHCR_PULL_TOKEN`, `ABIPESCA_HOMOLOG_CONNECTION_STRING`,
  `ABIPESCA_HOMOLOG_JWT_SECRET` (≥ 64 bytes, regra do projeto).
- Opcionais: `ABIPESCA_HOMOLOG_MAILERSEND_API_TOKEN`, `ABIPESCA_HOMOLOG_S3_ACCESS_KEY`,
  `ABIPESCA_HOMOLOG_S3_SECRET_KEY`, `ABIPESCA_HOMOLOG_AI_API_KEY`, `ABIPESCA_HOMOLOG_PUSH_VAPID_PRIVATE_KEY`.
- Trava: connection string e JWT de homologação ≠ `ABIPESCA_CONNECTION_STRING`/`ABIPESCA_JWT_SECRET`
  quando estes existirem (produção futura).

## D6 — Versão do app
- **Decisão**: a pipeline calcula `git describe --tags --abbrev=0 --match 'v[0-9]*'` (checkout com
  `fetch-depth: 0`) e passa `VITE_APP_VERSION` ao build do app.

## D7 — Arquivos e push
- S3 com pasta `abipesca-homolog` (mesmo bucket `emagine`); push desligado até haver par VAPID próprio
  de homologação (pública no `appsettings.Homolog.json`, privada no secret).

## D8 — Primeiro editor
- **Decisão**: cadastro pelo `POST /auth/register` (Swagger de homologação) + `UPDATE` de papel no banco,
  documentado no README. Sem seed automático de usuário (evita senha versionada).
