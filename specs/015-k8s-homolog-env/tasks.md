# Tasks: Ambiente de homologação no Kubernetes

**Input**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [contracts/homolog-environment.md](contracts/homolog-environment.md)
**Tests**: validação offline (kustomize, bash -n, builds/testes existentes) + validação no cluster.

## Phase 1: Setup

- [X] T001 Confirmar kubectl/kustomize locais e acesso de leitura ao cluster (`~/.kube/do-nyc2-emagine-k8s.kubeconfig`)

## Phase 2: Foundational

- [X] T002 [P] Criar backend/Abipesca.API/appsettings.Homolog.json (logs, `App:FrontendUrl` de homologação, pasta S3 `abipesca-homolog`, push desligado por padrão)
- [X] T003 [P] Adicionar `location = /healthz` em app/nginx.conf e backoffice/nginx.conf

## Phase 3: User Story 1 — Publicar uma versão em homologação (P1) 🎯 MVP

- [X] T004 [US1] Criar deploy/k8s/abipesca-homolog/kustomization.yaml (namespace, labels, imagens)
- [X] T005 [P] [US1] Criar deploy/k8s/abipesca-homolog/api-configmap.yaml, api-deployment.yaml, api-service.yaml
- [X] T006 [P] [US1] Criar deploy/k8s/abipesca-homolog/app-deployment.yaml, app-service.yaml, backoffice-deployment.yaml, backoffice-service.yaml
- [X] T007 [US1] Criar deploy/k8s/abipesca-homolog/ingress.yaml com os hosts app/backoffice/api.abipesca.v7x.site
- [X] T008 [US1] Criar .github/workflows/deploy-homolog.yml (manual, concurrency, testes, manifestos, 3 imagens, deploy, diagnóstico, resumo)

## Phase 4: User Story 2 — Usar o sistema como usuário real (P1)

- [X] T009 [US2] Passar `VITE_APP_VERSION` (tag mais próxima) no build do app em .github/workflows/deploy-homolog.yml
- [X] T010 [US2] Timeout/body size do Ingress alinhados ao nginx (IA e upload) em deploy/k8s/abipesca-homolog/ingress.yaml

## Phase 5: User Story 3 — Isolamento (P1)

- [X] T011 [P] [US3] Criar deploy/k8s/bootstrap-homolog/namespace.yaml, deployer-rbac.yaml e make-kubeconfig.sh
- [X] T012 [US3] Validação de secrets obrigatórios + trava contra valores de produção em .github/workflows/deploy-homolog.yml
- [X] T013 [US3] Job de manifestos que bloqueia credenciais versionadas em deploy/k8s/ em .github/workflows/deploy-homolog.yml

## Phase 6: User Story 4 — Documentação (P2)

- [X] T014 [US4] Criar deploy/k8s/README.md (bootstrap, banco DO, secrets, publicação, primeiro editor, rollback, logs, Cloudflare)

## Phase 7: Polish

- [X] T015 Atualizar CLAUDE.md (ambiente Homolog, deploy k8s)
- [X] T016 Validação offline: `kubectl kustomize`, `bash -n`, grep de credenciais, `dotnet build`, builds dos fronts
- [X] T017 Bootstrap no cluster (namespace + RBAC + kubeconfig do deployer) com ok do usuário e checagem `can-i`

## Dependencies

- Phase 2 → US1; US2 e US3 estendem os arquivos de US1; US4 independe.
- T017 só com confirmação explícita do usuário (altera o cluster compartilhado).
