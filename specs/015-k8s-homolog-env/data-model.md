# Data Model: Homologação

Sem mudança de schema. Recursos do ambiente:

| Recurso | Nome |
|---|---|
| Namespace | `abipesca-homolog` |
| Deployments / Services | `abipesca-api` (8080), `abipesca-app` (80), `abipesca-backoffice` (80) |
| ConfigMap | `abipesca-api-env` (`ASPNETCORE_ENVIRONMENT=Homolog`, `ASPNETCORE_URLS`) |
| Secrets (criados pela pipeline) | `abipesca-api-secrets`, `ghcr-pull` |
| Ingress | `abipesca` (hosts app/backoffice/api.abipesca.v7x.site) |
| ServiceAccount | `abipesca-homolog-deployer` (Role só no namespace) |
| Imagens | `ghcr.io/emaginebr/abipesca-{api,app,backoffice}:sha-<commit>` |
| GitHub environment | `homolog` |
| Banco | PostgreSQL gerenciado DigitalOcean (externo ao cluster) |
