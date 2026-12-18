# Research: Remover o padrão multi-tenant

## R1 — Efeito da ausência de `tenant_id` nos legados

- **Decision**: remover a claim e aceitar a quebra de NNews/Bazzuca (FR-006).
- **Rationale**: decisão do usuário; os submodules serão descontinuados. Comportamento observado no
  código dos legados: o `NAuthHandler` valida o token com o secret padrão quando não há `tenant_id`
  (autenticação passa), mas `TenantContext` do NNews e do Bazzuca lança exceção quando não há claim
  nem cabeçalho `X-Tenant-Id` → chamadas a artigos/redes sociais falham.
- **Alternatives considered**: enviar `X-Tenant-Id` pelo painel; adiar a remoção — rejeitadas pelo
  usuário.

## R2 — Tokens já emitidos

- **Decision**: nada a fazer.
- **Rationale**: o backend próprio nunca lê `tenant_id`; tokens antigos continuam válidos até expirar.

## R3 — Configuração residual em ambientes

- **Decision**: remover a propriedade `TenantId` de `JwtSettings`.
- **Rationale**: o binder de configuração ignora chaves desconhecidas; um ambiente que ainda defina
  `Jwt__TenantId` sobe normalmente.

## R4 — Registros históricos

- **Decision**: manter `specs/001-own-backend-auth/` e os Sync Impact Reports anteriores como estão.
- **Rationale**: são histórico; reescrevê-los apagaria o rastro das decisões.
