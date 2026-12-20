# Feature Specification: Geração de artigos e imagens por IA (Qwen)

**Feature Branch**: `010-qwen-ai-generation`
**Created**: 2026-12-19
**Status**: Draft
**Input**: "Implemente a criação de arquivos e imagens usando o qwen compativel com a openai. Use outra worktree"

## Contexto

O módulo de notícias próprio (features 004 e 007) não tem IA: a geração por IA do sistema antigo
saiu junto com o NNews. Esta feature devolve ao editor a criação assistida de notícias (texto) e de
imagens (capa e imagens do conteúdo), usando um modelo Qwen acessado por uma interface compatível com
a da OpenAI. Tudo o que a IA produz entra pelas mesmas regras de um artigo ou imagem enviados à mão.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Editor gera um rascunho de notícia a partir de um pedido (Priority: P1)

Um editor (papel `editor`) ou administrador descreve em texto livre a notícia que quer (assunto,
tom, pontos principais) e recebe um rascunho com título, resumo, conteúdo formatado, editoria
sugerida e tags. O rascunho é salvo como notícia em status Rascunho, de autoria do editor, e abre
na tela de edição para revisão antes de qualquer publicação.

**Why this priority**: É o principal ganho de produtividade pedido e entrega valor sozinho, mesmo
sem imagens.

**Independent Test**: Com a IA configurada, pedir "notícia sobre a abertura da temporada de pesca da
tainha" e verificar que surge um rascunho editável, não publicado, com todos os campos preenchidos.

**Acceptance Scenarios**:

1. **Given** um editor logado e a IA configurada, **When** envia um pedido de notícia, **Then** um
   rascunho é criado com título, resumo, conteúdo, editoria existente e tags, e a tela de edição abre.
2. **Given** um rascunho gerado, **When** o editor o abre, **Then** ele continua em Rascunho e só é
   publicado pelo fluxo normal de publicação.
3. **Given** a IA devolve uma editoria que não existe, **When** o rascunho é criado, **Then** ele
   recebe a editoria padrão e o editor é avisado para conferir.
4. **Given** a IA devolve conteúdo com código ativo (scripts, eventos), **When** o rascunho é salvo,
   **Then** o conteúdo é limpo como qualquer HTML enviado pelo editor.

---

### User Story 2 - Editor gera uma imagem por descrição (Priority: P2)

Na edição de uma notícia, o editor descreve a imagem que quer e a usa como capa ou a insere no
conteúdo. A imagem gerada é guardada no armazenamento de arquivos do projeto, como um upload comum.
Ao gerar um rascunho (US1), o editor pode pedir que a capa também seja gerada.

**Why this priority**: Complementa a notícia, mas o editor já consegue enviar imagens à mão.

**Independent Test**: Na edição de uma notícia, pedir "barco de pesca artesanal ao amanhecer" e
definir o resultado como capa; a capa aparece na notícia e no app Conecta após publicação.

**Acceptance Scenarios**:

1. **Given** uma notícia em edição, **When** o editor descreve uma imagem e confirma, **Then** vê a
   prévia e pode usá-la como capa ou inseri-la no conteúdo.
2. **Given** um pedido de rascunho com a opção "gerar capa", **When** o rascunho é criado, **Then**
   ele já tem capa; se só a imagem falhar, o rascunho é criado sem capa e o editor é avisado.
3. **Given** o armazenamento de arquivos desligado, **When** o editor abre a edição, **Then** a opção
   de gerar imagem não aparece.

---

### User Story 3 - Editor pede revisão de uma notícia existente (Priority: P3)

O editor pede à IA uma alteração numa notícia (ex.: "deixe mais curto", "corrija a gramática") e
recebe uma **proposta**; a notícia só muda se ele aceitar. Descartar não altera nada.

**Why this priority**: Útil, mas o editor pode editar o texto diretamente.

**Independent Test**: Pedir "resuma em 3 parágrafos" numa notícia, ver a proposta lado a lado com o
texto atual, descartar e confirmar que nada mudou; repetir aceitando e confirmar a alteração.

**Acceptance Scenarios**:

1. **Given** uma notícia, **When** o editor pede uma revisão, **Then** vê a proposta e o texto atual
   para comparar, sem que a notícia seja alterada.
2. **Given** uma proposta, **When** o editor aceita, **Then** os campos propostos substituem os do
   formulário e são gravados ao salvar, pelas regras normais.

---

### Edge Cases

- IA não configurada (sem chave): os botões de IA não aparecem e as rotas de IA respondem que o
  recurso está desligado.
- Provedor fora do ar, lento ou com resposta inválida: o editor recebe mensagem clara, nenhum
  rascunho incompleto é gravado e ele pode tentar de novo.
- Pedido vazio ou longo demais: recusado antes de chamar a IA.
- Limite diário do usuário atingido: pedido recusado com aviso de quando volta a ser possível.
- Pedido recusado pelo provedor por política de conteúdo: mensagem ao editor, nada gravado.
- Imagem gerada em formato ou tamanho não aceito pelo armazenamento: tratada como falha de imagem.
- Usuário sem papel `editor` nem administrador: não vê os botões e as rotas recusam o acesso.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Editores e administradores MUST poder gerar um rascunho de notícia a partir de um pedido
  em texto livre, com título, resumo, conteúdo formatado, editoria e tags preenchidos.
- **FR-002**: O rascunho gerado MUST ser gravado em status Rascunho, com o editor da sessão como
  autor, e passar pelas mesmas regras de um artigo criado à mão (limpeza do HTML, slug único, tags,
  validação de campos).
- **FR-003**: A editoria devolvida pela IA MUST ser validada contra as editorias existentes;
  inexistente → editoria padrão com aviso ao editor.
- **FR-004**: Editores e administradores MUST poder gerar uma imagem por descrição e usá-la como capa
  ou inseri-la no conteúdo; a imagem MUST ser guardada no armazenamento de arquivos do projeto.
- **FR-005**: Ao gerar um rascunho, o editor MUST poder pedir também a capa; falha só na imagem MUST
  NOT impedir a criação do rascunho.
- **FR-006**: Editores e administradores MUST poder pedir uma revisão de notícia existente e recebê-la
  como proposta, que só altera a notícia se aceita.
- **FR-007**: Toda saída da IA MUST ser tratada como entrada não confiável e validada como entrada de
  usuário.
- **FR-008**: O recurso MUST ficar desligado quando a chave do provedor não estiver configurada; a
  geração de imagem MUST ficar desligada também quando o armazenamento de arquivos estiver desligado.
  O backoffice MUST esconder os botões correspondentes.
- **FR-009**: Cada usuário MUST ter um limite diário de gerações (padrão: 20 de texto e 20 de imagem
  por dia) e cada chamada um tempo máximo (padrão: 60 s texto, 120 s imagem).
- **FR-010**: A chave do provedor MUST existir só nos secrets do ambiente, nunca no código, no
  frontend ou em respostas da API.
- **FR-011**: As funções de IA MUST ficar disponíveis apenas no backoffice; o app Conecta e o mobile
  legado MUST NOT ser alterados.
- **FR-012**: O sistema MUST registrar cada geração (usuário, tipo, data, sucesso ou falha) para
  controlar o limite diário e permitir auditoria, sem guardar a chave do provedor.

### Key Entities

- **Pedido de geração**: registro de uma chamada à IA — usuário, tipo (artigo, imagem, revisão),
  data/hora, resultado (sucesso/falha) e, se houver, a notícia ou imagem resultante. Usado para o
  limite diário e auditoria.
- **Proposta de revisão**: título, resumo e conteúdo sugeridos para uma notícia; não é gravada, vive
  só até o editor aceitar ou descartar.
- Notícia, editoria, tag e imagem são as entidades já existentes do módulo de notícias.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um editor obtém um rascunho de notícia completo e editável em menos de 1 minuto após
  enviar o pedido, em 95% das tentativas com o provedor disponível.
- **SC-002**: 100% dos rascunhos gerados ficam em Rascunho; nenhum é publicado sem ação do editor.
- **SC-003**: 0 ocorrências de código ativo no conteúdo gravado a partir de saídas da IA.
- **SC-004**: Uma imagem gerada fica disponível como capa em menos de 2 minutos após o pedido.
- **SC-005**: Com a IA desligada, 0 botões de IA aparecem e o restante do módulo de notícias funciona
  sem diferença.
- **SC-006**: Nenhuma revisão altera uma notícia sem aceite explícito do editor.

## Assumptions

- "Arquivos" no pedido foi entendido como **artigos** (notícias) do módulo de notícias, já que
  "imagens" no mesmo pedido e a extensão de IA prevista para o módulo tratam de artigo + capa.
- Provedor: modelos Qwen (Alibaba Cloud Model Studio/DashScope) acessados pelo endpoint compatível
  com OpenAI; URL base, modelo de texto, modelo de imagem e chave são configuráveis por ambiente.
  Sem SDK intermediário nem serviços legados (zTools, NNews).
- O idioma do conteúdo gerado é português do Brasil, e o contexto do pedido inclui que o site é da
  ABIPESCA (setor pesqueiro).
- Permissão segue a política já existente de notícias: papel `editor` ou administrador.
- O armazenamento de imagens reutiliza o upload de imagens de notícias já existente (incluindo a URL
  pública estável para imagens no conteúdo).
- Revisão por IA cobre título, resumo e conteúdo; editoria e tags continuam editadas à mão.
- Fora do escopo: geração de outros tipos de arquivo (PDF, documentos), IA no app Conecta ou no
  mobile, geração em lote e conversa contínua com a IA.
