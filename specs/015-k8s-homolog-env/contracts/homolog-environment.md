# Contrato — ambiente de homologação

## Endereços
| URL | Destino |
|---|---|
| `https://app.abipesca.v7x.site/` → `/app/` | app Conecta; API em `/api/abipesca/*` (proxy do nginx do app) |
| `https://backoffice.abipesca.v7x.site/` → `/backoffice/` | backoffice; API em `/api/abipesca/*` |
| `https://api.abipesca.v7x.site/health` | API direta (`/health`, `/auth/*`, `/news/*`, `/swagger`) |

## Pipeline `Deploy Homolog` (workflow_dispatch)
- Inputs: `ref` (padrão `main`), `skip_tests` (bool).
- Jobs: `test` → `images` (‖ `manifests`) → `deploy` (environment `homolog`).

## Mapeamento de secrets → API (Secret `abipesca-api-secrets`)
| GitHub (environment `homolog`) | Chave no cluster | Obrigatório |
|---|---|---|
| `ABIPESCA_HOMOLOG_CONNECTION_STRING` | `ConnectionStrings__Default` | sim |
| `ABIPESCA_HOMOLOG_JWT_SECRET` | `Jwt__Secret` | sim (≥ 64) |
| `ABIPESCA_HOMOLOG_MAILERSEND_API_TOKEN` | `MailerSend__ApiKey` | não |
| `ABIPESCA_HOMOLOG_S3_ACCESS_KEY` / `_S3_SECRET_KEY` | `S3__AccessKey` / `S3__SecretKey` | não (par) |
| `ABIPESCA_HOMOLOG_AI_API_KEY` | `Ai__ApiKey` | não |
| `ABIPESCA_HOMOLOG_PUSH_VAPID_PRIVATE_KEY` | `Push__VapidPrivateKey` | não |
| `KUBECONFIG`, `GHCR_PULL_USER`, `GHCR_PULL_TOKEN` | (acesso ao cluster / `ghcr-pull`) | sim |
