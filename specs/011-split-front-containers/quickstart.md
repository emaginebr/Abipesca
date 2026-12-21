# Quickstart: validar a separação

Pré-requisito: `.env` preenchido (veja `.env.example`); Docker no WSL2.

```bash
docker compose config -q                      # compose válido
docker compose up -d --build postgres abipesca-api abipesca-app   # sem o backoffice
curl -sI http://localhost:8081/            # 302 → /app/
curl -sI http://localhost:8081/app/        # 200
curl -s  http://localhost:8081/api/abipesca/health   # resposta da API
# abrir http://localhost:8081/app/, fazer login e listar notícias

docker compose stop abipesca-app
docker compose up -d --build abipesca-backoffice   # backoffice sem o app
curl -sI http://localhost/backoffice/      # 200
curl -sI "http://localhost/admin/x?y=1"    # 301 → /backoffice/x?y=1
curl -sI http://localhost/app/             # 404
curl -s  http://localhost/api/abipesca/health

docker compose up -d abipesca-app
docker compose up -d --build abipesca-app  # reconstruir o app: backoffice segue respondendo
```
