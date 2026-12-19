# Tasks: Remover o Bazzuca

## Phase 1: US1 — Backoffice (P1)

- [X] T001 [US1] `backoffice/src/App.tsx`: remover `BazzucaProvider`, config, imports e rotas de `pages/media`
- [X] T002 [US1] Apagar `backoffice/src/pages/media/`; `lib/constants.ts` sem rotas do Bazzuca; `Navbar.tsx` sem "Campanhas"
- [X] T003 [US1] i18n pt/en sem chaves de campanhas/clientes/posts/calendário
- [X] T004 [US1] `package.json` sem `bazzuca-react`, build `tsc -b && vite build`; `tailwind.config.js` e `.env.example` limpos; `npm install`; `npm run build` OK

## Phase 2: US2 — Infra e submodule (P1)

- [X] T005 [US2] `docker-compose.yml` sem `bazzuca-api`; `nginx.conf` sem `/api/bazzuca/`; `Dockerfile` sem build do `bazzuca-react`
- [X] T006 [US2] Guardar alterações locais e remover o submodule `BazzucaMedia/` (`.gitmodules` some)
- [X] T007 [US2] Backend: comentários/mensagens sem Bazzuca (formato do JWT mantido); `dotnet test`

## Phase 3: US3 — Regras (P2)

- [X] T008 [US3] Constitution 1.7.0 (sem submodules; redes sociais fora de escopo); `CLAUDE.md`; templates; `.claude/agents`

## Phase 4: Validação

- [X] T009 grep sem Bazzuca; build do backoffice e do app; testes; imagem web completa e ambiente local (rotas)
