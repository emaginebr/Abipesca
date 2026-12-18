# Feature Specification: Separar backoffice e app

**Feature Branch**: `006-split-backoffice-app`
**Created**: 2026-12-18
**Status**: Draft
**Input**: User description: "Preciso refatorar e separar o app e o admin. Pode chamar o app de backoffice. Então altere a constitution para ao inves de usar a pasta frontend, usar as pastas backoffice e app"

## Contexto

Hoje um único projeto web (`frontend/`) contém duas aplicações diferentes:

- o **painel administrativo** (usuários, papéis, notícias, mídia), usado pela equipe da ABIPESCA;
- o **app ABIPESCA Conecta** (PWA dos associados), criado na feature 005.

Esta feature separa os dois em projetos independentes: o painel passa a se chamar **backoffice**
(pasta `backoffice/`) e o app dos associados fica em **`app/`**. A constitution deixa de citar
`frontend/` e passa a definir as duas pastas.

> Interpretação adotada: "backoffice" é o painel administrativo (hoje `/admin`, passa a
> `/backoffice`) e "app" é o Conecta (continua em `/app`), conforme as pastas pedidas.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Equipes trabalham em cada aplicação de forma independente (Priority: P1)

Quem desenvolve o painel ou o app consegue instalar, rodar, testar e gerar cada um sem depender do
outro; uma falha num não impede a entrega do outro.

**Why this priority**: é o objetivo da refatoração. Hoje a falha de build do painel (dependência
legada `bazzuca-react`) impede a imagem de produção inteira, inclusive o app.

**Independent Test**: em cada pasta, instalar dependências, rodar testes e gerar o build sem
tocar na outra pasta.

**Acceptance Scenarios**:

1. **Given** a pasta `app/`, **When** se instala, testa e gera o app, **Then** tudo funciona sem
   arquivos de `backoffice/`.
2. **Given** a pasta `backoffice/`, **When** se instala e gera o painel, **Then** o resultado é o
   mesmo de antes da separação (mesmas telas e rotas internas, agora sob `/backoffice`).
3. **Given** que o build do backoffice falhe, **When** se gera o app, **Then** o app continua sendo
   gerado.

---

### User Story 2 - Usuários não percebem a mudança (Priority: P1)

Administradores e associados continuam acessando as mesmas aplicações, com a mesma sessão e o
mesmo comportamento; o painel passa a ter o endereço `/backoffice`, e os endereços antigos continuam
funcionando.

**Why this priority**: refatoração não pode quebrar o uso nem links já enviados (ex.: e-mail de
redefinição de senha).

**Independent Test**: após o deploy, abrir o painel e o app, entrar, navegar e usar um link de
redefinição de senha.

**Acceptance Scenarios**:

1. **Given** um administrador, **When** acessa o painel, **Then** encontra as mesmas telas e
   funcionalidades.
2. **Given** um associado com o app instalado, **When** o abre após a mudança, **Then** o app
   continua funcionando e se atualiza normalmente.
3. **Given** um link de redefinição de senha enviado antes da mudança (sob `/admin`), **When** é
   aberto, **Then** redireciona e leva à tela de redefinição em `/backoffice`.
4. **Given** um administrador com `/admin` nos favoritos, **When** o abre, **Then** chega ao
   backoffice em `/backoffice`.

---

### User Story 3 - Regras do projeto refletem a nova estrutura (Priority: P2)

A constitution, o `CLAUDE.md`, os templates do Spec Kit e as instruções dos agentes citam
`backoffice/` e `app/`, e não mais `frontend/`.

**Why this priority**: as regras guiam as próximas features; sem isso, novas mudanças voltariam a
usar `frontend/`.

**Independent Test**: buscar `frontend/` nos documentos de regras e instruções — só referências
históricas restam.

**Acceptance Scenarios**:

1. **Given** a constitution, **When** lida, **Then** a estrutura de pastas mostra `backoffice/` e
   `app/`, cada um com sua seção, e o agente de frontend é responsável pelos dois.

### Edge Cases

- Código usado pelos dois (sessão/login): cada aplicação mantém sua cópia ou compartilha um pacote
  comum — sem que um dependa da pasta do outro.
- Sessão compartilhada: entrar no painel continua valendo no app e vice-versa (mesma origem).
- Histórico do git: arquivos movidos mantêm histórico (movidos, não recriados).
- Documentos de features anteriores (`specs/001`–`005`) continuam citando `frontend/`; não são
  reescritos.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O painel administrativo MUST ficar em `backoffice/` e o app dos associados em `app/`,
  como projetos independentes (dependências, configuração, testes e build próprios); a pasta
  `frontend/` deixa de existir.
- **FR-002**: Nenhuma das duas pastas MUST depender de arquivos da outra.
- **FR-003**: O backoffice MUST responder em `/backoffice` e o app continua em `/app` (decisão do
  usuário, 2026-12-18). Qualquer endereço sob `/admin` MUST redirecionar para o equivalente sob
  `/backoffice` (mesmo caminho e parâmetros), mantendo favoritos e links já enviados funcionando. O
  link dos novos e-mails de redefinição de senha MUST apontar para `/backoffice`.
- **FR-004**: Telas, rotas internas, sessão compartilhada e comportamento de ambos MUST permanecer
  iguais; o app instalado MUST continuar funcionando e recebendo atualizações.
- **FR-005**: A imagem de produção MUST conter as duas aplicações; o build de cada uma MUST ser
  separado, de modo que uma falha no backoffice fique isolada e identificável.
- **FR-006**: A constitution MUST ser emendada (estrutura de pastas, seções por componente,
  responsabilidades dos agentes, checklists) e `CLAUDE.md`, templates do Spec Kit e instruções dos
  agentes MUST citar `backoffice/` e `app/`.
- **FR-007**: Todos os testes existentes MUST continuar passando nas novas pastas.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% das telas do painel e do app funcionam após a mudança, como antes.
- **SC-002**: Cada aplicação é instalada, testada e gerada a partir só da sua pasta.
- **SC-003**: 0 referências a `frontend/` em constitution, `CLAUDE.md`, templates e agentes (exceto
  registros históricos).
- **SC-004**: 100% dos testes automatizados existentes passam.
- **SC-005**: 100% dos endereços antigos sob `/admin` testados chegam à tela equivalente do
  backoffice.

## Assumptions

- "Backoffice" = painel administrativo; "app" = Conecta (ver Contexto).
- Nenhuma funcionalidade nova; a falha de build pré-existente do painel (`bazzuca-react`) não é
  corrigida aqui, só isolada para não bloquear o app.
- A feature 005 (app Conecta), ainda não commitada, entra junto nesta branch.
- Submodules não são alterados.
