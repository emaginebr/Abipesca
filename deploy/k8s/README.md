# Abipesca no Kubernetes — homologação

Ambiente de **homologação** no cluster compartilhado `do-nyc2-emagine-k8s` (DigitalOcean, padrão da
skill `k8s-deploy`), atrás do Cloudflare Tunnel `emagine-k8s` e do ingress-nginx interno.

| Endereço | Serviço |
|---|---|
| https://app-abipesca.v7x.site | `abipesca-app` — PWA Conecta (`/app`) |
| https://backoffice-abipesca.v7x.site | `abipesca-backoffice` — painel (`/backoffice`) |
| https://api-abipesca.v7x.site | `abipesca-api` — API direta (`/health`, `/swagger`) |

- Namespace: `abipesca-homolog`. Manifestos: `deploy/k8s/abipesca-homolog/` (Kustomize).
- Os fronts chamam a API pelo próprio endereço (`/api/abipesca/...`): o nginx de cada imagem encaminha
  para o Service `abipesca-api:8080` do namespace. Sem CORS, imagens iguais às do Docker local.
- API com `ASPNETCORE_ENVIRONMENT=Homolog` → `appsettings.json` + `appsettings.Homolog.json`
  (Swagger ligado; links de e-mail apontam para o backoffice de homologação; arquivos na pasta S3
  `abipesca-homolog`).
- Banco: PostgreSQL **gerenciado** da DigitalOcean (fora do cluster). As migrations rodam quando a API sobe.
- Pipeline: `.github/workflows/deploy-homolog.yml` (**Deploy Homolog**, só manual).
- Login: app e backoffice ficam em endereços diferentes, então cada um pede login (como no Docker local).

**Nunca** altere a infraestrutura compartilhada (`ingress-nginx`, `cloudflared`) nem namespaces de
outros projetos a partir deste repositório.

## 1. Preparação inicial (uma vez)

### 1.1 Namespace e credencial da pipeline (admin do cluster)

```bash
export KUBECONFIG="$HOME/.kube/do-nyc2-emagine-k8s.kubeconfig"   # kubeconfig de admin
kubectl apply -f deploy/k8s/bootstrap-homolog/namespace.yaml
kubectl apply -f deploy/k8s/bootstrap-homolog/deployer-rbac.yaml

# kubeconfig da ServiceAccount abipesca-homolog-deployer (permissões só no namespace)
SCRATCH="$(mktemp -d)"; umask 077
bash deploy/k8s/bootstrap-homolog/make-kubeconfig.sh > "$SCRATCH/abipesca-homolog-deployer.kubeconfig"

# conferência: dentro do namespace pode, fora não
K2="$SCRATCH/abipesca-homolog-deployer.kubeconfig"
kubectl --kubeconfig "$K2" auth can-i create deployments -n abipesca-homolog   # yes
kubectl --kubeconfig "$K2" auth can-i get pods -n default                      # no
kubectl --kubeconfig "$K2" auth can-i get namespaces                           # no

gh secret set KUBECONFIG --env homolog < "$K2"
rm -rf "$SCRATCH"
```

O arquivo gerado contém um token: nunca faça commit (o `.gitignore` cobre `*.kubeconfig`). Para
rotacionar: `kubectl -n abipesca-homolog delete secret abipesca-homolog-deployer-token`, aplique o
`deployer-rbac.yaml` de novo e gere outro kubeconfig.

### 1.2 Banco de homologação (DigitalOcean)

1. No cluster PostgreSQL gerenciado: crie o banco `abipesca_homolog` e um usuário próprio (nunca o de
   produção).
2. Em **Trusted sources**, inclua o cluster Kubernetes `do-nyc2-emagine-k8s`.
3. Connection string (formato Npgsql), com SSL — campos `Host` (host privado do cluster), `Port`
   (25060), `Database` (`abipesca_homolog`), `Username`, a senha do usuário, `SSL Mode` (`Require`) e
   `Trust Server Certificate` (`true`), separados por `;`. Ela vai **só** no secret
   `ABIPESCA_HOMOLOG_CONNECTION_STRING` (nunca escreva a string com senha em arquivos de `deploy/k8s/`:
   a pipeline recusa).

### 1.3 Secrets do environment `homolog` (GitHub → Settings → Environments → homolog)

| Secret | Obrigatório | Uso |
|---|---|---|
| `KUBECONFIG` | sim | kubeconfig do deployer (1.1) |
| `GHCR_PULL_USER` (secret ou variable) / `GHCR_PULL_TOKEN` | sim | o cluster baixar as imagens do GHCR (token com `read:packages`) |
| `ABIPESCA_HOMOLOG_CONNECTION_STRING` | sim | banco de homologação (1.2) |
| `ABIPESCA_HOMOLOG_JWT_SECRET` | sim | assinatura das sessões, ≥ 64 caracteres ASCII |
| `ABIPESCA_HOMOLOG_MAILERSEND_API_TOKEN` | não | e-mail (recuperação de senha); sem ele o envio fica desligado |
| `ABIPESCA_HOMOLOG_S3_ACCESS_KEY` + `ABIPESCA_HOMOLOG_S3_SECRET_KEY` | não (em par) | imagens das notícias |
| `ABIPESCA_HOMOLOG_AI_API_KEY` | não | geração de notícias com IA |
| `ABIPESCA_HOMOLOG_PUSH_VAPID_PRIVATE_KEY` | não | Web Push (ver 1.4) |

Exemplo: `gh secret set ABIPESCA_HOMOLOG_JWT_SECRET --env homolog` (o valor é pedido no terminal).

A pipeline falha nomeando o secret que faltar e recusa connection string ou JWT **iguais aos de
produção** (`ABIPESCA_CONNECTION_STRING` / `ABIPESCA_JWT_SECRET`, quando existirem). Nenhum valor é
impresso nos logs.

### 1.4 Web Push em homologação (opcional)

Gere um par VAPID **próprio** de homologação (ex.: `npx web-push generate-vapid-keys`). A chave pública
vai em `backend/Abipesca.API/appsettings.Homolog.json` (`Push:VapidPublicKey`, commit normal); a privada
no secret `ABIPESCA_HOMOLOG_PUSH_VAPID_PRIVATE_KEY`. Sem as duas, o push fica desligado e o resto funciona.

### 1.5 Rotas na Cloudflare

O domínio `v7x.site` está na Cloudflare (nameservers `*.ns.cloudflare.com`).

1. Zero Trust → Networks → Tunnels → `emagine-k8s` → **Add route → Published application** (ou
   **Public Hostnames**), uma rota por host — Subdomain `app-abipesca`, `backoffice-abipesca` e
   `api-abipesca`, Domain `v7x.site`, Service `HTTP` →
   `ingress-nginx-controller.ingress-nginx.svc.cluster.local:80` (não altere o Host header).
2. Confira em DNS que cada host virou um CNAME `<tunnel-id>.cfargotunnel.com` **proxied**; se não, crie à mão.
3. SSL/TLS → Edge Certificates: **Always Use HTTPS** ligado (leva `http://` para `https://`).
   Os hosts têm um nível só (`*.v7x.site`): o certificado universal gratuito cobre os três. Não use
   subdomínios de dois níveis (`app.abipesca.v7x.site`): exigiriam certificado avançado (pago).

## 2. Publicar

Actions → **Deploy Homolog** → Run workflow → `ref` (branch ou tag, ex.: `main` ou `v0.4.12`).
Ou: `gh workflow run deploy-homolog.yml -f ref=main`.

Etapas: testes (backend, app, backoffice) → imagens `ghcr.io/emaginebr/abipesca-{api,app,backoffice}:sha-<commit>`
(build pulado se a imagem do commit já existe) → secrets do cluster → `kubectl apply -k` → rollout das
três aplicações (sem queda: o pod novo só recebe tráfego quando fica pronto). Em falha, o job mostra
pods, eventos e logs. A versão exibida no app é a tag GitVersion mais próxima da `ref`.

### Primeiro editor (banco vazio)

1. Cadastre o usuário em https://api-abipesca.v7x.site/swagger → `POST /auth/register`.
2. Dê o papel de editor no banco de homologação:
   ```sql
   INSERT INTO app_user_roles (user_id, role_id)
   SELECT u.user_id, r.role_id FROM app_users u, app_roles r
   WHERE u.email = '<email>' AND r.slug = 'editor';
   ```

## 3. Validar por dentro (antes ou sem DNS)

```bash
for host in app-abipesca.v7x.site backoffice-abipesca.v7x.site; do path=/healthz; \
  kubectl -n abipesca-homolog run "check-${host%%.*}" --restart=Never --image=curlimages/curl:8.17.0 --command -- \
  sh -c "curl -s -H Host:$host -H X-Forwarded-Proto:https http://ingress-nginx-controller.ingress-nginx.svc.cluster.local$path"; done
kubectl -n abipesca-homolog run check-api --restart=Never --image=curlimages/curl:8.17.0 --command -- \
  sh -c "curl -s -H Host:api-abipesca.v7x.site http://ingress-nginx-controller.ingress-nginx.svc.cluster.local/health"
kubectl -n abipesca-homolog wait --for=jsonpath='{.status.phase}'=Succeeded pod/check-app pod/check-backoffice pod/check-api --timeout=90s
kubectl -n abipesca-homolog logs check-app; kubectl -n abipesca-homolog logs check-backoffice; kubectl -n abipesca-homolog logs check-api
kubectl -n abipesca-homolog delete pod check-app check-backoffice check-api
```

Esperado: `ok` nos dois fronts e `{"status":"ok"}` na API.

## 4. Operação

| Ação | Comando |
|---|---|
| Status | `kubectl -n abipesca-homolog get deploy,pods,ingress` |
| Logs da API | `kubectl -n abipesca-homolog logs deploy/abipesca-api --tail=200` |
| Logs dos fronts | `kubectl -n abipesca-homolog logs deploy/abipesca-app --tail=100` (idem `abipesca-backoffice`) |
| Rollback | Deploy Homolog com `ref` = tag anterior (ex.: `v0.4.11`) e `skip_tests` marcado — reaproveita a imagem do commit |
| Rollback rápido (sem pipeline) | `kubectl -n abipesca-homolog rollout undo deployment/abipesca-api` (idem app/backoffice) |
| Reiniciar | `kubectl -n abipesca-homolog rollout restart deployment/abipesca-api` |
| Túnel | `kubectl -n cloudflared logs deploy/cloudflared --tail=50` (só leitura) |

## 5. Remover o ambiente

Com o kubeconfig de admin: `kubectl delete namespace abipesca-homolog` (apaga tudo do ambiente; o banco
gerenciado fica). Remova também os Public Hostnames do túnel e os secrets do environment `homolog`.
