# Implementation Plan: Layout do backoffice alinhado à logomarca

**Branch**: `009-backoffice-brand-layout` | **Date**: 2026-12-19 | **Spec**: [spec.md](spec.md)
**Design**: [design/design-spec.md](design/design-spec.md) (fonte da verdade visual) · [design/mockup.html](design/mockup.html)

## Summary

Reestilizar o `backoffice/` com a direção "Maré Institucional" do ux-designer: paleta extraída da
logomarca (marinho `#1C3C65`, verde `#00796B`/`#00A996`, ouro `#FFC20E`), Poppins + Inter self-hosted
(`@fontsource`), escala tipográfica com corpo de 16 px e mínimo de 14 px, componentes `PageHeader`,
`BrandShapes` e `ui/Button`, navbar responsiva com menu hambúrguer. Sem mudança de rotas, permissões
ou comportamento.

## Technical Context

- React 19 + Vite 7 + TypeScript 5.9 + Tailwind 3.4 (`backoffice/`); i18next (pt, en, es)
- Novas dependências: `@fontsource/inter`, `@fontsource/poppins` (fontes locais, sem CDN)
- Validação: `npm run build` (tsc -b + vite build); verificação visual no navegador

## Constitution Check

- Agentes: `ux-designer` (design, sem .tsx) → `react-developer` (implementação em `backoffice/`) ✅
- Sem submodules nem dependências legadas ✅ · App Conecta e mobile intocados ✅
- Commits `fix:` ✅

## Project Structure

Arquivos afetados listados em `design/design-spec.md` §6.
