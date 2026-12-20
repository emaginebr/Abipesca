# Data Model: Backoffice e App Conecta em containers independentes

Nenhuma entidade de dados é criada ou alterada. As "entidades" são os serviços do ambiente:

| Serviço | Porta local (host) | Serve | Encaminha | Depende de |
|---------|--------------------|-------|-----------|------------|
| `abipesca-backoffice` | `${BACKOFFICE_PORT:-80}` | `/backoffice/` (+ `/admin` → 301, `/` → 302) | `/api/abipesca/` → `abipesca-api:8080` | `abipesca-api` |
| `abipesca-app` | `${APP_PORT:-8081}` | `/app/` (+ `/` → 302) | `/api/abipesca/` → `abipesca-api:8080` | `abipesca-api` |
| `abipesca-api` | — (só rede interna) | API | — | `postgres` |
