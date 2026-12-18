# Feature Specification: Notícias no backend próprio

**Feature Branch**: `004-news-backend`
**Created**: 2026-12-18
**Status**: Draft
**Input**: User description: "Implemente as noticias no backend usando a skill /dotnet-news"

## Contexto

As notícias do Abipesca hoje dependem do serviço legado NNews, que será descontinuado e já está
parcialmente quebrado (sem tenant e sem o serviço de arquivos antigo). Esta feature cria o módulo de
notícias **dentro do backend próprio**, seguindo o desenho da skill `dotnet-news`. O escopo é **só o
backend** (as telas do painel ficam para uma feature seguinte).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Editor publica uma notícia (Priority: P1)

Um editor cria uma notícia com título, resumo, conteúdo formatado, categoria, tags e imagem de capa,
salva como rascunho, revisa e publica. A notícia ganha um endereço amigável (slug) a partir do título.

**Why this priority**: sem criar e publicar, não existe módulo de notícias.

**Independent Test**: com um usuário editor, criar categoria e notícia, publicar e consultá-la pelas
rotas de administração; sem nenhum serviço legado no ar.

**Acceptance Scenarios**:

1. **Given** um editor autenticado, **When** cria uma notícia com título e conteúdo, **Then** ela fica
   em rascunho, com o editor como autor e um slug único derivado do título.
2. **Given** um rascunho, **When** o editor publica, **Then** a notícia passa a publicada com data de
   publicação definida.
3. **Given** um usuário sem papel de editor nem de administrador, **When** tenta criar, alterar ou
   apagar, **Then** recebe acesso negado.
4. **Given** um conteúdo com código malicioso (scripts, eventos, links `javascript:`), **When** é
   salvo, **Then** o conteúdo gravado não contém nada disso e a formatação permitida é mantida.
5. **Given** duas notícias com o mesmo título, **When** ambas são criadas, **Then** recebem slugs
   diferentes.

---

### User Story 2 - Leitor encontra e lê notícias (Priority: P1)

Um visitante, logado ou não, lista as notícias publicadas, filtra por categoria ou tag, busca por
texto e abre uma notícia pelo slug.

**Why this priority**: é o valor final do módulo para o público.

**Independent Test**: sem autenticação, listar, filtrar, buscar e abrir pelo slug; conferir que nada
fora do público aparece.

**Acceptance Scenarios**:

1. **Given** notícias publicadas, em rascunho, agendadas e arquivadas, **When** um anônimo lista,
   **Then** vê só as publicadas, da mais recente para a mais antiga, paginadas.
2. **Given** uma notícia restrita a um papel, **When** um anônimo ou um usuário sem esse papel a
   procura (lista, busca, filtro ou slug), **Then** ela não aparece e o slug responde "não encontrado".
3. **Given** um usuário com o papel, **When** procura a mesma notícia, **Then** consegue lê-la.
4. **Given** filtros de categoria, tag e texto, **When** usados juntos, **Then** o resultado respeita
   todos ao mesmo tempo.
5. **Given** uma categoria com subcategorias, **When** o leitor filtra por ela, **Then** vê também as
   notícias das subcategorias.

---

### User Story 3 - Organização do conteúdo (Priority: P2)

O editor mantém categorias em árvore e tags; tags novas são criadas na hora ao digitar na notícia, e
duas tags podem ser mescladas.

**Why this priority**: necessário para navegação, mas o fluxo básico funciona com uma categoria.

**Independent Test**: criar categorias pai/filha, tentar ciclos e exclusões bloqueadas, criar tags pela
notícia e mesclar duas tags.

**Acceptance Scenarios**:

1. **Given** uma categoria, **When** o editor tenta torná-la filha de si mesma ou de uma descendente,
   **Then** a operação é recusada.
2. **Given** uma categoria com notícias ou subcategorias, **When** o editor tenta apagá-la, **Then** a
   exclusão é recusada com explicação.
3. **Given** uma notícia com tags digitadas que não existem, **When** é salva, **Then** as tags são
   criadas uma única vez (sem duplicar por maiúsculas/espaços).
4. **Given** duas tags, **When** o editor mescla a origem no destino, **Then** as notícias da origem
   passam ao destino, sem duplicar vínculo, e a origem deixa de existir.

---

### User Story 4 - Agendamento automático (Priority: P2)

O editor agenda uma notícia para uma data futura e ela é publicada sozinha quando a data chega.

**Why this priority**: recurso esperado de CMS; no legado nunca funcionou.

**Independent Test**: agendar para poucos minutos à frente e conferir a publicação sem ação manual.

**Acceptance Scenarios**:

1. **Given** uma notícia agendada para daqui a alguns minutos, **When** o horário passa, **Then** ela
   aparece para os leitores em até 1 minuto, sem ação humana.
2. **Given** uma data no passado, **When** o editor tenta agendar, **Then** a operação é recusada.
3. **Given** a rotina de publicação executada várias vezes, **When** não há nada vencido, **Then**
   nada muda.

---

### User Story 5 - Imagens das notícias (Priority: P3)

O editor envia a imagem de capa e imagens para o conteúdo, que ficam no armazenamento de arquivos do
projeto.

**Why this priority**: melhora a notícia, mas ela existe sem imagem.

**Independent Test**: enviar imagem válida e inválida; com o armazenamento desligado, o envio responde
indisponível e o resto do módulo funciona.

**Acceptance Scenarios**:

1. **Given** uma imagem válida (jpeg, png, webp ou gif até 5 MB), **When** o editor envia, **Then**
   recebe o endereço para usar na capa ou no conteúdo.
2. **Given** arquivo de outro tipo, disfarçado ou maior que 5 MB, **When** enviado, **Then** é
   recusado antes de ir ao armazenamento.
3. **Given** o armazenamento não configurado, **When** o editor envia, **Then** recebe "serviço
   indisponível" e as demais operações seguem normais.
4. **Given** um conteúdo com imagem de endereço externo, **When** salvo, **Then** a imagem externa é
   removida e as do armazenamento do projeto são mantidas.

### Edge Cases

- Slug pedido pelo editor já em uso → sufixo numérico; slug de notícia já publicada não muda mais.
- Despublicar (voltar a rascunho) e arquivar uma notícia publicada.
- Busca com texto vazio ou só espaços → lista normal.
- `pageSize` acima do máximo → limitado ao máximo; página além do fim → lista vazia.
- Autor removido/inativo → a notícia continua, exibindo o nome que tinha.
- Papel restrito que deixa de existir → a notícia continua restrita a esse slug (não vira pública).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST implementar o módulo seguindo a skill `dotnet-news` (modelo, regras, rotas
  e testes), dentro do backend próprio, sem multi-tenant e sem nenhum serviço legado.
- **FR-002**: Criar, alterar, publicar, agendar, despublicar, arquivar e apagar notícias, categorias e
  tags MUST exigir papel de editor **ou** administrador; o autor MUST vir da sessão.
- **FR-003**: Leitura pública MUST mostrar só notícias publicadas com data já alcançada e, se restritas
  a papéis, só a quem tem um deles; anônimo nunca vê notícia restrita. A regra MUST ser a mesma em
  lista, filtros, busca e leitura por slug.
- **FR-004**: O conteúdo MUST ser sanitizado no servidor ao gravar.
- **FR-005**: Slugs de notícias, categorias e tags MUST ser únicos e gerados pelo sistema.
- **FR-006**: Notícias agendadas MUST ser publicadas automaticamente em até 1 minuto após a data.
- **FR-007**: Imagens MUST passar pelo armazenamento do projeto com tipo e tamanho validados; o módulo
  MUST funcionar com o armazenamento desligado (só o envio de imagem fica indisponível).
- **FR-008**: Listagens MUST ser paginadas e aceitar filtros combinados (categoria com descendentes,
  tag, texto; e status nas rotas de administração).
- **FR-009**: O módulo MUST começar vazio: o conteúdo do NNews não é migrado nem alterado, e as
  tabelas novas não conflitam com as do NNews, que continuam no banco sem uso pelo módulo novo
  (decisão do usuário, 2026-12-18).
- **FR-010**: Os papéis `editor` MUST poder ser atribuídos pelo administrador pela gestão de papéis já
  existente.

### Key Entities

- **Notícia**: título, slug, resumo, conteúdo, formato (HTML ou Markdown), status (rascunho, revisão,
  agendada, publicada, arquivada), data de publicação, capa, categoria, autor, tags, papéis.
- **Categoria**: título, slug, descrição, categoria pai (árvore).
- **Tag**: título, slug.
- **Restrição por papel**: notícia ↔ slug de papel.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um editor cria e publica uma notícia com categoria, tags e capa sem depender de nenhum
  serviço legado.
- **SC-002**: Em testes automatizados, 0 notícias restritas, não publicadas ou futuras aparecem para
  anônimos em qualquer forma de leitura.
- **SC-003**: 0 conteúdos gravados contêm scripts, atributos de evento ou links `javascript:`.
- **SC-004**: 100% das notícias agendadas vencidas são publicadas em até 1 minuto.
- **SC-005**: Listagem pública de até 10.000 notícias responde a primeira página em menos de 1 segundo.
- **SC-006**: Todos os testes obrigatórios da skill `dotnet-news` passam.

## Assumptions

- Escopo só backend; o painel (telas de notícias) troca do NNews para o novo módulo numa feature
  seguinte. Até lá, as telas atuais continuam apontando para o NNews.
- Papel de editor é o slug `editor`, gerido pelos papéis que o backend já tem; administrador também
  escreve.
- Idioma único (pt-BR), sem tradução de notícias.
- Exclusão de notícia é definitiva (sem lixeira).
- O conteúdo legado do NNews fica no banco intocado; decidir o destino dele é assunto de outra feature.
- Geração por IA (extensão opcional da skill) fica fora do escopo.
