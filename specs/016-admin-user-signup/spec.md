# Feature Specification: Cadastro de usuários só por admin no backoffice

**Feature Branch**: `016-admin-user-signup`
**Created**: 2026-12-23
**Status**: Draft
**Input**: User description: "Usuários não podem se cadastrar no backoffice, apenas um admin pode cadastrar o usuário, tem q adicionar o Novo usuário no menu do backoffice e retirar o cadastre-se"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Admin cadastra um novo usuário pelo menu (Priority: P1)

Um administrador abre o menu **Usuários** do backoffice, escolhe **Novo usuário**, preenche nome,
e-mail, senha inicial e, se quiser, marca como admin e atribui papéis (por exemplo `editor`). Ao
salvar, o usuário passa a existir e já consegue entrar com o e-mail e a senha definidos.

**Why this priority**: sem o cadastro de cadastre-se público, essa passa a ser a única forma de criar
contas pelo backoffice; sem ela ninguém novo consegue acesso.

**Independent Test**: logado como admin, cadastrar um usuário pelo menu Novo usuário e entrar com ele
numa sessão separada.

**Acceptance Scenarios**:

1. **Given** um admin logado, **When** abre o menu Usuários, **Then** vê o item **Novo usuário** ao
   lado de Buscar usuários e Papéis.
2. **Given** o formulário de novo usuário preenchido com dados válidos, **When** o admin salva,
   **Then** o usuário é criado com os papéis e a marcação de admin escolhidos, aparece na busca de
   usuários e o admin vê uma confirmação.
3. **Given** um e-mail que já pertence a outra conta, **When** o admin salva, **Then** nada é criado e
   o formulário mostra que o e-mail já está em uso.
4. **Given** um usuário que não é admin (inclusive um editor), **When** tenta abrir o endereço de novo
   usuário ou criar um usuário diretamente pelo serviço, **Then** o acesso é negado.

---

### User Story 2 - Backoffice sem autocadastro (Priority: P1)

Um visitante que abre o backoffice não encontra mais nenhum convite para se cadastrar: o botão
**Cadastrar** do topo, o link **Cadastre-se** da tela de login e os botões de cadastro da página
inicial somem, e o endereço antigo de cadastro deixa de mostrar o formulário.

**Why this priority**: é a regra pedida — o backoffice é uma área interna e só o admin decide quem entra.

**Independent Test**: sem login, percorrer topo, página inicial e login do backoffice e abrir o
endereço antigo de cadastro.

**Acceptance Scenarios**:

1. **Given** um visitante sem login, **When** vê o topo, a página inicial ou a tela de login do
   backoffice, **Then** só há a opção **Entrar** (e "Esqueci minha senha"), nenhuma de cadastro.
2. **Given** um link antigo para o cadastro do backoffice, **When** o visitante o abre, **Then** é
   levado à tela de login, sem formulário de cadastro.

---

### User Story 3 - Membro sem conta é levado à página de associação (Priority: P2)

Um visitante do app Conecta sem conta toca em **Criar conta** na tela de login e é levado à página
de associação da ABIPESCA, onde pede para ser associado; depois um admin cria a conta dele.

**Independent Test**: no login do app, tocar em Criar conta e conferir que abre a página externa;
abrir o endereço antigo de cadastro do app e conferir que vai ao login.

**Acceptance Scenarios**:

1. **Given** a tela de login do app, **When** o visitante toca em Criar conta, **Then** abre
   `https://abipesca.com.br/seja-um-associado/#formulario` em nova aba e o app continua no login.
2. **Given** um link antigo para o cadastro do app, **When** é aberto, **Then** o visitante vai ao
   login do app, sem formulário de cadastro.

---

### Edge Cases

- Senha inicial fora da regra de senha do sistema: o formulário recusa e explica a regra.
- E-mail com maiúsculas ou espaços: tratado igual ao e-mail já existente em minúsculas (sem duplicar).
- Admin cria outro admin: permitido; a marcação fica visível no formulário e na busca.
- Sessão do admin expira durante o preenchimento: ao salvar, volta ao login sem criar nada pela metade.
- Usuário criado inativo: não consegue entrar até um admin ativá-lo.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O backoffice MUST oferecer, no menu **Usuários** (desktop e mobile), o item **Novo
  usuário**, visível só para admins.
- **FR-002**: O formulário de novo usuário MUST pedir nome, e-mail e senha inicial (com confirmação),
  e permitir marcar admin, ativo (ligado por padrão) e escolher papéis existentes.
- **FR-003**: A criação de usuário pelo backoffice MUST ser permitida apenas a admins; qualquer outra
  pessoa (anônima, membro ou editor) MUST ser recusada.
- **FR-004**: O sistema MUST recusar e-mail já usado por outra conta (sem diferenciar maiúsculas) e
  senhas fora da regra vigente, com mensagem clara no formulário.
- **FR-005**: Após salvar, o admin MUST ver a confirmação e ser levado ao usuário criado (ou à busca),
  e o novo usuário MUST conseguir entrar com o e-mail e a senha definidos.
- **FR-006**: O backoffice MUST remover todas as entradas de autocadastro: botão **Cadastrar** do
  topo (desktop e mobile), link **Cadastre-se** do login e botões de cadastro da página inicial.
- **FR-007**: O endereço antigo de cadastro do backoffice MUST redirecionar para o login.
- **FR-008**: O app Conecta MUST deixar de ter autocadastro: o link de cadastro ("Criar conta") MUST
  abrir a página externa de associação `https://abipesca.com.br/seja-um-associado/#formulario` (nova
  aba), e o endereço antigo de cadastro do app MUST redirecionar para o login do app. Os membros do
  app são usuários cadastrados por um admin no backoffice.
- **FR-009**: O admin MUST definir a senha inicial no formulário e repassá-la ao usuário por fora do
  sistema; nenhum e-mail é enviado na criação.
- **FR-010**: O cadastro público (anônimo) de usuários MUST ser desativado no serviço, de modo que
  nenhuma conta seja criada sem um admin.

### Key Entities

- **Usuário**: nome, e-mail (único), senha, marcação de admin, ativo, papéis. Nenhum campo novo; só
  muda quem pode criá-lo pelo backoffice.
- **Papel**: já existente (ex.: `editor`), atribuído no cadastro.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um admin cadastra um usuário com papel em menos de 1 minuto, sem sair do backoffice.
- **SC-002**: 0 entradas de autocadastro restam no backoffice (topo, menu mobile, página inicial, login,
  endereço antigo).
- **SC-003**: 100% das tentativas de criar usuário por quem não é admin são recusadas.
- **SC-004**: O usuário criado entra no sistema na primeira tentativa com as credenciais recebidas.
- **SC-005**: 0 contas criadas sem um admin, por backoffice, app ou chamada direta ao serviço.

## Assumptions

- "Admin" é o usuário com a marcação de administrador já existente; editores não cadastram usuários.
- O formulário reaproveita os campos e a regra de senha que o sistema já usa (edição de usuário e
  troca de senha).
- Usuários já existentes não mudam; nenhuma migração de dados.
- O app mobile MAUI (legado) fica fora do escopo; se ele ainda chamar o cadastro público, passará a
  receber recusa (aceito, pois está sendo abandonado).
- A página de associação é externa e mantida pela ABIPESCA; o sistema só aponta para ela.
- Login, "Esqueci minha senha" e redefinição de senha continuam iguais no backoffice e no app.
