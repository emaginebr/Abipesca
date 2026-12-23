# Implementation Plan: Ambiente de homologação no Kubernetes

**Branch**: `015-k8s-homolog-env` | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

## Summary

Novo ambiente `Homolog` (skill `dotnet-env`) publicado no cluster compartilhado `do-nyc2-emagine-k8s`
(skill `k8s-deploy`), namespace `abipesca-homolog`, atrás do Cloudflare Tunnel `emagine-k8s` e do
ingress-nginx. Três Deployments (api, app, backoffice) e três hosts: `app-abipesca.v7x.site`,
`backoffice-abipesca.v7x.site`, `api-abipesca.v7x.site`. Pipeline manual `Deploy Homolog`
(GHCR + kubectl com credencial restrita ao namespace). Banco no PostgreSQL gerenciado da
DigitalOcean via secret `ABIPESCA_HOMOLOG_CONNECTION_STRING`.

## Technical Context

- **Stack**: .NET 8 API (porta 8080, `/health`), dois front-ends nginx (porta 80) — sem mudança de código de app.
- **Infra**: Kustomize (`deploy/k8s/abipesca-homolog`), GHCR `ghcr.io/emaginebr/abipesca-{api,app,backoffice}`,
  GitHub Actions environment `homolog`, ServiceAccount `abipesca-homolog-deployer` (Role só no namespace).
- **Fora do escopo**: produção no k8s, alteração do ingress/cloudflared compartilhados, banco no cluster,
  troca de DNS (feita pelo usuário na Cloudflare, documentada), mobile legado.

## Constitution Check

- Sem submodules/dependências legadas ✅ · Mobile intocado ✅ · app e backoffice independentes ✅
- Agentes: `devops-engineer` → `deploy/k8s/`, workflow; `dotnet-developer` → `appsettings.Homolog.json` ✅
- `.env` só com secrets ✅ (homologação: secrets só no GitHub environment `homolog` e no Secret do cluster)
- Commits `fix:` ✅ · Pós-design: sem violações.

## Design

Detalhes em [research.md](research.md), [data-model.md](data-model.md) e
[contracts/homolog-environment.md](contracts/homolog-environment.md).

### Backend (`dotnet-env`)
- `backend/Abipesca.API/appsettings.Homolog.json`: logs Information, `App:FrontendUrl =
  https://backoffice-abipesca.v7x.site/backoffice`, connection/JWT vazios (vêm do Secret). `IsProduction()`
  é falso em Homolog → Swagger ligado (FR-010); CORS continua só em Development (fronts são mesma origem).
- S3/IA/Push herdados do `appsettings.json`; a pasta S3 de homologação é `abipesca-homolog` (não mistura
  arquivos com produção). Push só liga com `ABIPESCA_HOMOLOG_PUSH_VAPID_PRIVATE_KEY` + a pública de
  homologação em `appsettings.Homolog.json` (vazia até o par ser gerado).

### Front-ends
- nginx.conf de cada front: só `location = /healthz` (probe). O proxy `/api/abipesca/` já aponta para
  `abipesca-api:8080`, que no cluster é o nome do Service da API no mesmo namespace — sem mudança.
- App: `VITE_APP_VERSION` passado pela pipeline (tag mais próxima), já que o build no CI não tem o
  contexto `gitmeta`.

### Kubernetes (`k8s-deploy`)
- `deploy/k8s/abipesca-homolog/`: kustomization, api-configmap (`ASPNETCORE_ENVIRONMENT=Homolog`),
  api-deployment/service, app-deployment/service, backoffice-deployment/service e um Ingress com 3 hosts,
  cada um com `/` → seu Service (o nginx de cada front já encaminha `/api/abipesca/` para a API).
- `deploy/k8s/bootstrap-homolog/`: namespace, deployer-rbac, make-kubeconfig.sh.
- `.github/workflows/deploy-homolog.yml`: manual (ref + skip_tests), concurrency, testes (backend + app),
  validação de manifestos, imagens (3), deploy (validação de secrets com trava contra produção, Secret do
  cluster, imagens `sha-<commit>`, apply, rollouts, diagnóstico, resumo).
- `deploy/k8s/README.md`: bootstrap, secrets, primeira publicação, primeiro editor, rollback, logs,
  rotas no túnel e DNS na Cloudflare.

## Project Structure

```
backend/Abipesca.API/appsettings.Homolog.json
app/nginx.conf, backoffice/nginx.conf              (+ /healthz)
deploy/k8s/abipesca-homolog/*.yaml
deploy/k8s/bootstrap-homolog/{namespace,deployer-rbac}.yaml, make-kubeconfig.sh
deploy/k8s/README.md
.github/workflows/deploy-homolog.yml
CLAUDE.md
```

## Complexity Tracking

Nenhuma violação.
