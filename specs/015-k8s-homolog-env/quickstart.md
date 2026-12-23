# Quickstart — validar 015

1. Offline: `kubectl kustomize deploy/k8s/abipesca-homolog`; `bash -n deploy/k8s/bootstrap-homolog/make-kubeconfig.sh`;
   `dotnet build`; builds dos fronts; nenhuma credencial em `deploy/k8s/`.
2. Bootstrap (com ok do usuário, kubeconfig admin): aplicar namespace + RBAC, gerar o kubeconfig do deployer,
   conferir que ele é recusado fora do namespace (`kubectl auth can-i ... -n default` → no).
3. Usuário: criar o banco DO + trusted source; cadastrar os secrets no environment `homolog`.
4. Disparar `Deploy Homolog` com `ref=main`; rollouts verdes.
5. Validação por dentro (pod curl → ingress com Host de cada endereço): `/healthz` (fronts) e `/health` (API).
6. Cloudflare: rotas públicas do túnel `emagine-k8s` para os três hosts → `http://ingress-nginx-controller.ingress-nginx.svc.cluster.local:80`;
   abrir os três endereços por HTTPS.
