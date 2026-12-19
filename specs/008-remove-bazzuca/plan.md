# Implementation Plan: Remover o Bazzuca

**Branch**: `008-remove-bazzuca` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)

## Summary

Remoção pura: telas/menu/rotas/dependência do Bazzuca no backoffice; serviço `bazzuca-api`, rota
`/api/bazzuca` e build do `bazzuca-react` na infra; submodule `BazzucaMedia/`; menções ao Bazzuca no
backend (só comentários/mensagem — formato do JWT mantido); regras (constitution 1.7.0, `CLAUDE.md`,
templates, agentes). Build do backoffice passa a usar `tsc -b` (checagem real).

## Constitution Check

| Gate | Status |
|---|---|
| Submodules read-only | ✅ BazzucaMedia é removido inteiro, não editado (alterações locais guardadas antes) |
| Sem dependências legadas | ✅ remove a última |
| Sem multi-tenant / mobile legado | ✅ mobile não muda |
| Estrutura, stack, segurança | ✅ sem código novo; JWT inalterado |
| Commits `fix:` | ✅ |

## Decisões

- Tabelas `clients`, `social_networks`, `posts` mantidas no `migrations.sql` como legado sem uso
  (mesma política do NNews); nada apagado do banco.
- Rotas antigas de campanhas caem no fallback `*` → home (já existe).
- Chaves i18n de campanhas removidas junto com as telas.
