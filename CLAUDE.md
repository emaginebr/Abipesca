# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Constitution

A constitution do projeto está em [`.specify/memory/constitution.md`](.specify/memory/constitution.md)
e é **inegociável**: leia-a antes de planejar ou implementar qualquer mudança e siga suas regras de
stack, convenções, estrutura de pastas e responsabilidades dos agentes.

- Componentes: backend (`backend/`) + backoffice (`backoffice/`, painel admin servido em `/backoffice`; `/admin` redireciona) + app (`app/`, PWA ABIPESCA Conecta servido em `/app`) + mobile (`mobile/`, **legado**); sem submodules
- Agentes: `dotnet-developer` → `backend/`; `react-developer` → `backoffice/` e `app/`; `dotnet-mobile-developer` → `mobile/`; `qa-developer` → testes; `ux-designer` → design; `devops-engineer` → infra/deploy (Kubernetes); `analyst` → `docs/`
- **Mobile .NET MAUI (`mobile/`) é LEGADO e será abandonado**: não criar funcionalidades novas nele;
  só correções pontuais quando o usuário pedir. Funcionalidades novas vão para backend + backoffice/app.
- Alterações na constitution só via `/speckit.constitution` (ou `/generate-constitution`).
- Commits com prefixo `fix:` por padrão (GitVersion); outro prefixo (`feat:`, `major:`...) só quando o
  usuário pedir.

## Critical Rule: No Submodules, No Legacy Dependencies

This repository has **no git submodules**. NAuth, nauth-react, zTools, NNews, nnews-react, BazzucaMedia
and bazzuca-react were removed — never reintroduce them (as submodule, package or service). Social
networks are **out of scope** for this project.

## Common Commands

### Backoffice (in `backoffice/`)
```bash
npm install          # Install dependencies
npm run dev          # Dev server at http://localhost:5173/backoffice/
npm run build        # TypeScript check + Vite production build (dist/)
npm run preview      # Preview production build
```

### App Conecta (in `app/`)
```bash
npm install          # Install dependencies
npm run dev          # Dev server at http://localhost:5173/app/
npm run build        # Type check + Vite build with PWA (dist/)
npm run preview      # Preview production build
npm run test         # Vitest
```

### Backend (in `backend/`)
```bash
dotnet build Abipesca.sln    # Build
dotnet test Abipesca.sln     # Unit tests (xUnit)
dotnet run --project Abipesca.API   # Run locally (needs ConnectionStrings__Default, Jwt__Secret)
```

### Docker (full stack)
```bash
docker-compose up --build                # Build and start all services
docker-compose up --build <service>      # Rebuild specific service (e.g. abipesca-api)
docker-compose down                      # Stop all services
./migrate.sh                             # Run migrations.sql on the running postgres container
```

## Architecture

```
abipesca-backoffice (nginx, local :3000 = BACKOFFICE_PORT)
├── /backoffice  → React SPA admin panel from backoffice/ (/admin → 301 /backoffice, / → /backoffice/)
└── /api/abipesca/ → abipesca-api:8080

abipesca-app (nginx, local :3001 = APP_PORT)
├── /app         → ABIPESCA Conecta PWA for members, from app/ (/ → /app/)
└── /api/abipesca/ → abipesca-api:8080

The two front-ends are independent: neither serves, proxies or depends on the other.
In production the ingress routes /backoffice, /admin, /app and /api/abipesca to each service.

The API uses:
├── postgres:5432 (single database: abipesca)
└── JWT_SECRET (JWT signing key)
```

### App Conecta (`app/`, served at `/app`)

- Independent React + Vite project (base `/app/`, output `app/dist/`); never imports from
  `backoffice/` (and vice versa). Ported from the prototype in `design/prototipo-conecta/` (visual source of truth)
- PWA per skill `react-pwa` (scope `/app/`, update prompt, API never cached by the service worker);
  last seen news cached by the app in localStorage for offline use
- Own copy of `AuthProvider`/`authService`; same session as the backoffice through the shared
  localStorage key `abipesca_token` (change it in both projects or neither); news from the backend's
  public `/news` routes. BI screen of the prototype is not implemented yet

### Backoffice (`backoffice/`) — admin panel

- React 19 + Vite 7 + TypeScript 5.9 + Tailwind 3.4
- Base URL: `/backoffice/` (set in vite.config.ts and BrowserRouter basename); nginx redirects old
  `/admin/...` links (301, same path and query). `App__FrontendUrl` points to `/backoffice`
- Providers: own `AuthProvider` (`src/Contexts/AuthContext.tsx`) → own news providers (Fetch on the backend's
  `/news` module, screens restricted to role `editor` or admin)
- Local npm packages linked via `file:` references in package.json
- API calls use relative paths (`/api/abipesca`), proxied by nginx in Docker
- Icons: lucide-react. Toasts: sonner. Rich text: react-quill-new. Modals: @radix-ui/react-dialog

### Own Backend (`backend/`)

- .NET 8 Clean Architecture (`Abipesca.DTO/Infra.Interfaces/Domain/Infra/Application/API/Tests`), EF Core + PostgreSQL
- Auth per skill `dotnet-auth`; the JWT keeps `iss=NAuth`, `aud=NAuth.API` and NAuth-style claims
  (`userId`, `isAdmin`, roles) so existing sessions stay valid (no other service validates it any more)
- No self sign-up (spec 016): accounts are created only by admins via `POST /users` (initial password, admin/active
  flags, roles), from the backoffice menu Usuários → Novo usuário (`/users/new`); `POST /auth/register` was removed.
  Backoffice and app `/register` redirect to login; the app's "Criar conta" opens the external membership page
  `https://abipesca.com.br/seja-um-associado/#formulario`
- Own tables `app_users`, `app_roles`, `app_user_roles`, `password_resets` (EF migrations, applied on startup;
  a data migration copies NAuth `users`/`roles`/`user_roles` once, preserving ids)
- File storage: S3/DigitalOcean Spaces via skill `dotnet-s3` (`IS3AppService`, config `S3__*`; disabled when
  `S3__BucketName` is empty). Used by news images (`POST /news/images`); embedded content images also
  need `S3__PublicBaseUrl` (stable URLs)
- News/blog module (skill `dotnet-news`): tables `news_*`, admin routes `/news/...` under policy
  `NewsEditor` (role `editor` or admin), public routes `/news`, `/news/{slug}`; HTML sanitized server-side;
  scheduled articles published by a background job (`News__SchedulerIntervalSeconds`). Replaced NNews (removed);
  the legacy NNews tables are left untouched in the database
- AI module (Qwen on Alibaba Token Plan, config `Ai__*`; disabled when `Ai__ApiKey` is empty): text via the
  OpenAI-compatible API (`Ai__BaseUrl`), images via Alibaba's native multimodal API (`.../api/v1`, derived from
  BaseUrl). Routes `/ai/status` and `POST /ai/articles` (returns a proposal — title, slug, summary, content,
  category, tags and optional cover stored in S3 — and never saves; the editor saves it from the form);
  policy `NewsEditor`, per-user daily quota (`Ai__DailyTextLimit`/`Ai__DailyImageLimit`) logged in `ai_generations`;
  429 quota, 502 provider failure, 503 disabled. Backoffice only (app Conecta and mobile untouched)
- Alerts module (spec 013): tables `alerts`, `push_subscriptions`, `alert_reads` (migration `AddAlerts`); kinds
  Standalone/Article/External, icon/color from fixed catalogs (`AlertCatalog`). Optional news category (`category_id`, FK `ON DELETE SET NULL`, migration `AddAlertCategory`;
  `GET /news/alerts?categoryId=`); the app filters the loaded feed by category (chips) and shows a header bell. Editor routes `/news/alerts` (policy
  `NewsEditor`, published on create; kind Article needs a published article); article form `alert` field creates at most
  one Pending alert per article, released when the article is published. Member routes `GET /me/alerts` (90 days,
  `isNew`/`unreadCount`), `GET /me/alerts/unread-count`, `POST /me/alerts/read`, `POST|DELETE /me/push-subscriptions`;
  anonymous `GET /push/config`. `AlertsWorker` (`Alerts__WorkerIntervalSeconds`, default 15) releases pending alerts and
  sends Web Push (VAPID, `Lib.Net.Http.WebPush`) once per alert (conditional claim on `push_sent_at`); 404/410 removes
  the subscription. Config `Push:VapidPublicKey`/`Push:Subject` in appsettings, secret `PUSH__VAPIDPRIVATEKEY`
  (`Push__VapidPrivateKey`); push disabled when either key is empty
- **Never** reference NAuth, zTools, NNews or Bazzuca from `backend/`, `backoffice/`, `app/` or `mobile/`

### Database

- PostgreSQL 16, single database `abipesca` with all schemas
- Schema defined in `docker/postgres/migrations.sql` (legacy NNews and Bazzuca tables, kept but unused; auth tables come from the backend's EF migrations)
- Init script `docker/postgres/init-databases.sh` creates the app user/database and runs migrations on first startup
- To apply schema changes to a running container: `./migrate.sh`

### Docker Build Chain

Each front-end has its own image (Dockerfile + nginx.conf in its folder, build context = the folder):
- `app/Dockerfile` → container `abipesca-app`: builds the PWA and serves it under `/app/` on its own port
  (`APP_PORT`, default 3001); proxies `/api/abipesca/` → `abipesca-api`; version shown = nearest GitVersion
  tag `vX.Y.Z` (compose passes the repo `.git` as build context `gitmeta`); `APP_VERSION` shell/CI var overrides it
- `backoffice/Dockerfile` → container `abipesca-backoffice`: builds the panel and serves `/backoffice/` on
  its own port (`BACKOFFICE_PORT`, default 3000); proxies `/api/abipesca/` → `abipesca-api`, redirects
  `/admin` and `/`; does **not** serve `/app`
- Each front-end can be built, started and stopped without the other (`depends_on` only the API).
  Locally the different ports mean separate localStorage, so the login is not shared between
  backoffice and app (in production both share the same domain and the `abipesca_token` key)

### Homolog on Kubernetes (spec 015)

- Namespace `abipesca-homolog` on cluster `do-nyc2-emagine-k8s` (skill `k8s-deploy`), behind the Cloudflare Tunnel
  `emagine-k8s`: `https://app-abipesca.v7x.site`, `https://backoffice-abipesca.v7x.site`, `https://api-abipesca.v7x.site`
- Manifests `deploy/k8s/abipesca-homolog/` (Kustomize), bootstrap `deploy/k8s/bootstrap-homolog/`, guide `deploy/k8s/README.md`
- Pipeline `.github/workflows/deploy-homolog.yml` (manual, environment `homolog`, images `ghcr.io/emaginebr/abipesca-{api,app,backoffice}:sha-<commit>`)
- API runs with `ASPNETCORE_ENVIRONMENT=Homolog` (`appsettings.Homolog.json`); secrets `ABIPESCA_HOMOLOG_*` only in the
  GitHub environment (never equal to production); database = DigitalOcean managed PostgreSQL
- Fronts keep calling `/api/abipesca` on their own host (nginx → Service `abipesca-api:8080`); probes `/healthz` (fronts), `/health` (API)

## Key Conventions

- **Tailwind brand colors**: `brand-navy` (#203e64), `brand-blue` (#0693e3), `brand-orange` (#ff6900), `brand-gray` (#32373c)
- **Dark mode**: Tailwind `class` strategy (`dark:` prefix)
- **Protected routes**: `ProtectedRoute` component stores redirect in `sessionStorage('redirectAfterLogin')`
- **Exports**: Named exports for most page components; default exports for SearchUsersPage, RolesPage, UserEditPage
- **Path alias**: `@/*` maps to `src/*` of each project (configured in vite.config.ts and tsconfig)

## Versioning

> **Regra de commits:** todo commit DEVE usar o prefixo **`fix:`** (escopo opcional, ex.: `fix(backoffice): ...`),
> **a menos que o usuário peça explicitamente outro** (`feat:`, `major:`, `breaking:`, `!`...).
> Não escolha outro prefixo por conta própria, mesmo que a mudança pareça uma funcionalidade nova.

GitVersion with ContinuousDelivery mode. Commit message prefixes control version bumps:
- `major:` / `breaking:` or any type with `!` (e.g. `feat(api)!:`) → major bump
- `feat:` / `feature:` / `minor:` → minor bump
- `fix:` / `patch:` → patch bump (project default)
- Optional scope in parentheses: `fix(backoffice): ...`
- `+semver: skip` → no bump

Every push to `main` runs **Version and Tag** (creates tag `vX.Y.Z`) and then **Create Release**
(a GitHub Release for every new version — patch, minor or major).

## Environment

Copy `.env.example` to `.env` and fill in secrets before running `docker-compose up`. Required: `POSTGRES_PASSWORD`, `DB_PASSWORD`, `JWT_SECRET` (min 64 chars). `.env` holds **only secrets**; non-sensitive config goes in `backend/Abipesca.API/appsettings.<Environment>.json`
(`BACKOFFICE_PORT`/`APP_PORT` are optional shell overrides, not `.env` entries).
