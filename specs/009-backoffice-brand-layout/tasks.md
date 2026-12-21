# Tasks: Layout do backoffice alinhado à logomarca

## Phase 1: Setup
- [X] T001 Instalar `@fontsource/inter` e `@fontsource/poppins` em backoffice/package.json

## Phase 2: Foundational (tokens)
- [X] T002 Aplicar paleta, fontes, escala, raio e sombras em backoffice/tailwind.config.js (§1.4, §2, §3)
- [X] T003 Aplicar variáveis claro/escuro e corrigir foco em backoffice/src/index.css (§1.2) e importar fontes em backoffice/src/main.tsx (§1.5)
- [X] T004 [P] Criar backoffice/src/components/ui/Button.tsx, PageHeader.tsx e BrandShapes.tsx (§4.4, §4.6, §5)

## Phase 3: US1+US2 — tipografia e identidade (P1)
- [X] T005 [US2] Reestilizar backoffice/src/components/Layout.tsx, Navbar.tsx (hambúrguer, item ativo, skip link), UserMenu.tsx e LanguageSelector.tsx (§4.1–4.3)
- [X] T006 [US1] Reestilizar backoffice/src/components/auth/FormControls.tsx, ui/Card.tsx, ui/Modal.tsx e ui/ConfirmModal.tsx (§4.5–4.7, §4.10)
- [X] T007 [US2] Reestilizar backoffice/src/components/auth/AuthCard.tsx e páginas de login/cadastro/senha (§4.11)
- [X] T008 [US2] Reestilizar backoffice/src/pages/HomePage.tsx (§4.12)

## Phase 4: US3 — layout das páginas (P2)
- [X] T009 [US3] Aplicar PageHeader, tabelas e badges em backoffice/src/pages/news/* (§4.8, §4.9, §4.13)
- [X] T010 [US3] Aplicar PageHeader, tabelas e formulários em backoffice/src/pages/auth/* (SearchUsers, Roles, UserEdit, Profile, Dashboard, ChangePassword)
- [X] T011 Adicionar chaves i18n novas (pt, en, es) em backoffice/src/i18n

## Phase 5: Polish
- [X] T012 Remover usos restantes de `brand-blue`/`brand-orange` em backoffice/src
- [X] T013 `npm run build` e verificação visual (checklist §7 do design-spec)
