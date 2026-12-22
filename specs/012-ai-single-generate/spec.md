# Feature Specification: Geração completa de notícia por IA num único botão

**Feature Branch**: `012-ai-single-generate`
**Created**: 2026-12-22
**Status**: Draft
**Input**: "O 'Gerar conteúdo com IA' deve ser um botão único, ao abrir o modal deve ter uma opção de gerar imagem tb. Essa opção deve gerar tudo: título, slug, resumo, Conteúdo, Categoria (Editoria) e Tags. Tudo isso baseado em um único prompt. Deve deixar pronto para salvar"

## Contexto

A feature 010 trouxe a IA para as notícias do backoffice, mas espalhada: um botão "Gerar com IA" na
lista de artigos (que já **grava** um rascunho no banco e abre a edição), botões "Gerar imagem com IA"
separados para a capa e para o conteúdo, e "Revisar com IA" na edição. O editor quer um único ponto de
entrada: um botão que abre um modal, recebe **um** pedido em texto livre e, opcionalmente, gera também
a imagem de capa, preenchendo **todos** os campos do formulário da notícia, sem salvar nada até o
editor clicar em Salvar.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Editor gera a notícia inteira a partir de um pedido (Priority: P1)

O editor (papel `editor` ou admin) clica em "Gerar com IA", descreve a notícia num único campo e
confirma. O formulário da notícia é preenchido com título, slug, resumo, conteúdo, editoria e tags.
Nada é gravado: o editor revisa, ajusta se quiser e clica em Salvar, como numa notícia escrita à mão.

**Why this priority**: É o pedido central e entrega valor sem a imagem.

**Independent Test**: Numa notícia nova, gerar "abertura da temporada da pesca da tainha em SC";
conferir os seis campos preenchidos, que a lista de artigos não ganhou nenhum item, e que Salvar cria
a notícia em Rascunho.

**Acceptance Scenarios**:

1. **Given** um editor numa notícia nova e a IA de texto disponível, **When** envia um pedido no
   modal, **Then** título, slug, resumo, conteúdo, editoria e tags são preenchidos no formulário e o
   modal fecha.
2. **Given** o formulário preenchido pela IA, **When** o editor ainda não salvou, **Then** nenhuma
   notícia nova existe na lista e sair da tela avisa sobre alterações não salvas.
3. **Given** o formulário preenchido pela IA, **When** o editor clica em Salvar, **Then** a notícia é
   gravada pelas regras normais (validação, limpeza do HTML, status Rascunho).
4. **Given** a IA sugere uma editoria que não existe, **When** o formulário é preenchido, **Then** a
   editoria fica na padrão (ou vazia, se não houver padrão) e o editor é avisado para conferir.
5. **Given** a IA sugere tags novas, **When** o formulário é preenchido, **Then** elas aparecem como
   tags do formulário e só passam a existir quando a notícia for salva.
6. **Given** o botão está na lista de artigos, **When** o editor gera, **Then** ele é levado ao
   formulário de notícia nova já preenchido, sem rascunho gravado.

---

### User Story 2 - Editor gera também a imagem de capa no mesmo pedido (Priority: P2)

No mesmo modal, o editor marca "Gerar imagem de capa". A partir do mesmo pedido, além dos textos, a
capa é gerada e aparece no formulário, pronta para ser salva junto com a notícia.

**Why this priority**: Completa a notícia, mas o editor ainda pode enviar a capa à mão.

**Independent Test**: Gerar com a opção marcada; a prévia da capa aparece no formulário; salvar e
confirmar que a notícia tem capa.

**Acceptance Scenarios**:

1. **Given** a IA de imagem disponível e a opção marcada, **When** o editor gera, **Then** o formulário
   recebe os textos e a capa.
2. **Given** a opção marcada, **When** só a imagem falha (ou o limite diário de imagens acabou),
   **Then** os textos são preenchidos mesmo assim e o editor é avisado de que a capa não foi gerada.
3. **Given** a IA de imagem indisponível (desligada, sem armazenamento ou sem cota), **When** o modal
   abre, **Then** a opção aparece desabilitada com o motivo.

---

### User Story 3 - Pontos de entrada de IA unificados (Priority: P3)

O editor encontra um só botão de IA: "Gerar com IA". Os botões "Gerar imagem com IA" da capa,
"Gerar imagem com IA" do conteúdo e "Revisar com IA" deixam de existir (decisão Q1: A).

**Independent Test**: Percorrer lista e edição de artigos e contar os botões de IA visíveis.

**Acceptance Scenarios**:

1. **Given** a lista de artigos e a tela de edição, **When** o editor procura a geração por IA,
   **Then** encontra um único botão de IA, "Gerar com IA".
2. **Given** a tela de edição, **When** o editor procura gerar imagem de capa, imagem no conteúdo ou
   revisar o texto por IA, **Then** essas opções não existem mais (a capa por IA só vem pelo modal único).

---

### Edge Cases

- **Formulário já preenchido**: se houver conteúdo no formulário (notícia existente ou campos
  digitados), o modal avisa que a geração substitui título, slug, resumo, conteúdo, editoria, tags e,
  se marcada a opção, a capa; o editor confirma antes.
- **Notícia já publicada**: o slug não pode mudar depois da primeira publicação; a geração mantém o
  slug atual e preenche os demais campos.
- **Slug duplicado**: se o slug sugerido já existir, a validação normal ao salvar aponta o conflito
  (como hoje para slugs digitados).
- **Limite diário de texto esgotado ou IA desligada**: o botão aparece desabilitado com o motivo, ou
  não aparece se a IA não estiver configurada.
- **Falha da IA de texto**: nada no formulário muda; o editor vê a mensagem de erro e pode tentar de
  novo sem perder o pedido digitado.
- **Editor fecha o modal durante a geração**: o resultado que chegar depois é descartado.
- **Capa gerada mas notícia não salva**: a imagem fica no armazenamento sem uso, como um upload de
  capa abandonado hoje.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O backoffice MUST oferecer um único botão "Gerar com IA" para gerar notícias, disponível
  na lista de artigos e no formulário de notícia (nova ou existente), só para quem pode editar notícias.
- **FR-002**: O botão MUST abrir um modal com um único campo de pedido em texto livre e a opção
  "Gerar imagem de capa".
- **FR-003**: A partir do pedido, o sistema MUST preencher no formulário: título, slug, resumo,
  conteúdo formatado, editoria (escolhida entre as existentes) e tags.
- **FR-004**: A geração MUST NOT gravar a notícia: o resultado só é persistido quando o editor clica
  em Salvar, com as mesmas validações e limpeza de HTML de uma notícia escrita à mão.
- **FR-005**: Com a opção de imagem marcada, o sistema MUST gerar a capa a partir do mesmo pedido e
  colocá-la no formulário, com prévia.
- **FR-006**: Se a capa falhar, os textos MUST ser preenchidos mesmo assim, com aviso ao editor.
- **FR-007**: Sobrescrever campos já preenchidos MUST exigir confirmação do editor.
- **FR-008**: O slug de uma notícia já publicada MUST NOT ser alterado pela geração.
- **FR-009**: Editoria sugerida inexistente MUST cair na editoria padrão (ou ficar vazia) com aviso.
- **FR-010**: A geração MUST respeitar os limites diários de texto e imagem já existentes, mostrando
  o saldo restante no modal.
- **FR-011**: Ao gerar a partir da lista de artigos, o editor MUST ser levado ao formulário de notícia
  nova já preenchido, sem rascunho criado.
- **FR-012**: Os botões "Gerar imagem com IA" (capa e conteúdo) e "Revisar com IA" MUST ser removidos;
  o único ponto de IA no backoffice é o botão "Gerar com IA".
- **FR-013**: Textos novos de interface MUST existir em português e inglês.

### Key Entities

- **Pedido de geração**: texto livre do editor + opção de gerar capa.
- **Sugestão de notícia**: título, slug, resumo, conteúdo, editoria, tags e (opcional) capa; existe
  apenas no formulário até ser salva.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Com um único pedido, o editor obtém os seis campos (título, slug, resumo, conteúdo,
  editoria, tags) preenchidos em 100% das gerações bem-sucedidas.
- **SC-002**: Do clique em "Gerar com IA" até o formulário pronto para salvar, o editor faz no máximo
  3 ações (abrir, escrever o pedido, confirmar).
- **SC-003**: Nenhuma notícia é criada no banco sem o editor clicar em Salvar (0 rascunhos órfãos
  gerados pela IA).
- **SC-004**: Quando só a capa falha, os textos ainda chegam ao formulário em 100% dos casos.
- **SC-005**: Há exatamente um botão de IA em cada tela de artigos (lista e formulário).

## Assumptions

- A IA e os limites diários da feature 010 continuam valendo; esta feature muda o fluxo e a interface,
  não o provedor nem as cotas.
- A capa gerada é guardada no armazenamento de arquivos no momento da geração (como um upload de capa
  comum) para poder ser exibida e salva com a notícia.
- O slug é sugerido a partir do título gerado, seguindo as mesmas regras de slug usadas hoje.
- O app Conecta e o mobile não mudam.
- A remoção dos botões é só na interface; recursos de backend que ficarem sem uso podem ser removidos
  no planejamento, desde que nada mais dependa deles.
