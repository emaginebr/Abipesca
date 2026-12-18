# Feature Specification: App ABIPESCA Conecta (PWA em /app)

**Feature Branch**: `005-conecta-pwa`
**Created**: 2026-12-18
**Status**: Draft
**Input**: User description: "Existe um prototipo em @design\prototipo-conecta, preciso que crie um app PWA usando a rota /app baseado nesse prototipo"

## Contexto

O protótipo navegável em `design/prototipo-conecta/` define o app **ABIPESCA Conecta** (14 telas, PT e
EN, identidade verde/amarelo, Poppins + Inter). Hoje ele é só apresentação, com dados fictícios. Esta
feature transforma o protótipo num **app instalável (PWA)** servido em `/app`, para associados usarem
no celular e no computador. Ele assume o papel do app mobile MAUI, que é legado.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Associado entra e lê as notícias (Priority: P1)

O associado abre `/app`, vê a abertura, entra com e-mail e senha, recebe as boas-vindas e navega pelo
feed de notícias, filtra por editoria e abre uma matéria.

**Why this priority**: é o núcleo do app e já tem dados reais (login e notícias do backend próprio).

**Independent Test**: com um usuário cadastrado e notícias publicadas, abrir `/app` no celular,
entrar, filtrar o feed e abrir uma matéria; conferir que o conteúdo é o real.

**Acceptance Scenarios**:

1. **Given** um visitante sem sessão, **When** abre `/app`, **Then** vê a abertura e, ao tocar, a tela
   de login.
2. **Given** e-mail e senha válidos, **When** entra, **Then** vê as boas-vindas e segue para o feed;
   credenciais inválidas mostram mensagem clara sem revelar qual campo errou.
3. **Given** o feed, **When** o associado escolhe uma editoria, **Then** vê só as notícias dela, das
   mais recentes para as mais antigas, carregando mais ao rolar.
4. **Given** uma notícia, **When** o associado a abre, **Then** vê título, capa, autor, data, conteúdo
   formatado e tags, e pode voltar ao feed.
5. **Given** uma notícia restrita a um papel que o associado não tem, **When** ele a procura, **Then**
   ela não aparece.

---

### User Story 2 - App instalável e utilizável sem rede (Priority: P1)

O associado instala o app na tela inicial e o usa como um aplicativo; sem conexão, continua vendo o
que já carregou.

**Why this priority**: é o que torna o protótipo um "app" e substitui o app nativo.

**Independent Test**: instalar pelo navegador (Android e desktop; no iPhone pelo "Adicionar à Tela de
Início"), abrir em tela cheia, desligar a rede e reabrir.

**Acceptance Scenarios**:

1. **Given** um navegador compatível, **When** o associado abre `/app`, **Then** pode instalá-lo com o
   nome, ícone e cores da ABIPESCA, e ele abre em tela cheia direto em `/app`.
2. **Given** o app aberto antes com rede, **When** abre sem conexão, **Then** a interface carrega, as
   últimas notícias vistas aparecem e um aviso indica que está offline.
3. **Given** uma nova versão publicada, **When** o associado abre o app, **Then** vê o aviso "Nova
   versão disponível" com opção de atualizar.
4. **Given** o app instalado, **When** o associado visita o painel em `/admin`, **Then** o painel não
   é afetado pelo app (escopos separados).

---

### User Story 3 - Explorar e buscar (Priority: P2)

O associado usa a tela Explorar para buscar notícias por texto e navegar por editorias e tags.

**Why this priority**: amplia o uso das notícias reais, mas o feed já entrega o essencial.

**Independent Test**: buscar um termo presente em uma notícia publicada e abrir o resultado.

**Acceptance Scenarios**:

1. **Given** a tela Explorar, **When** o associado digita um termo, **Then** vê as notícias visíveis
   que o contêm, ou uma mensagem de "nada encontrado".
2. **Given** uma tag numa matéria, **When** o associado a toca, **Then** vê as notícias daquela tag.

---

### User Story 4 - Perfil, idioma e sair (Priority: P2)

O associado vê seu perfil (nome, e-mail), troca o idioma PT/EN de todo o app, altera a senha e sai.

**Why this priority**: conta e idioma são esperados; o app funciona sem isso por um tempo.

**Independent Test**: trocar para EN e conferir os textos de todas as telas; sair e conferir que volta
ao login e que o conteúdo protegido não fica acessível.

**Acceptance Scenarios**:

1. **Given** o seletor PT/EN, **When** o associado troca, **Then** todo o texto da interface muda e a
   escolha é lembrada no próximo acesso.
2. **Given** o perfil, **When** o associado sai, **Then** a sessão termina e o app volta ao login.
3. **Given** a sessão expirada, **When** o associado usa o app, **Then** volta ao login sem erro técnico.

---

### Edge Cases

- Notícia sem capa → layout do protótipo sem imagem, sem espaço vazio quebrado.
- Feed sem notícias (módulo recém-criado começa vazio) → estado vazio amigável, não erro.
- Rede caindo no meio do carregamento → mensagem e opção de tentar de novo.
- Tela estreita (320 px) e larga (desktop) → layout legível; no desktop a coluna central não estica
  além de uma largura confortável.
- Idioma EN com notícias escritas só em PT → interface em EN, conteúdo como foi publicado.
- Pontos de atenção do protótipo corrigidos nas telas entregues: textos sem tradução e fonte da
  barra de status.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O app MUST ficar em `/app`, separado do painel em `/admin`, e seguir o visual e a
  navegação do protótipo (cores, fontes, ilustrações, barra inferior, cabeçalhos, transições), com as
  adaptações de FR-008 e sem a moldura de apresentação (celular desenhado, botão "Reiniciar").
- **FR-002**: O app MUST ser instalável (nome, ícones, cores, abre em tela cheia em `/app`), funcionar
  offline com a interface e as últimas notícias vistas, e avisar quando houver nova versão.
- **FR-003**: Login MUST usar as contas reais do backend próprio; o conteúdo do app (exceto abertura e
  login) MUST exigir sessão; "Esqueci minha senha" MUST usar a recuperação de senha existente.
- **FR-004**: Feed, matéria, busca, editorias e tags MUST usar as notícias reais do módulo de notícias,
  respeitando a visibilidade por papel; editorias = categorias.
- **FR-005**: Todo texto da interface MUST existir em PT e EN; a escolha MUST persistir.
- **FR-006**: O conteúdo das notícias MUST ser exibido com segurança (sem executar código embutido).
- **FR-007**: SSO e "Criar conta" do protótipo MUST ser omitidos ou levar a uma explicação, nunca a um
  botão que não faz nada. [Padrão assumido: "Criar conta" leva ao cadastro existente; SSO omitido.]
- **FR-008**: As telas de BI (visão geral, espécies, comparar, mapa) e de Alertas ficam **fora desta
  entrega** (decisão do usuário, 2026-12-18): a barra inferior tem só Notícias, Explorar e Perfil; o
  sino de alertas do cabeçalho é omitido. Nenhum dado fictício aparece no app.
- **FR-009**: O app MUST ser acessível: contraste da marca adequado, alvos de toque ≥ 44 px, textos
  alternativos nas imagens, navegação por teclado no desktop.

### Key Entities

- **Sessão do associado**: usuário logado, papéis, idioma escolhido.
- **Notícia / Editoria / Tag**: do módulo de notícias existente (só leitura no app).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um associado instala o app e lê uma notícia real em menos de 1 minuto a partir do link.
- **SC-002**: Com rede móvel comum, a primeira tela útil aparece em até 3 s no primeiro acesso e em até
  1 s nos acessos seguintes.
- **SC-003**: Sem conexão, o app abre e mostra as últimas notícias vistas em 100% das tentativas
  após um acesso online.
- **SC-004**: 100% dos textos da interface trocam ao mudar PT/EN.
- **SC-005**: Auditoria de PWA e acessibilidade do navegador sem erros críticos.
- **SC-006**: Comparando com as capturas em `design/prototipo-conecta/capturas/`, as telas entregues
  (abertura, login, boas-vindas, feed, matéria, explorar, perfil)
  mantêm cores, fontes, hierarquia e navegação.

## Assumptions

- O app reaproveita o frontend do projeto (mesma base técnica do painel), com escopo e manifesto
  próprios em `/app`; detalhes de estrutura ficam no plano.
- Notícias e login vêm do backend próprio; nenhum serviço legado (NNews, NAuth) é usado.
- A tela de boas-vindas mostra dados reais simples (nome do associado, quantidade de notícias novas na
  semana) em vez dos números fictícios.
- Notificações push ficam fora do escopo.
- BI de mercado e Alertas virão numa feature futura, quando houver fonte de dados real.
- O app mobile MAUI segue legado e não é alterado.
