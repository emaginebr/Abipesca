# Implementation Plan: App ABIPESCA Conecta (PWA em /app)

**Branch**: `005-conecta-pwa` | **Date**: 2026-12-18 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `specs/005-conecta-pwa/spec.md`

## Summary

Portar o protótipo `design/prototipo-conecta` (telas de onboarding, notícias, explorar e perfil) para
um PWA React em `/app`, como segunda entrada Vite dentro de `frontend/`, com login real e notícias
reais do backend. PWA pela skill `react-pwa`; offline das notícias pelo próprio app (localStorage).
Nginx/Dockerfile passam a servir `/app`. BI e Alertas fora.

## Technical Context

**Language/Version**: TypeScript 5.9, React 19
**Primary Dependencies**: Vite 7, Tailwind 3.4, react-router-dom, i18next, sonner, lucide-react; novos:
`vite-plugin-pwa`, `dompurify`; testes: Vitest + Testing Library (se ainda não houver)
**Storage**: localStorage (sessão, idioma, cache de notícias vistas)
**Testing**: Vitest (serviço de notícias, cache offline, i18n completo, sanitização, rotas protegidas,
aviso de atualização)
**Target Platform**: navegadores móveis (Android Chrome, iOS Safari) e desktop
**Project Type**: web (SPA PWA) dentro de `frontend/`
**Performance Goals**: primeira tela útil ≤ 3 s (1º acesso, 4G) e ≤ 1 s (acessos seguintes)
**Constraints**: escopo `/app/` isolado de `/admin`; nada de dados fictícios; API fora do SW
**Scale/Scope**: 10 rotas, ~7 telas do protótipo

## Constitution Check

- [x] **Submodules read-only**: nada em `NNews/`, `BazzucaMedia/`, `nnews-react/`
- [x] **Sem dependências legadas**: nada de NNews/nnews-react/NAuth no app
- [x] **Sem multi-tenant**
- [x] **Mobile legado**: nada em `mobile/`
- [x] **Estrutura**: código só em `frontend/` (+ `docker/` pela infra)
- [x] **Skills obrigatórias**: `react-pwa`, `react-arch`, `react-alert`; visual por `ux-designer` se
      necessário
- [x] **Agentes**: `react-developer` → `frontend/`; `devops-engineer` (ou eu) → `docker/`
- [x] **Stack**: React + Vite + Tailwind; Fetch API nos serviços novos
- [x] **Segurança**: HTML sanitizado; token só em localStorage; nada de secrets no frontend
- [x] **Commits**: `fix:`

## Project Structure

```text
frontend/
├── app.html                    # entrada do app (/app)
├── vite.app.config.ts          # base /app/, vite-plugin-pwa, outDir dist-app
├── public/app/                 # fontes, ilustrações, logos, ícones PWA
└── src/app/
    ├── main.tsx  App.tsx  routes.tsx
    ├── i18n/ (pt.ts, en.ts)
    ├── theme/ (tokens do protótipo → classes conecta-*)
    ├── Services/newsService.ts  Services/offlineCache.ts
    ├── hooks/ (useNews, useArticle, useAppUpdate)
    ├── Contexts/AppUpdateContext.tsx
    ├── components/ (BottomNav, Header, NewsCard, UpdatePrompt, OfflineBanner, …)
    └── screens/ (Splash, Login, Register, ForgotPassword, Welcome, Feed, Article, Explore, Profile,
                  ChangePassword)
docker/nginx/{Dockerfile,nginx.conf}
```

**Structure Decision**: ver research R1.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| Segunda config Vite no mesmo `frontend/` | escopo PWA próprio em `/app` sem afetar `/admin` | ver R1 |
