# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Constitution

A constitution do projeto está em [`.specify/memory/constitution.md`](.specify/memory/constitution.md)
e é **inegociável**: leia-a antes de planejar ou implementar qualquer mudança e siga suas regras de
stack, convenções, estrutura de pastas e responsabilidades dos agentes.

- Componentes: backend (`backend/`) + backoffice (`backoffice/`, painel admin servido em `/backoffice`; `/admin` redireciona) + app (`app/`, PWA ABIPESCA Conecta servido em `/app`) + mobile (`mobile/`, **legado**); APIs externas via submodules somente leitura
- Agentes: `dotnet-developer` → `backend/`; `react-developer` → `backoffice/` e `app/`; `dotnet-mobile-developer` → `mobile/`; `qa-developer` → testes; `ux-designer` → design; `devops-engineer` → infra/deploy (Kubernetes); `analyst` → `docs/`
- **Mobile .NET MAUI (`mobile/`) é LEGADO e será abandonado**: não criar funcionalidades novas nele;
  só correções pontuais quando o usuário pedir. Funcionalidades novas vão para backend + backoffice/app.
- Alterações na constitution só via `/speckit.constitution` (ou `/generate-constitution`).
- Commits com prefixo `fix:` por padrão (GitVersion); outro prefixo (`feat:`, `major:`...) só quando o
  usuário pedir.

## Critical Rule: Submodules Are Read-Only

**NEVER modify, edit, or write files inside submodule directories.** These are independent git repositories. If a task requires changes in a submodule, STOP and tell the user which files need changing and why, so they can do it in a dedicated session.

Submodule directories: `NNews/`, `BazzucaMedia/`, `nnews-react/` (all to be discontinued). NAuth, nauth-react and zTools were removed — never reintroduce them.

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
docker-compose up --build <service>      # Rebuild specific service (e.g. nnews-api)
docker-compose down                      # Stop all services
./migrate.sh                             # Run migrations.sql on the running postgres container
```

### Submodule React Libraries (nnews-react, BazzucaMedia/bazzuca-react)
```bash
npm run build          # Build library
npm run test           # Run tests (Vitest)
npm run test:watch     # Watch mode
npm run lint           # ESLint
npm run type-check     # TypeScript only
```

## Architecture

```
Nginx (:80)
├── /backoffice  → React SPA admin panel from backoffice/ (/admin → 301 /backoffice)
├── /app         → ABIPESCA Conecta PWA for members from app/
├── /api/abipesca/ → abipesca-api:8080 (own backend - auth, users, roles)
├── /api/nnews/  → nnews-api:8080  (NNews - articles, categories, tags)
└── /api/bazzuca/→ bazzuca-api:8080 (BazzucaMedia - clients, posts, calendar)

All APIs share:
├── postgres:5432 (single database: abipesca)
└── JWT_SECRET (shared JWT validation)
```

### App Conecta (`app/`, served at `/app`)

- Independent React + Vite project (base `/app/`, output `app/dist/`); never imports from
  `backoffice/` (and vice versa). Ported from the prototype in `design/prototipo-conecta/` (visual source of truth)
- PWA per skill `react-pwa` (scope `/app/`, update prompt, API never cached by the service worker);
  last seen news cached by the app in localStorage for offline use
- Own copy of `AuthProvider`/`authService`; same session as the backoffice through the shared
  localStorage key `abipesca_token` (change it in both projects or neither); news from the backend's
  public `/news` routes. BI and Alerts screens of the prototype are not implemented yet

### Backoffice (`backoffice/`) — admin panel

- React 19 + Vite 7 + TypeScript 5.9 + Tailwind 3.4
- Base URL: `/backoffice/` (set in vite.config.ts and BrowserRouter basename); nginx redirects old
  `/admin/...` links (301, same path and query). `App__FrontendUrl` points to `/backoffice`
- Three nested providers: own `AuthProvider` (`src/Contexts/AuthContext.tsx`) → `NNewsProvider` → `BazzucaProvider`
- Auth token from `useAuth()` is passed as `authHeaders` to NNews and Bazzuca providers via `useMemo`
- Local npm packages linked via `file:` references in package.json
- API calls use relative paths (`/api/abipesca`, `/api/nnews`, `/api/bazzuca`), proxied by nginx in Docker
- Icons: lucide-react. Toasts: sonner. Rich text: react-quill-new. Modals: @radix-ui/react-dialog

### Own Backend (`backend/`)

- .NET 8 Clean Architecture (`Abipesca.DTO/Infra.Interfaces/Domain/Infra/Application/API/Tests`), EF Core + PostgreSQL
- Auth per skill `dotnet-auth`; the JWT keeps `iss=NAuth`, `aud=NAuth.API` and NAuth-style claims
  (`userId`, `isAdmin`, roles) because NNews/Bazzuca (read-only submodules) validate it
- Own tables `app_users`, `app_roles`, `app_user_roles`, `password_resets` (EF migrations, applied on startup;
  a data migration copies NAuth `users`/`roles`/`user_roles` once, preserving ids)
- File storage: S3/DigitalOcean Spaces via skill `dotnet-s3` (`IS3AppService`, config `S3__*`; disabled when
  `S3__BucketName` is empty). Used by news images (`POST /news/images`); embedded content images also
  need `S3__PublicBaseUrl` (stable URLs)
- News/blog module (skill `dotnet-news`): tables `news_*`, admin routes `/news/...` under policy
  `NewsEditor` (role `editor` or admin), public routes `/news`, `/news/{slug}`; HTML sanitized server-side;
  scheduled articles published by a background job (`News__SchedulerIntervalSeconds`). Replaces NNews;
  the legacy NNews tables are left untouched
- **Never** reference NAuth or zTools from `backend/`, `backoffice/`, `app/` or `mobile/`

### .NET APIs (submodules)

Each API follows the same pattern:
- .NET 8, PostgreSQL via Npgsql/EF Core
- Connection string env var: `ConnectionStrings__<Context>Context` (NNewsContext, BazzucaContext)
- JWT auth with shared secret via `NAuth__JwtSecret` (config key name inside the legacy APIs)

### Database

- PostgreSQL 16, single database `abipesca` with all schemas
- Schema defined in `docker/postgres/migrations.sql` (NNews + Bazzuca tables; auth tables come from the backend's EF migrations)
- Init script `docker/postgres/init-databases.sh` creates the app user/database and runs migrations on first startup
- To apply schema changes to a running container: `./migrate.sh`

### Docker Build Chain

The nginx Dockerfile (`docker/nginx/Dockerfile`) is a multi-stage build:
1. Stage `app-build`: builds `app/` alone
2. Stage `backoffice-build`: nnews-react → bazzuca-react → `backoffice/` (sequential, they depend on each other)
3. Copies `backoffice/dist` (served under `/backoffice`) and `app/dist` (served under `/app`) to nginx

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

Copy `.env.example` to `.env` and fill in secrets before running `docker-compose up`. Required: `POSTGRES_PASSWORD`, `DB_PASSWORD`, `JWT_SECRET` (min 64 chars).
