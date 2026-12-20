# Feature Specification: Layout do backoffice alinhado à logomarca

**Feature Branch**: `009-backoffice-brand-layout`
**Created**: 2026-12-19
**Status**: Draft
**Input**: User description: "Melhore o layout, aumente as fontes, baseado na logomarca. Use o agente ux-designer, não precisa de aprovação e depois implemente com o react-developer. Implemente em uma worktree separada"

## Escopo

O painel administrativo (backoffice, servido em `/backoffice`) é o alvo desta entrega. O app ABIPESCA
Conecta (`/app`) já segue o protótipo visual próprio e fica fora; o mobile é legado e também fica fora.

A logomarca da ABIPESCA tem duas formas orgânicas (verde-água e amarelo-ouro) sobre o nome
"ABIPESCA" em azul-marinho. A identidade visual do painel deve partir dessas cores e formas.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Leitura confortável em todo o painel (Priority: P1)

Como pessoa que administra o conteúdo, quero textos maiores e mais legíveis em todas as telas, para
trabalhar por longos períodos sem forçar a vista.

**Why this priority**: o pedido explícito do usuário é aumentar as fontes; afeta todas as telas.

**Independent Test**: abrir login, painel inicial, lista e edição de notícias, categorias, tags,
usuários e papéis e conferir que o texto de corpo, tabelas, formulários e menus ficou maior.

**Acceptance Scenarios**:

1. **Given** qualquer tela do painel, **When** ela é aberta em um monitor comum, **Then** o texto de
   corpo tem pelo menos 16 px e nenhum texto de informação útil fica abaixo de 14 px.
2. **Given** formulários e tabelas, **When** são exibidos, **Then** rótulos, campos e células usam a
   nova escala tipográfica, sem cortes nem sobreposição.

---

### User Story 2 - Identidade visual da logomarca (Priority: P1)

Como associado e gestor da ABIPESCA, quero que o painel transmita a marca (cores e formas da
logomarca), para que pareça um produto da associação e não um modelo genérico.

**Why this priority**: o pedido é melhorar o layout "baseado na logomarca".

**Independent Test**: comparar as telas com a logomarca; as cores principais (azul-marinho,
verde-água e amarelo-ouro) aparecem de forma consistente em navegação, botões, destaques e estados.

**Acceptance Scenarios**:

1. **Given** a barra de navegação e o login, **When** exibidos, **Then** usam a paleta da logomarca e
   a logomarca aparece com tamanho e respiro adequados.
2. **Given** botões, links, abas e estados de foco, **When** exibidos, **Then** usam as cores da
   marca com contraste de leitura adequado.

---

### User Story 3 - Layout mais organizado (Priority: P2)

Como pessoa que administra o conteúdo, quero espaçamentos, cartões, cabeçalhos de página e tabelas
mais organizados, para encontrar as ações com rapidez.

**Independent Test**: percorrer as telas e verificar cabeçalho de página padronizado, espaçamento
consistente e ações principais visíveis sem procurar.

**Acceptance Scenarios**:

1. **Given** qualquer página de listagem, **When** exibida, **Then** tem título, descrição curta e
   ação principal no mesmo padrão das demais.
2. **Given** telas estreitas (celular), **When** o painel é usado, **Then** o conteúdo se reorganiza
   sem rolagem horizontal da página.

### Edge Cases

- Modo escuro: a nova paleta precisa funcionar também com o tema escuro existente.
- Textos longos (títulos de notícia, e-mails) não podem quebrar o layout com as fontes maiores.
- O editor de texto rico das notícias deve continuar funcional e legível.
- Nenhuma rota, permissão ou comportamento muda: é uma mudança apenas visual.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O painel DEVE adotar uma escala tipográfica maior, com texto de corpo de no mínimo
  16 px e hierarquia clara de títulos.
- **FR-002**: O painel DEVE usar uma paleta derivada da logomarca (azul-marinho, verde-água,
  amarelo-ouro), aplicada de forma consistente em navegação, botões, links, destaques e estados.
- **FR-003**: As combinações de texto e fundo DEVEM atender contraste WCAG AA (4,5:1 para texto
  normal) nos temas claro e escuro.
- **FR-004**: Login, navegação, painel inicial, telas de notícias (artigos, categorias, tags), usuários
  e papéis DEVEM seguir o novo padrão visual.
- **FR-005**: O layout DEVE continuar responsivo, sem rolagem horizontal da página em larguras a
  partir de 360 px.
- **FR-006**: Nenhuma funcionalidade, rota, texto traduzido ou permissão existente pode ser removido ou
  alterado em comportamento.
- **FR-007**: O direcionamento de design (tokens, escala, componentes) DEVE ser documentado pelo design
  antes da implementação e seguido por ela.

## Success Criteria *(mandatory)*

- **SC-001**: 100% das telas do painel usam texto de corpo com pelo menos 16 px.
- **SC-002**: 100% das combinações de texto principais atendem contraste AA nos dois temas.
- **SC-003**: Todas as telas listadas no FR-004 seguem o mesmo padrão de cabeçalho, cartões e botões.
- **SC-004**: Todos os fluxos existentes (login, criar/editar/publicar notícia, gerir categorias,
  tags, usuários e papéis) continuam funcionando como antes.

## Assumptions

- "Layout" refere-se ao backoffice; o app Conecta e o mobile ficam fora.
- O usuário dispensou aprovação do design: o design gerado segue direto para implementação.
- A logomarca existente não muda; só é aplicada de forma mais destacada.
- Fontes serão carregadas de forma compatível com o funcionamento atual (sem depender de serviços
  externos que exijam consentimento).
