# Feature Specification: Backend próprio com autenticação substituindo o NAuth

**Feature Branch**: `001-own-backend-auth`
**Created**: 2026-12-17
**Status**: Draft
**Input**: User description: "Implemente um backend proprio, não sei se já existe em alguma das pastas, verifique. Não deve usar o NAuth ou zTools nesse projeto, eles são legado. Implemente autenticação usando /dotnet-auth substituindo o NAuth"

## Contexto *(levantamento do repositório em 2026-12-17)*

- **Não existe backend próprio** no Abipesca: fora dos submodules, os únicos projetos .NET são o
  app mobile (`mobile/`). Toda autenticação hoje é feita pelo serviço legado NAuth, que por sua vez
  usa o zTools para enviar o e-mail de recuperação de senha.
- Os serviços de conteúdo (NNews) e de redes sociais (BazzucaMedia) são submodules **somente
  leitura**: eles aceitam apenas credenciais de sessão no formato emitido hoje pelo NAuth e
  identificam o usuário por um identificador numérico. Eles não podem ser alterados neste trabalho.
- Artigos e clientes de redes sociais já gravados referenciam os identificadores numéricos dos
  usuários atuais.
- O painel administrativo (`admin/`) e o app mobile usam o NAuth para login, cadastro, recuperação
  e troca de senha, perfil, busca e edição de usuários e gestão de papéis (roles).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Entrar no painel e continuar usando conteúdo e redes sociais (Priority: P1)

Um administrador abre o painel, entra com e-mail e senha e, com a mesma sessão, gerencia artigos
(NNews) e posts/clientes de redes sociais (Bazzuca) exatamente como hoje — sem perceber que o
NAuth deixou de existir.

**Why this priority**: É o mínimo para desligar o NAuth sem quebrar o painel. Sem isso, nenhuma
outra parte do sistema funciona.

**Independent Test**: Com o NAuth desligado, entrar no painel com um usuário existente, listar e
editar um artigo e um post; sair e confirmar que as telas protegidas voltam a exigir login.

**Acceptance Scenarios**:

1. **Given** um usuário ativo com e-mail e senha válidos, **When** ele entra no painel, **Then** é
   levado à área protegida e permanece conectado até sair ou a sessão expirar.
2. **Given** um usuário conectado, **When** ele abre as telas de artigos e de redes sociais,
   **Then** os dados carregam e as ações (criar, editar, excluir) funcionam como antes.
3. **Given** e-mail inexistente ou senha errada, **When** o usuário tenta entrar, **Then** vê a
   mesma mensagem genérica de credenciais inválidas nos dois casos.
4. **Given** um usuário conectado, **When** ele sai, **Then** as telas protegidas exigem novo login.
5. **Given** um usuário inativo/bloqueado, **When** tenta entrar, **Then** o acesso é negado.

---

### User Story 2 - Usuários existentes mantêm suas contas (Priority: P1)

Quem já usa o sistema continua entrando com o mesmo e-mail e senha, e os artigos e clientes de
redes sociais continuam associados à mesma pessoa.

**Why this priority**: Perder contas ou a autoria do conteúdo existente inviabiliza a troca.

**Independent Test**: Após a migração, entrar com um usuário que já existia, abrir um artigo de
sua autoria e conferir que o autor e os clientes de redes sociais continuam vinculados a ele.

**Acceptance Scenarios**:

1. **Given** um usuário cadastrado no NAuth, **When** a migração é concluída, **Then** ele existe no
   novo backend com o mesmo identificador, nome, e-mail, papéis e situação (ativo/inativo).
2. **Given** um usuário migrado, **When** entra com a senha que já usava, **Then** o login funciona
   sem exigir redefinição de senha.
3. **Given** conteúdo já existente, **When** consultado após a migração, **Then** continua
   atribuído ao mesmo usuário.

---

### User Story 3 - Recuperar e trocar a própria senha (Priority: P2)

Um usuário que esqueceu a senha pede a recuperação, recebe um link por e-mail e define uma nova
senha. Um usuário conectado troca a própria senha informando a atual.

**Why this priority**: Necessário para operar sem suporte manual, mas o sistema funciona sem ele
por algum tempo (um administrador pode redefinir senhas).

**Independent Test**: Pedir recuperação para um e-mail cadastrado, usar o link recebido, definir
nova senha e entrar com ela; depois trocar a senha estando conectado.

**Acceptance Scenarios**:

1. **Given** um e-mail cadastrado, **When** o usuário pede recuperação, **Then** recebe um link de
   uso único que expira em 1 hora.
2. **Given** um e-mail não cadastrado, **When** pede recuperação, **Then** vê a mesma confirmação
   genérica (o sistema não revela se o e-mail existe).
3. **Given** um link válido, **When** define nova senha, **Then** a senha antiga deixa de valer e o
   link não pode ser reutilizado.
4. **Given** um usuário conectado, **When** troca a senha informando a atual corretamente, **Then**
   a nova senha passa a valer; com a senha atual errada, a troca é recusada.

---

### User Story 4 - Cadastro e perfil (Priority: P2)

Uma pessoa cria a própria conta (nome, e-mail, senha) e, depois de entrar, consulta e edita seus
dados de perfil.

**Why this priority**: Faz parte do fluxo atual do painel e do app, mas não bloqueia o uso pelos
administradores existentes.

**Independent Test**: Criar uma conta nova, entrar com ela, editar o nome e conferir a alteração.

**Acceptance Scenarios**:

1. **Given** um e-mail ainda não usado, **When** a pessoa se cadastra com senha válida, **Then** a
   conta é criada sem papel de administrador e ela pode entrar.
2. **Given** um e-mail já cadastrado, **When** alguém tenta se cadastrar com ele, **Then** o
   cadastro é recusado com mensagem clara.
3. **Given** um usuário conectado, **When** edita nome e dados de perfil, **Then** as alterações são
   salvas e exibidas; o e-mail continua único no sistema.

---

### User Story 5 - Administração de usuários e papéis (Priority: P3)

Um administrador busca usuários, edita seus dados, ativa/desativa contas e gerencia papéis
(criar, renomear, excluir e atribuir a usuários).

**Why this priority**: Substitui as telas de usuários e papéis do NAuth; é usado com menos
frequência que login e conteúdo.

**Independent Test**: Como administrador, buscar um usuário por nome/e-mail, atribuir um papel,
desativá-lo e confirmar que ele não consegue mais entrar.

**Acceptance Scenarios**:

1. **Given** um administrador conectado, **When** busca por parte do nome ou e-mail, **Then** vê a
   lista paginada de usuários correspondentes.
2. **Given** um administrador, **When** atribui ou remove um papel de um usuário, **Then** a mudança
   vale a partir da próxima sessão desse usuário.
3. **Given** um usuário sem papel de administrador, **When** tenta acessar a administração de
   usuários ou papéis, **Then** o acesso é negado.
4. **Given** um administrador, **When** desativa um usuário, **Then** esse usuário não consegue mais
   entrar.

---

### User Story 6 - App mobile entra pelo novo backend (Priority: P3)

O usuário do app mobile entra, se cadastra, recupera e troca a senha e edita o perfil pelo novo
backend, com o mesmo comportamento do painel.

**Why this priority**: Fecha a remoção do NAuth em todos os clientes; o painel tem prioridade.

**Independent Test**: No app, entrar com um usuário existente, editar o perfil, sair e entrar de
novo.

**Acceptance Scenarios**:

1. **Given** um usuário válido, **When** entra pelo app, **Then** fica conectado e o app consome o
   conteúdo normalmente.
2. **Given** os mesmos fluxos das histórias 3 e 4, **When** executados no app, **Then** produzem os
   mesmos resultados do painel.

### Edge Cases

- Sessão expirada durante o uso: o usuário é levado ao login e, após entrar, volta à página onde
  estava.
- Sessão emitida por um usuário que depois foi desativado: as próximas tentativas de login são
  recusadas; sessões já emitidas expiram no prazo normal.
- Muitas tentativas de login erradas seguidas para o mesmo e-mail: as tentativas são limitadas
  temporariamente.
- E-mail informado com maiúsculas/minúsculas ou espaços diferentes: tratado como o mesmo e-mail.
- Link de recuperação expirado ou já usado: mensagem clara e opção de pedir outro.
- Usuário do NAuth sem senha definida (ex.: convidado que nunca definiu senha): só entra após usar
  o fluxo de recuperação.
- Falha no envio do e-mail de recuperação: o pedido é registrado e o usuário vê a confirmação
  genérica; o erro fica registrado para a equipe.

## Requirements *(mandatory)*

### Functional Requirements

**Backend próprio**

- **FR-001**: O projeto MUST ter um backend próprio, que passa a ser o único responsável por contas
  de usuário, sessões e papéis.
- **FR-002**: O backend próprio MUST NOT depender do NAuth nem do zTools (nem de seus pacotes,
  clientes ou APIs).
- **FR-003**: Após a conclusão, o painel e o app mobile MUST NOT chamar o NAuth; o serviço NAuth
  MUST poder ser desligado sem quebrar nenhuma funcionalidade.

**Sessões e compatibilidade**

- **FR-004**: O sistema MUST autenticar usuários por e-mail e senha.
- **FR-005**: A credencial de sessão emitida pelo backend próprio MUST ser aceita pelos serviços de
  conteúdo (NNews) e de redes sociais (Bazzuca) sem nenhuma alteração nesses serviços, informando
  a eles o mesmo identificador numérico, nome, e-mail, indicação de administrador e papéis do
  usuário.
- **FR-006**: As sessões MUST expirar em 90 dias por padrão, com prazo ajustável por ambiente.
- **FR-007**: Telas e operações protegidas MUST exigir sessão válida; operações de administração
  MUST exigir papel de administrador.

**Contas e senhas**

- **FR-008**: Pessoas MUST poder criar a própria conta com nome, e-mail único e senha de no mínimo
  8 caracteres; contas novas não recebem papel de administrador.
- **FR-009**: Usuários MUST poder consultar e editar o próprio perfil.
- **FR-010**: Usuários conectados MUST poder trocar a senha informando a senha atual.
- **FR-011**: Usuários MUST poder recuperar a senha por um link enviado ao e-mail cadastrado, de uso
  único e válido por 1 hora; a resposta ao pedido MUST ser a mesma exista ou não o e-mail.
- **FR-012**: Senhas e códigos de recuperação MUST ser armazenados apenas de forma irreversível e
  MUST NOT aparecer em registros, respostas ou mensagens.
- **FR-013**: Login inválido MUST devolver sempre a mesma mensagem genérica, sem revelar se o e-mail
  existe; tentativas repetidas MUST ser limitadas temporariamente.

**Migração**

- **FR-014**: Todos os usuários e papéis do NAuth MUST ser migrados preservando identificador,
  nome, e-mail, situação, indicação de administrador e vínculos de papéis.
- **FR-015**: Usuários migrados MUST conseguir entrar com a senha que já usavam; o armazenamento da
  senha MUST ser atualizado para o padrão novo no primeiro login bem-sucedido.
- **FR-016**: Novos usuários MUST receber identificadores que não colidam com os migrados.

**Administração**

- **FR-017**: Administradores MUST poder buscar usuários (paginado, por nome ou e-mail), editar
  dados, ativar/desativar contas e atribuir/remover papéis.
- **FR-018**: Administradores MUST poder criar, renomear e excluir papéis.

**Clientes**

- **FR-019**: O painel administrativo MUST usar o backend próprio para todos os fluxos de
  autenticação, perfil, usuários e papéis que hoje usam o NAuth.
- **FR-020**: O app mobile MUST usar o backend próprio para login, cadastro, perfil, troca e
  recuperação de senha.

### Key Entities

- **Usuário**: pessoa com acesso ao sistema — identificador numérico (preservado do NAuth), nome,
  e-mail único, senha (irreversível), situação (ativo/inativo), indicação de administrador, dados de
  perfil, datas de criação/atualização.
- **Papel (Role)**: grupo de permissões identificado por um nome curto único (slug) e um nome de
  exibição.
- **Vínculo Usuário–Papel**: associação de muitos-para-muitos entre usuários e papéis.
- **Pedido de recuperação de senha**: código irreversível ligado a um usuário, com validade de 1
  hora e indicação de uso.
- **Sessão**: credencial temporária que identifica o usuário, seus papéis e a indicação de
  administrador perante o backend próprio e os serviços de conteúdo e redes sociais.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Com o NAuth desligado, 100% das telas do painel e do app que hoje dependem de login
  funcionam (verificado por roteiro de teste de todas as telas protegidas).
- **SC-002**: 100% dos usuários existentes estão presentes após a migração, com o mesmo
  identificador, e 100% do conteúdo existente continua atribuído ao mesmo autor.
- **SC-003**: Um usuário existente entra com a senha antiga na primeira tentativa, em menos de 10
  segundos do clique em "Entrar" até a área protegida.
- **SC-004**: O e-mail de recuperação chega em até 2 minutos em 95% dos pedidos.
- **SC-005**: Nenhuma senha, código de recuperação ou credencial de sessão aparece em registros do
  sistema (verificado por inspeção dos registros após o roteiro de testes).
- **SC-006**: O repositório não contém nenhuma referência nova a NAuth ou zTools fora dos
  submodules após a conclusão.

## Assumptions

- O formato de sessão aceito por NNews e Bazzuca é fixo (definido pelo código desses submodules,
  que não pode ser alterado); o backend próprio se adapta a ele.
- O segredo de assinatura das sessões continua compartilhado entre o backend próprio, NNews e
  Bazzuca, como já é hoje.
- O banco de dados continua sendo o mesmo banco único do projeto; a migração dos dados do NAuth
  acontece uma única vez, com janela de manutenção curta e possibilidade de voltar ao NAuth se algo
  falhar.
- O envio de e-mail de recuperação usa um provedor de e-mail transacional próprio do backend (o
  zTools, que fazia esse envio, deixa de ser usado).
- Foto de perfil, endereços, documentos e telefones do NAuth são migrados como dados, mas a gestão
  desses campos extras fica fora desta entrega se nenhuma tela atual os usar.
- Login social (Google, etc.), autenticação em dois fatores e sessões revogáveis individualmente
  estão fora do escopo.
- O zTools continua rodando enquanto NNews o usar internamente (geração de artigos com IA e upload
  de imagens); remover o zTools por completo depende de mudanças nos submodules, fora deste escopo.
- As telas do painel hoje fornecidas pela biblioteca nauth-react (submodule) serão substituídas por
  telas do próprio painel, já que a biblioteca não pode ser alterada.
