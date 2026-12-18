# Feature Specification: Substituir o zTools por armazenamento S3 próprio e remover os submodules NAuth e zTools

**Feature Branch**: `003-replace-ztools-s3`
**Created**: 2026-12-18
**Status**: Draft
**Input**: User description: "O zTools foi descontinuado, deve substituir pelo /dotnet-s3, Depois de tudo removido, pode retirar os submodulos referente ao NAuth e zTools"

## Contexto

O zTools (serviço utilitário legado) e o NAuth (autenticação legada) foram descontinuados. A
autenticação já é do backend próprio (feature 001). Do zTools, o que o ecossistema usava era
principalmente o **armazenamento de arquivos** (upload de imagens), além de e-mail (já substituído
por envio próprio) e geração de conteúdo por IA (usada só pelo serviço legado de artigos).

Situação atual no projeto (fora dos submodules):

- **zTools**: serviço `ztools-api` no `docker-compose.yml`, apontado pelos serviços legados de
  artigos (NNews) e redes sociais (Bazzuca); variável no `.env.example`; menções na constitution,
  no `CLAUDE.md` e na documentação. O código próprio (backend, painel) não usa o zTools.
- **NAuth**: submodules `NAuth/` e `nauth-react/` ainda presentes; script `update-nauth.ps1`;
  tabelas legadas do NAuth criadas pelo script de banco de instalações novas; menções na
  documentação; variável de ambiente local do painel ainda apontando para a rota antiga.
- Partes que **continuam** citando NAuth por necessidade: o formato do token (emissor/audiência
  "NAuth", aceito pelos serviços legados de artigos e redes sociais enquanto existirem), a migração
  que já copiou os usuários do NAuth e a verificação de senhas antigas. Não são dependências do
  submodule.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Armazenamento de arquivos próprio (Priority: P1)

Como administrador do painel, quero que o Abipesca tenha seu próprio armazenamento de arquivos,
para que os arquivos enviados não dependam do serviço descontinuado.

**Why this priority**: é a capacidade do zTools que precisa de substituto antes de removê-lo.

**Independent Test**: testes automatizados do serviço de armazenamento (guardar, recusar inválidos,
caminho sempre dentro da pasta do projeto, validação da configuração); sem o zTools no ambiente.

**Acceptance Scenarios**:

1. **Given** o serviço de armazenamento configurado, **When** recebe uma imagem válida, **Then** a imagem é guardada
   no armazenamento do projeto e um endereço para exibi-la é devolvido.
2. **Given** um arquivo de tipo não permitido ou acima do limite, **When** é enviado, **Then** o
   envio é recusado com mensagem clara e nada é guardado.
3. **Given** um nome de arquivo malicioso (ex.: com `../`), **When** é enviado, **Then** o arquivo
   fica sempre dentro da pasta do projeto no armazenamento.
4. **Given** o armazenamento mal configurado, **When** o backend sobe, **Then** a falha é
   apontada na subida (e não só no primeiro envio).

---

### User Story 2 - Ambiente sem zTools (Priority: P1)

Como mantenedor, quero que o ambiente do Abipesca suba sem o serviço zTools, para que ele possa ser
desligado de vez.

**Why this priority**: é o pedido direto ("zTools foi descontinuado").

**Independent Test**: subir o ambiente a partir do `docker-compose.yml`: nenhum serviço zTools,
nenhuma variável do zTools no `.env.example`, painel e backend funcionando (login, usuários,
armazenamento).

**Acceptance Scenarios**:

1. **Given** o `docker-compose.yml`, **When** o ambiente sobe, **Then** não há serviço zTools e
   nenhum serviço aponta para ele.
2. **Given** um ambiente novo, **When** se segue o `.env.example`, **Then** nenhuma variável do
   zTools é pedida e as variáveis do armazenamento estão documentadas (sem valores secretos).

---

### User Story 3 - Repositório sem os submodules NAuth e zTools (Priority: P2)

Como mantenedor, quero retirar do repositório os submodules do NAuth, do nauth-react e do zTools,
para que ninguém volte a depender deles.

**Why this priority**: só pode acontecer depois de US1 e US2 ("depois de tudo removido").

**Independent Test**: clonar o repositório com submodules: `NAuth/`, `nauth-react/` e `zTools/` não
existem; backend, painel e testes continuam passando.

**Acceptance Scenarios**:

1. **Given** um clone novo, **When** os submodules são inicializados, **Then** NAuth, nauth-react e
   zTools não são baixados.
2. **Given** o repositório, **When** se busca por scripts ou instruções que dependem desses
   submodules, **Then** não há nenhum (ex.: script de atualização do NAuth removido).
3. **Given** uma instalação nova do banco, **When** o script inicial roda, **Then** as tabelas
   legadas do NAuth não são criadas; bancos existentes não perdem nenhuma tabela.

---

### Edge Cases

- O serviço legado de artigos (NNews) usa o zTools internamente para envio de imagens e geração de
  conteúdo por IA; sem o zTools, essas funções do painel param (aceito: os legados serão
  descontinuados, mesma linha das features 001 e 002).
- Bancos existentes mantêm as tabelas antigas do NAuth (nada é apagado); a migração que copia
  usuários continua segura quando as tabelas não existem.
- Arquivos já enviados pelo zTools continuam onde estão; não são migrados.
- O app mobile é legado: não ganha upload e não é alterado (exceto se o build depender de um
  submodule removido — não depende).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O backend MUST oferecer armazenamento de arquivos próprio, com endereço do serviço,
  nome do bucket e pasta do projeto configuráveis por ambiente, e credenciais somente em arquivos de
  ambiente/secrets (nunca no Git).
- **FR-002**: Nesta feature o armazenamento é **somente infraestrutura**: serviço interno do backend
  (guardar, ler, verificar existência, apagar, gerar endereço), sem endpoint nem tela que o exponha.
  O primeiro uso fica para uma feature futura (decisão do usuário, 2026-12-18).
- **FR-003**: O serviço MUST aceitar apenas imagens (JPEG, PNG, WebP, GIF) de até 5 MB, recusando o
  restante com mensagem clara.
- **FR-004**: O caminho de cada arquivo MUST ser gerado pelo sistema e ficar dentro da pasta do
  projeto, independentemente do nome enviado.
- **FR-005**: O backend MUST validar a configuração do armazenamento na subida.
- **FR-006**: O `docker-compose.yml` MUST NOT conter o serviço zTools nem referências a ele; o
  `.env.example` MUST NOT conter variáveis do zTools e MUST documentar as do armazenamento.
- **FR-007**: Os submodules `NAuth`, `nauth-react` e `zTools` MUST ser removidos do repositório
  (registro de submodules e pastas), junto com o script `update-nauth.ps1`.
- **FR-008**: O script de banco de instalações novas MUST NOT criar as tabelas legadas do NAuth;
  nenhum banco existente perde dados.
- **FR-009**: Constitution, `CLAUDE.md` e documentação MUST deixar de listar NAuth, nauth-react e
  zTools como submodules/serviços, e MUST registrar o armazenamento próprio (skill `dotnet-s3`).
- **FR-010**: O formato do token (emissor/audiência herdados) e a verificação de senhas antigas
  MUST continuar funcionando (não dependem do submodule NAuth).
- **FR-011**: Nenhum arquivo dos submodules restantes (NNews, BazzucaMedia, nnews-react) MUST ser
  alterado.

### Key Entities

- **Arquivo armazenado**: caminho gerado pelo sistema (dentro da pasta do projeto), tipo,
  tamanho, endereço de exibição.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: O ambiente completo sobe com 0 serviços e 0 variáveis do zTools.
- **SC-002**: 0 submodules de NAuth, nauth-react e zTools após um clone novo.
- **SC-003**: 100% dos envios válidos são guardados e exibíveis; 100% dos inválidos são recusados
  sem gravar nada.
- **SC-004**: 100% dos testes automatizados do backend passam; o painel compila sem erros de tipo.
- **SC-005**: 0 tabelas apagadas em bancos existentes.

## Assumptions

- O provedor de armazenamento é compatível com S3 (ex.: DigitalOcean Spaces, já usado pelos
  legados); bucket e credenciais são fornecidos pelo usuário por ambiente.
- Os arquivos ficam públicos para leitura por endereço (imagens exibidas no painel), salvo decisão
  diferente no plano.
- A quebra das funções do NNews que dependem do zTools (imagens de artigos, IA) é aceita, como nas
  features anteriores.
- `nauth-react` conta como "submodule referente ao NAuth". O `nnews-react` continua dependendo do
  pacote `nauth-react` publicado no npm, não do submodule, então a remoção não afeta o painel.
- O app mobile (legado) não é alterado; o nome do projeto `NAuth.Maui` permanece.
- A variável local do painel (`admin/.env`, fora do Git) que aponta para a rota antiga é corrigida
  junto.
