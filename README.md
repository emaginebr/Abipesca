# Abipesca
Aplicativo completo da Abipesca

## Rodando localmente

Copie `.env.example` para `.env`, preencha os secrets e suba com Docker:

```bash
docker compose up -d --build                 # tudo
docker compose up -d --build abipesca-app    # só o app (sobe também postgres e API)
docker compose up -d --build abipesca-backoffice   # só o backoffice
```

| Front-end | Endereço local | Porta (`.env`) |
|-----------|----------------|----------------|
| Backoffice (painel) | http://localhost:3000/backoffice/ | `BACKOFFICE_PORT` (padrão 3000) |
| App ABIPESCA Conecta (PWA) | http://localhost:3001/app/ | `APP_PORT` (padrão 3001) |

Os dois são independentes: cada um encaminha `/api/abipesca` para a API e funciona com o outro parado.
Como as portas são diferentes, o login feito em um não vale no outro no ambiente local.
