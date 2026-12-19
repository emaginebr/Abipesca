# Feature Specification: Substituir o NNews pelo módulo de notícias próprio

**Feature Branch**: `007-replace-nnews`
**Created**: 2026-12-18
**Status**: Draft
**Input**: "Substitua o nnews pelo backend criado pela skill /dotnet-news. Deve substituir tb no frontend,
não usando mais o nnews-react. Depois de implementado, remova o submodulos do nnews do projeto"

## Contexto

O backend próprio já tem o módulo de notícias (feature 004) e o app Conecta já o usa. O backoffice
ainda gerencia notícias pelo sistema antigo (NNews), por meio de uma biblioteca de componentes
externa. Esta feature troca as telas de notícias do backoffice para o módulo próprio, desliga o
serviço antigo e remove do repositório o código do NNews e da biblioteca.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Editor gerencia notícias pelo backoffice no módulo próprio (Priority: P1)

Um editor (papel `editor`) ou administrador abre o backoffice e lista, cria, edita, publica,
agenda, despublica, arquiva e exclui notícias, que aparecem no app Conecta.

**Why this priority**: É o objetivo da troca; sem isso o NNews não pode ser desligado.

**Independent Test**: Criar e publicar uma notícia pelo backoffice e vê-la no app Conecta.

**Acceptance Scenarios**:

1. **Given** um editor logado, **When** abre Notícias, **Then** vê a lista paginada com título,
   status, editoria, autor e data, e pode filtrar por status, editoria e texto.
2. **Given** o formulário de notícia, **When** o editor preenche título, resumo, conteúdo, editoria,
   tags, imagem de capa e papéis com acesso, e salva, **Then** a notícia é criada como rascunho.
3. **Given** um rascunho, **When** o editor publica, **Then** ela aparece no app; **When** agenda
   para uma data futura, **Then** só aparece a partir dessa data.
4. **Given** uma notícia publicada, **When** o editor despublica, arquiva, restaura ou exclui,
   **Then** o estado muda e o app reflete a mudança.
5. **Given** um usuário logado sem o papel `editor` e sem ser administrador, **When** tenta abrir
   Notícias, **Then** o menu não aparece e o acesso direto é negado.
6. **Given** o conteúdo com imagens, **When** o editor insere uma imagem, **Then** ela é enviada e
   exibida (quando o armazenamento de arquivos estiver configurado; caso contrário, aviso claro).

---

### User Story 2 - Editor organiza editorias e tags (Priority: P1)

O editor cria, renomeia, aninha e exclui editorias, e cria, renomeia, mescla e exclui tags.

**Why this priority**: As notícias dependem delas; as telas existem hoje e não podem regredir.

**Independent Test**: Criar uma editoria filha, mesclar duas tags e ver o resultado nas notícias.

**Acceptance Scenarios**:

1. **Given** a tela de editorias, **When** o editor cria uma editoria dentro de outra, **Then** a
   árvore mostra a hierarquia.
2. **Given** uma editoria com notícias ou subeditorias, **When** o editor tenta excluí-la, **Then**
   recebe uma mensagem explicando por que não pode.
3. **Given** duas tags, **When** o editor mescla uma na outra, **Then** as notícias passam a ter só a
   tag de destino e a outra deixa de existir.

---

### User Story 3 - Sistema antigo removido (Priority: P2)

O serviço antigo de notícias deixa de rodar, e o código dele e da biblioteca de componentes sai do
repositório.

**Why this priority**: É o pedido explícito; vem depois porque só pode ser feito com as telas novas
funcionando.

**Independent Test**: Subir o ambiente sem o serviço antigo e confirmar que nenhuma tela do
backoffice ou do app chama o endereço antigo.

**Acceptance Scenarios**:

1. **Given** o ambiente local completo, **When** é iniciado, **Then** não existe mais o serviço
   antigo de notícias, e o endereço `/api/nnews` não é mais servido.
2. **Given** o repositório, **When** é clonado, **Then** não contém mais os submodules `NNews/` e
   `nnews-react/`, e nenhum projeto referencia a biblioteca antiga.
3. **Given** o banco existente, **When** a mudança é aplicada, **Then** as tabelas antigas do NNews
   continuam intactas (nenhum dado é apagado).

### Edge Cases

- Notícia restrita a papéis: o backoffice mostra os papéis e o editor pode limpar a restrição.
- Mudança de endereço (slug) de notícia já publicada: o backoffice mostra o erro do servidor.
- Sessão expirada no meio da edição: mensagem clara e retorno ao login, sem perder o texto se possível.
- Armazenamento de arquivos não configurado: envio de imagem mostra aviso, o resto funciona.
- Notícias antigas do NNews: não aparecem no backoffice novo (decisão da feature 004: começar vazio).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O backoffice MUST gerenciar notícias, editorias e tags exclusivamente pelo módulo de
  notícias do backend próprio, cobrindo tudo que o módulo oferece ao editor: lista com filtros e
  paginação, criação, edição, publicação, agendamento, despublicação, arquivamento, restauração,
  envio para revisão, rejeição, exclusão, capa, imagens no conteúdo, tags, editoria e papéis.
- **FR-002**: As telas de notícias MUST ser acessíveis só a quem tem o papel `editor` ou é
  administrador, e o menu MUST esconder o item para os demais.
- **FR-003**: O conteúdo MUST ser editado com um editor de texto rico, e o HTML enviado é
  sanitizado pelo servidor (o backoffice mostra o resultado salvo).
- **FR-004**: A geração de notícias por inteligência artificial do sistema antigo MUST sair (o
  módulo próprio não tem IA; já não funcionava desde a remoção do zTools).
- **FR-005**: O backoffice MUST NOT depender da biblioteca de componentes antiga nem chamar o
  endereço `/api/nnews`.
- **FR-006**: O serviço antigo MUST sair do ambiente local e do proxy, e os submodules `NNews/` e
  `nnews-react/` MUST ser removidos do repositório, depois que as telas novas estiverem prontas.
- **FR-007**: As tabelas antigas do NNews no banco MUST ficar intactas.
- **FR-008**: O app mobile legado MUST NOT ser alterado (decisão do usuário, 2026-12-18). Ele
  continua compilando, mas deixa de mostrar notícias quando o serviço antigo sai; o app Conecta é o
  substituto.
- **FR-009**: Constitution, `CLAUDE.md`, templates e agentes MUST deixar de citar o NNews e o
  `nnews-react` como componentes ativos (histórico pode citar).
- **FR-010**: Textos das telas em pt-BR (e en, se o backoffice já tiver), mensagens de erro claras.

### Key Entities

- **Notícia, Editoria, Tag**: as do módulo de notícias próprio (feature 004); nada novo no banco.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um editor cria, publica e vê no app uma notícia em menos de 3 minutos.
- **SC-002**: 100% das ações de notícia, editoria e tag disponíveis antes (exceto IA) continuam
  disponíveis no backoffice.
- **SC-003**: 0 chamadas ao endereço antigo de notícias a partir do backoffice e do app.
- **SC-004**: 0 referências ativas aos submodules removidos no repositório (fora do histórico).
- **SC-005**: 100% dos testes automatizados existentes passam.

## Assumptions

- Conteúdo antigo do NNews não é migrado (decisão do usuário na feature 004).
- O Bazzuca e o `bazzuca-react` ficam fora desta feature; o build completo do backoffice continua
  dependendo deles.
- O módulo de notícias do backend já cobre as necessidades do editor; se faltar algo pequeno para as
  telas (ex.: listar papéis disponíveis), entra nesta feature.
- Telas seguem o visual atual do backoffice.
- O app mobile legado fica sem notícias após a remoção do serviço antigo (aceito pelo usuário).
