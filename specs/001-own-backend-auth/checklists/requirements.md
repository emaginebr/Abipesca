# Specification Quality Checklist: Backend próprio com autenticação substituindo o NAuth

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-17
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [x] Success criteria are technology-agnostic (no implementation details)
- [x] All acceptance scenarios are defined
- [x] Edge cases are identified
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification

## Notes

- A seção "Contexto" cita pastas e serviços existentes (NAuth, zTools, NNews, Bazzuca, `admin/`,
  `mobile/`) porque a feature é a substituição de um sistema existente; não há escolha de
  tecnologia na spec. Stack (.NET 8 + JWT via `dotnet-auth`) fica para o `/speckit.plan`.
- Decisões tomadas por padrão (sem marcadores de esclarecimento), revisáveis em `/speckit.clarify`:
  migrar usuários do NAuth preservando ids e senhas; app mobile no escopo (P3); provedor de e-mail
  transacional próprio para recuperação de senha; zTools continua rodando só enquanto o NNews o usar.
- Restrição forte para o plano: o formato da sessão é ditado pelo `NAuthHandler` usado por NNews e
  Bazzuca (issuer `NAuth`, audience `NAuth.API`, HS256, claim `userId` long, `isAdmin`, roles,
  `tenant_id`) — conflita com as claims padrão da skill `dotnet-auth` e precisa ser tratado no plano.
