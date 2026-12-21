# Feature Specification: Backoffice e App Conecta em containers independentes

**Feature Branch**: `011-split-front-containers`  
**Created**: 2026-12-19  
**Status**: Draft  
**Input**: User description: "Separe o backoffice e o app pwa em containers separados. Faça isso em outro worktree"

## Contexto

Hoje o backoffice e o app ABIPESCA Conecta já são publicados por containers próprios, mas o container
do backoffice ainda é a única porta de entrada do ambiente local: ele encaminha as chamadas do app para
a API e também entrega o próprio app. Assim, o app não funciona sem o backoffice no ar, e qualquer
mudança ou falha no backoffice afeta os associados. Esta feature torna os dois front-ends
**independentes**: cada um tem a sua própria porta de acesso e fala diretamente com a API, sem passar
pelo outro.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Associado usa o app sem depender do backoffice (Priority: P1)

O associado abre o ABIPESCA Conecta pelo endereço do app, entra com a sua conta e lê as notícias. Tudo
funciona mesmo que o backoffice esteja parado, sendo reconstruído ou com erro.

**Why this priority**: é o objetivo da separação — o app dos associados não pode cair por causa do
painel administrativo.

**Independent Test**: subir só a API, o banco e o app; abrir o app pelo seu endereço, fazer login e
listar as notícias.

**Acceptance Scenarios**:

1. **Given** API e app no ar e backoffice parado, **When** o associado abre o endereço do app, **Then**
   o app carrega e o login e a lista de notícias funcionam.
2. **Given** o app no ar, **When** o associado acessa a raiz do endereço do app, **Then** é levado à
   tela inicial do app.
3. **Given** o app instalado como PWA, **When** uma nova versão do app é publicada, **Then** o aviso de
   "Nova versão disponível" continua aparecendo como antes.

---

### User Story 2 - Administrador usa o backoffice sem depender do app (Priority: P1)

O administrador ou editor abre o backoffice pelo seu endereço, entra e gerencia usuários, papéis e
notícias, mesmo que o app esteja parado.

**Why this priority**: mesma independência no sentido oposto; hoje o backoffice nem sobe sem o app.

**Independent Test**: subir só a API, o banco e o backoffice; abrir o backoffice, fazer login e abrir a
lista de notícias.

**Acceptance Scenarios**:

1. **Given** API e backoffice no ar e app parado, **When** o administrador abre o endereço do
   backoffice, **Then** o painel carrega e todas as telas funcionam.
2. **Given** um link antigo em `/admin/...`, **When** é aberto no endereço do backoffice, **Then**
   continua redirecionando para o mesmo caminho em `/backoffice/...`.
3. **Given** o backoffice no ar, **When** alguém acessa `/app` pelo endereço do backoffice, **Then** o
   app **não** é entregue por ali (o app tem o seu próprio endereço).

---

### User Story 3 - Equipe sobe e atualiza cada front-end separadamente (Priority: P2)

Quem desenvolve ou opera o ambiente consegue subir, reconstruir ou parar o backoffice e o app um sem o
outro, e sabe em que endereço cada um responde.

**Why this priority**: agiliza o desenvolvimento e o deploy, mas depende das histórias 1 e 2.

**Independent Test**: reconstruir só o app com o ambiente no ar e confirmar que o backoffice segue
respondendo sem reinício.

**Acceptance Scenarios**:

1. **Given** o ambiente completo no ar, **When** só o app é reconstruído, **Then** o backoffice
   continua disponível sem interrupção (e vice-versa).
2. **Given** a documentação do projeto, **When** alguém a consulta, **Then** encontra o endereço local
   de cada front-end e como subir cada um.

---

### Edge Cases

- **API fora do ar**: cada front-end mostra o seu erro habitual de conexão; um front-end parado não
  muda esse comportamento no outro.
- **Sessão compartilhada no ambiente local**: com endereços (portas) diferentes, o navegador separa os
  dados de cada front-end, então o login feito no backoffice não vale automaticamente no app local (e
  vice-versa). Em produção os dois continuam no mesmo domínio, e a sessão segue compartilhada.
- **Porta já ocupada** na máquina: a porta de cada front-end pode ser trocada por configuração do
  ambiente, sem editar arquivos versionados.
- **Usuários com o PWA instalado** apontando para o endereço de produção: nada muda para eles.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O app MUST ser acessível localmente por um endereço próprio (porta própria), sem passar
  pelo container do backoffice.
- **FR-002**: O app MUST encaminhar sozinho as chamadas à API (mesmo caminho `/api/abipesca` usado
  hoje), sem depender do backoffice.
- **FR-003**: O backoffice MUST deixar de entregar ou encaminhar o app e MUST continuar encaminhando as
  suas próprias chamadas à API.
- **FR-004**: Backoffice e app MUST poder ser iniciados, reconstruídos e parados um sem o outro; nenhum
  dos dois pode exigir o outro para subir.
- **FR-005**: O backoffice MUST manter os redirecionamentos atuais (`/admin/...` → `/backoffice/...`,
  raiz → `/backoffice/`); o app MUST redirecionar a sua raiz para `/app/`.
- **FR-006**: O comportamento do PWA (escopo `/app/`, aviso de nova versão, nenhuma resposta da API
  guardada pelo service worker, regras de cache de arquivos) MUST permanecer igual.
- **FR-007**: As portas locais de cada front-end MUST ser configuráveis pelo arquivo de ambiente, com
  valores padrão documentados (backoffice continua na 80).
- **FR-008**: Em produção, os endereços públicos (`/backoffice`, `/admin`, `/app`, `/api/abipesca`) MUST
  continuar iguais, com cada caminho roteado direto para o seu serviço.
- **FR-009**: A documentação do projeto (CLAUDE.md, constitution via `/speckit.constitution`, README e
  exemplo de ambiente) MUST descrever os dois front-ends independentes e corrigir referências antigas
  (imagem única `abipesca-web`, serviço `nginx`).

### Key Entities

- **Front-end backoffice**: painel administrativo; responde em `/backoffice` na sua própria porta e
  encaminha `/api/abipesca` para a API.
- **Front-end app (Conecta)**: PWA dos associados; responde em `/app` na sua própria porta e encaminha
  `/api/abipesca` para a API.
- **API**: serviço único consumido pelos dois front-ends; não muda nesta feature.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Com o backoffice parado, 100% das telas do app (login e notícias) funcionam pelo endereço
  do app.
- **SC-002**: Com o app parado, 100% das telas do backoffice funcionam pelo endereço do backoffice.
- **SC-003**: Reconstruir um dos front-ends causa 0 segundos de indisponibilidade no outro.
- **SC-004**: Todos os links públicos atuais (`/backoffice`, `/admin/...`, `/app`) continuam
  respondendo em produção sem mudança percebida pelos usuários.
- **SC-005**: Uma pessoa nova no projeto sobe o ambiente local e acessa os dois front-ends em menos de
  10 minutos seguindo só a documentação.

## Assumptions

- "Containers separados" significa front-ends **independentes** (escolha do usuário): sem gateway
  único; cada front-end publica a sua porta e fala com a API diretamente.
- Portas locais padrão: backoffice na 80 (como hoje) e app numa porta própria (sugestão: 8081),
  ambas sobrescrevíveis pelo `.env`.
- A perda de sessão compartilhada entre backoffice e app **no ambiente local** (portas diferentes) é
  aceita; em produção o domínio é o mesmo e a sessão continua compartilhada pela mesma chave.
- Produção já roteia cada caminho para o seu serviço pelo ingress; só os manifestos que existirem
  precisam ser conferidos/ajustados, sem mudança de domínio.
- Backend, banco de dados e código das telas (React) não mudam; a mudança é de infraestrutura e
  documentação.
- O trabalho é feito na worktree `C:\repos\Abipesca-wt-011`, sem tocar na cópia principal.
