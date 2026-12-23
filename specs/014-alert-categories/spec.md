# Feature Specification: Categoria nos alertas e filtro por categoria no app

**Feature Branch**: `014-alert-categories`
**Created**: 2026-12-23
**Status**: Draft
**Input**: User description: "Preciso que inclua a categoria nos alertas. Alertas tb podem ser separados por categoria. Inclua os alertas no app, podendo ser filtrados por categoria, baseado no prototipo C:\repos\Abipesca\design\prototipo-conecta"

## Contexto

A feature 013 criou os alertas para associados (tipos Avulso, Notícia e Externo, com ícone e cor) e a aba
Alertas do app ABIPESCA Conecta. Esta feature acrescenta a **categoria** ao alerta e, no app, os **chips
de filtro por categoria** e o **rótulo da categoria** em cada alerta, como na tela "Seus alertas." do
protótipo (`design/prototipo-conecta`, `ScreenAlerts`: chips "Todos · Mercado · Setor · Regulação" e o
rótulo em caixa alta acima do título). Também liga o **sino do cabeçalho** do app à aba Alertas, como no
protótipo.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Editor define a categoria do alerta (Priority: P1)

Ao criar ou editar um alerta no backoffice, o editor escolhe a categoria do alerta entre as categorias já
cadastradas para as notícias (por exemplo, "Mercado"). A categoria é opcional. Ao criar o alerta pelo
cadastro da notícia, ou escolher uma notícia num alerta do tipo Notícia, a categoria da notícia é
sugerida e o editor pode trocá-la. A lista de alertas do backoffice mostra a categoria de cada alerta e
permite filtrar por ela.

**Why this priority**: sem a categoria gravada no alerta não existe filtro nem rótulo no app; é a base
das demais histórias.

**Independent Test**: criar no backoffice um alerta Avulso com a categoria "Mercado" e outro sem
categoria; a lista de alertas mostra "Mercado" no primeiro e "Sem categoria" no segundo, e o filtro por
"Mercado" mostra só o primeiro.

**Acceptance Scenarios**:

1. **Given** um editor na tela "Novo alerta", **When** ele escolhe a categoria "Mercado" e salva,
   **Then** o alerta fica gravado com a categoria "Mercado" e ela aparece na lista e na pré-visualização.
2. **Given** um editor na tela "Novo alerta", **When** ele salva sem escolher categoria, **Then** o
   alerta é gravado sem categoria (aceito, sem erro).
3. **Given** um alerta do tipo Notícia, **When** o editor escolhe uma notícia da categoria "Mercado",
   **Then** a categoria "Mercado" é preenchida automaticamente e pode ser alterada antes de salvar.
4. **Given** o formulário da notícia com a seção "Criar alerta para esta notícia" ativa, **When** o
   editor salva a notícia, **Then** o alerta criado recebe a categoria escolhida na seção (por padrão, a
   categoria da própria notícia).
5. **Given** um alerta já publicado, **When** o editor troca a categoria e salva, **Then** a nova
   categoria passa a valer na lista e no app (o push já enviado não é reenviado).
6. **Given** a lista de alertas do backoffice, **When** o editor filtra por uma categoria, **Then** só
   aparecem os alertas dessa categoria.

---

### User Story 2 - Associado filtra os alertas por categoria no app (Priority: P1)

Na aba Alertas do app, abaixo do título "Seus alertas.", o associado vê uma fileira de chips rolável na
horizontal: "Todos" seguido das categorias que têm alertas no período exibido. Ao tocar numa categoria,
a lista mostra só os alertas dela; "Todos" volta a mostrar a lista completa. Cada alerta mostra o nome da
categoria em caixa alta, na cor do alerta, acima da mensagem, com o ponto amarelo de "novo" ao lado
quando ainda não foi visto.

**Why this priority**: é o pedido principal do usuário para o app e o que o protótipo mostra.

**Independent Test**: com alertas de "Mercado" e de outra categoria publicados, abrir a aba Alertas,
tocar no chip "Mercado" e confirmar que só os alertas de Mercado aparecem e que cada um mostra o rótulo
"MERCADO".

**Acceptance Scenarios**:

1. **Given** alertas publicados nas categorias "Mercado" e "Regulação" e um sem categoria, **When** o
   associado abre a aba Alertas, **Then** vê os chips "Todos", "Mercado" e "Regulação" (nessa ordem,
   "Todos" selecionado) e os três alertas na lista.
2. **Given** a aba Alertas aberta, **When** o associado toca em "Mercado", **Then** a lista mostra só os
   alertas de Mercado, o chip fica destacado e os demais alertas somem da lista.
3. **Given** o filtro "Mercado" ativo, **When** o associado toca em "Todos", **Then** a lista completa
   volta, incluindo os alertas sem categoria.
4. **Given** um alerta com categoria, **When** ele aparece na lista, **Then** mostra o nome da categoria
   em caixa alta na cor do alerta; um alerta sem categoria não mostra rótulo.
5. **Given** um filtro de categoria ativo e nenhum alerta novo nela, **When** a lista é carregada,
   **Then** aparece a mensagem de lista vazia própria do filtro ("Nenhum alerta nesta categoria.").
6. **Given** um filtro ativo, **When** o associado toca em "Marcar tudo como lido", **Then** todos os
   alertas são marcados como lidos (não só os do filtro), como hoje.
7. **Given** o associado sai da aba Alertas e volta, **When** a aba abre de novo, **Then** o filtro
   volta para "Todos".
8. **Given** o app sem conexão, **When** o associado abre a aba Alertas com alertas já carregados antes,
   **Then** os chips e o filtro funcionam sobre os alertas guardados no aparelho.

---

### User Story 3 - Sino do cabeçalho leva aos alertas (Priority: P2)

No cabeçalho do app (Feed), como no protótipo, um ícone de sino leva à aba Alertas e mostra um ponto
quando há alertas não lidos.

**Why this priority**: completa a presença dos alertas no app conforme o protótipo, mas a aba inferior
"Alertas" já dá acesso; é complemento.

**Independent Test**: com um alerta não lido, abrir o Feed, ver o ponto no sino, tocar nele e chegar à
aba Alertas.

**Acceptance Scenarios**:

1. **Given** o associado no Feed com alertas não lidos, **When** olha o cabeçalho, **Then** o sino
   mostra um ponto de aviso.
2. **Given** o associado no Feed, **When** toca no sino, **Then** abre a aba Alertas.
3. **Given** todos os alertas lidos, **When** o associado olha o cabeçalho, **Then** o sino aparece sem
   o ponto.

---

### Edge Cases

- **Categoria excluída depois do alerta**: o alerta continua existindo e passa a ser tratado como "sem
  categoria" (some o rótulo e ele só aparece em "Todos"); a exclusão da categoria não é bloqueada por
  causa de alertas.
- **Categoria renomeada**: o alerta mostra sempre o nome atual da categoria.
- **Subcategorias**: o alerta pode receber qualquer categoria cadastrada, inclusive subcategoria; no app
  o chip e o rótulo usam o nome da categoria escolhida (sem agrupar pela categoria-mãe).
- **Muitas categorias**: a fileira de chips rola na horizontal; não há limite de chips.
- **Nenhuma categoria nos alertas**: a fileira de chips não aparece (só haveria "Todos").
- **Categoria inexistente enviada ao salvar**: o salvamento é recusado com a mensagem "Categoria não
  encontrada."
- **Alertas anteriores a esta feature**: ficam sem categoria, sem migração de dados.
- **Notícia trocada num alerta do tipo Notícia**: a categoria sugerida só é preenchida automaticamente
  se o editor ainda não tiver escolhido outra manualmente.
- **Push**: a notificação não muda (continua sem categoria no texto); tocar nela abre o mesmo destino
  de hoje.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Todo alerta MUST poder ter zero ou uma categoria, escolhida entre as categorias de notícias
  já cadastradas no backoffice.
- **FR-002**: As telas de criar e editar alerta do backoffice MUST oferecer a escolha da categoria
  (com a opção "Sem categoria") e mostrar a categoria na pré-visualização.
- **FR-003**: Em alertas do tipo Notícia, ao escolher a notícia, o sistema MUST sugerir a categoria da
  notícia, sem sobrescrever uma escolha manual do editor.
- **FR-004**: A seção "Criar alerta para esta notícia" do formulário da notícia MUST permitir escolher a
  categoria do alerta, com a categoria da notícia como valor inicial.
- **FR-005**: A lista de alertas do backoffice MUST mostrar a categoria de cada alerta e permitir filtrar
  por categoria.
- **FR-006**: O sistema MUST recusar salvar um alerta com categoria inexistente, com a mensagem
  "Categoria não encontrada."
- **FR-007**: A exclusão de uma categoria MUST continuar permitida; os alertas dela passam a ficar sem
  categoria.
- **FR-008**: O feed de alertas do associado MUST informar, para cada alerta, a categoria (identificador
  e nome atual) ou a ausência dela.
- **FR-009**: A aba Alertas do app MUST mostrar a fileira de chips "Todos" + categorias presentes nos
  alertas carregados, em ordem alfabética, com "Todos" selecionado ao abrir a aba; a fileira MUST ficar
  oculta quando nenhum alerta tiver categoria.
- **FR-010**: Ao escolher um chip de categoria, a lista MUST mostrar só os alertas daquela categoria;
  "Todos" MUST mostrar todos, inclusive os sem categoria.
- **FR-011**: Cada alerta com categoria MUST mostrar o nome da categoria em caixa alta, na cor do
  alerta, acima da mensagem, ao lado do indicador de "novo".
- **FR-012**: Com filtro ativo e lista vazia, o app MUST mostrar "Nenhum alerta nesta categoria.".
- **FR-013**: "Marcar tudo como lido" MUST continuar marcando todos os alertas, independente do filtro.
- **FR-014**: O filtro MUST funcionar também sobre os alertas guardados no aparelho quando o app estiver
  sem conexão.
- **FR-015**: O cabeçalho do Feed do app MUST ter um sino que abre a aba Alertas e mostra um ponto quando
  houver alertas não lidos.
- **FR-016**: Textos novos do app e do backoffice MUST existir em português e inglês.

### Key Entities

- **Alerta**: ganha o vínculo opcional com uma **Categoria**; os demais atributos (tipo, mensagem,
  ícone, cor, notícia, link, situação, envio de push) não mudam.
- **Categoria**: a mesma categoria das notícias (nome, categoria-mãe opcional); passa a ser usada também
  para classificar alertas.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um editor consegue criar um alerta com categoria em menos de 1 minuto, sem sair da tela de
  alerta ou do formulário da notícia.
- **SC-002**: No app, o associado chega aos alertas de uma categoria com no máximo 2 toques a partir do
  Feed (sino ou aba Alertas, depois o chip).
- **SC-003**: A troca de filtro atualiza a lista na hora, sem nova espera de carregamento.
- **SC-004**: 100% dos alertas com categoria exibem o rótulo da categoria no app, e 100% dos alertas
  aparecem em "Todos".
- **SC-005**: A tela de alertas do app corresponde ao protótipo `ScreenAlerts` (chips, rótulo em caixa
  alta, ponto de novo) na revisão visual.

## Assumptions

- **Categorias reaproveitadas das notícias**: o usuário renomeou "Editoria" para "Categoria" na feature
  012; os alertas usam esse mesmo cadastro, sem uma lista separada só para alertas. Os chips do protótipo
  ("Mercado", "Setor", "Regulação") passam a existir quando essas categorias forem cadastradas (hoje só
  existe "Mercado").
- **Categoria opcional**: "podem ser separados por categoria" foi lido como opcional; alertas sem
  categoria aparecem só em "Todos".
- **Ícone e cor continuam escolhidos pelo editor**: a categoria não impõe ícone nem cor (no protótipo a
  cor vinha do tipo; aqui o editor já escolhe ambos desde a 013).
- **Sem preferências de push por categoria**: o associado não escolhe quais categorias recebem push;
  todas continuam gerando notificação. Fica para uma feature futura, se pedida.
- **Filtro feito no app** sobre os alertas já carregados (até 90 dias, como hoje); não há busca por
  categoria no servidor para o associado.
- **"Inclua os alertas no app"** foi entendido como completar a tela conforme o protótipo (chips,
  rótulo e sino do cabeçalho), já que a aba Alertas existe desde a 013.
- O backoffice continua restrito a editores e administradores; nenhuma permissão nova.
- O app mobile legado (`mobile/`) não muda.
