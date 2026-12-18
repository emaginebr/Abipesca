# Feature Specification: Remover o padrão multi-tenant do Abipesca

**Feature Branch**: `002-remove-multi-tenant`
**Created**: 2026-12-18
**Status**: Draft
**Input**: User description: "Remove qualquer referencia a multi tenant. Não deve usar esse pattern mais. Altere apenas nesse projeto, os outros submodules serão todos descontinuados"

## Contexto

O Abipesca é uma instalação única (uma organização, um banco). Mesmo assim, o código próprio do
projeto carrega um resquício do padrão multi-tenant herdado do NAuth: o token de acesso leva um
identificador de "tenant", configurável por ambiente, que só existe para satisfazer os serviços
legados de conteúdo (NNews) e de redes sociais (Bazzuca). Esses serviços são submodules e serão
descontinuados; eles não fazem parte desta mudança.

Referências encontradas no projeto (fora dos submodules):

- Backend próprio: configuração do tenant, emissão do identificador no token e teste correspondente.
- Infraestrutura: variável de ambiente do tenant no `docker-compose.yml` e no `.env.example`.
- Documentação: constitution (regras de token e variáveis de ambiente) e `CLAUDE.md`.
- Ferramental de agentes (`.claude/`): tem menções, mas fica fora do escopo (FR-007).

Painel (`admin/`) e app mobile (`mobile/`) não têm referências.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Projeto sem o conceito de tenant (Priority: P1)

Como mantenedor do Abipesca, quero que o código, a configuração e a documentação do projeto não
mencionem mais tenants, para que ninguém (pessoa ou agente) reintroduza esse padrão e para que a
configuração de um ambiente novo não peça um valor que não tem significado no negócio.

**Why this priority**: é o objetivo direto do pedido.

**Independent Test**: buscar "tenant" (sem diferenciar maiúsculas) em todo o repositório, excluindo
submodules, `.claude/` e o histórico de specs; o resultado deve ser vazio (salvo o registro histórico da
emenda na constitution).

**Acceptance Scenarios**:

1. **Given** o repositório atualizado, **When** se busca "tenant" fora dos submodules, **Then** não
   há ocorrências em código, configuração, infraestrutura ou documentação ativa.
2. **Given** um ambiente novo, **When** se segue o `.env.example`, **Then** nenhuma variável de
   tenant é pedida.
3. **Given** um usuário que entra no painel, **When** ele recebe o token de acesso, **Then** o token
   não traz identificador de tenant.
4. **Given** o backend, **When** ele sobe sem nenhuma configuração de tenant, **Then** sobe
   normalmente e o login funciona.

---

### User Story 2 - Regra impedindo o padrão no futuro (Priority: P2)

Como mantenedor, quero que a constitution proíba explicitamente o padrão multi-tenant, para que
novas funcionalidades não o reintroduzam.

**Why this priority**: evita regressão; depende pouco da US1.

**Independent Test**: a constitution contém uma regra explícita proibindo multi-tenant, e o
checklist de plano (Constitution Check) verifica isso.

**Acceptance Scenarios**:

1. **Given** a constitution, **When** um agente planeja uma funcionalidade, **Then** encontra a
   regra "sem multi-tenant" e um item correspondente no Constitution Check.

---

### Edge Cases

- Tokens já emitidos (com o identificador de tenant) continuam válidos até expirar; o backend
  ignora o identificador.
- Telas de artigos e de redes sociais do painel deixam de funcionar, pois os serviços legados exigem
  o identificador de tenant (aceito — ver FR-006).
- Registros históricos (specs da feature 001 e o Sync Impact Report da constitution) citam tenant
  como fato passado; não são reescritos.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O token emitido pelo backend próprio MUST NOT conter identificador de tenant.
- **FR-002**: O backend MUST NOT ter configuração, constante ou teste relacionados a tenant, e MUST
  subir sem nenhuma variável de tenant.
- **FR-003**: `docker-compose.yml` e `.env.example` MUST NOT declarar variáveis de tenant para os
  serviços do projeto.
- **FR-004**: Constitution e `CLAUDE.md` MUST NOT descrever tenant como parte do token ou da
  configuração, e a constitution MUST proibir explicitamente o padrão multi-tenant (incluindo um item
  no Constitution Check do plano).
- **FR-005**: Nenhum arquivo de submodule (NAuth, NNews, zTools, BazzucaMedia, nauth-react,
  nnews-react) MUST ser alterado.
- **FR-006**: A remoção é imediata, mesmo que as telas de artigos e de redes sociais do painel parem
  de funcionar: os serviços legados NNews/Bazzuca exigem o identificador de tenant e serão
  descontinuados (decisão do usuário, 2026-12-18). O painel MUST NOT enviar tenant por nenhum outro
  canal.
- **FR-007**: O ferramental de agentes em `.claude/` (skills e agentes compartilhados) fica fora do
  escopo e não é alterado (decisão do usuário, 2026-12-18).

### Key Entities

- **Token de acesso**: identifica o usuário (id, nome, e-mail, papéis, administrador); deixa de ter
  identificador de organização/tenant.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 0 ocorrências de "tenant" em código, configuração e documentação ativa do projeto
  (excluindo submodules, `.claude/` e registros históricos).
- **SC-002**: Um ambiente novo sobe a partir do `.env.example` sem nenhuma variável de tenant e o
  login funciona na primeira tentativa.
- **SC-003**: 100% dos testes do backend passam após a mudança.
- **SC-004**: 0 arquivos alterados dentro de submodules.

## Assumptions

- O Abipesca atende uma única organização; não há plano de voltar a isolar dados por cliente.
- Os submodules NAuth, NNews, zTools, BazzucaMedia, nauth-react e nnews-react serão descontinuados e
  ficam fora do escopo, mesmo que internamente usem tenant.
- Registros históricos (specs anteriores, Sync Impact Reports) não são reescritos.
- O app mobile é legado e não tem referências a tenant; não é alterado.
