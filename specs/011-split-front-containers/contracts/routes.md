# Contrato de rotas HTTP (ambiente local)

## Backoffice — `http://localhost:${BACKOFFICE_PORT:-80}`

| Requisição | Resposta |
|------------|----------|
| `GET /` | 302 → `/backoffice/` |
| `GET /backoffice` | 301 → `/backoffice/` |
| `GET /backoffice/...` | SPA (fallback `index.html`); `/backoffice/assets/*` com cache imutável |
| `GET /admin/x?y` | 301 → `/backoffice/x?y` |
| `* /api/abipesca/...` | encaminhado para `abipesca-api:8080/...` |
| `GET /app/...` | **404** (não entrega mais o app) |

## App — `http://localhost:${APP_PORT:-8081}`

| Requisição | Resposta |
|------------|----------|
| `GET /` | 302 → `/app/` |
| `GET /app` | 301 → `/app/` |
| `GET /app/...` | SPA (fallback `index.html`, `no-cache`); `/app/assets/*` imutável; `sw.js`, `registerSW.js`, `workbox-*.js`, `manifest.webmanifest` com `no-cache` |
| `* /api/abipesca/...` | encaminhado para `abipesca-api:8080/...` |

## Produção (inalterado)
O ingress roteia `/backoffice`, `/admin` → backoffice; `/app` → app; `/api/abipesca` → API.
