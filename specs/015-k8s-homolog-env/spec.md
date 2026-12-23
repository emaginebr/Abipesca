# Feature Specification: Ambiente de homologação no Kubernetes

**Feature Branch**: `015-k8s-homolog-env`
**Created**: 2026-12-23
**Status**: Draft
**Input**: User description: "Crie um novo ambiente de homolog /dotnet-env para funcionar no k8s, use o /k8s-deploy, devem funcionar no endereço https://app-abipesca.v7x.site (app), a api no https://api-abipesca.v7x.site e o backoffice em https://backoffice-abipesca.v7x.site"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Publicar uma versão em homologação (Priority: P1)

O responsável pelo projeto escolhe uma versão do código (branch ou tag) e dispara a publicação em
homologação. Ao fim, o app Conecta, o backoffice e a API dessa versão estão no ar nos três endereços
de homologação, sem afetar nenhum outro sistema hospedado no mesmo cluster.

**Why this priority**: É o objetivo da feature: ter onde testar uma versão antes da produção.

**Independent Test**: Disparar a publicação de `main` e abrir os três endereços; cada um responde
com a versão publicada.

**Acceptance Scenarios**:

1. **Given** a publicação de uma versão foi disparada, **When** ela termina com sucesso, **Then**
   `https://app-abipesca.v7x.site` abre o app Conecta, `https://backoffice-abipesca.v7x.site` abre o
   backoffice e `https://api-abipesca.v7x.site/health` responde que a API e o banco estão saudáveis.
2. **Given** uma publicação em andamento, **When** os novos componentes sobem, **Then** a versão
   anterior continua respondendo até a nova estar pronta (sem tela fora do ar durante a troca).
3. **Given** a nova versão não fica saudável, **When** o prazo de publicação se esgota, **Then** a
   publicação falha com o diagnóstico (estado e logs) e a versão anterior continua no ar.
4. **Given** a publicação de uma versão já publicada antes, **When** ela é disparada de novo pulando
   os testes, **Then** a volta à versão anterior acontece sem reconstruir nada (rollback rápido).

---

### User Story 2 - Usar o sistema em homologação como um usuário real (Priority: P1)

Editores e associados de teste entram no backoffice e no app de homologação, cadastram notícias e
alertas e veem o resultado no app, com HTTPS, exatamente como seria em produção.

**Why this priority**: Sem os fluxos principais funcionando, o ambiente não serve para homologar.

**Independent Test**: Entrar no backoffice de homologação, publicar uma notícia e um alerta, e
vê-los no app de homologação.

**Acceptance Scenarios**:

1. **Given** um editor de homologação, **When** ele entra no backoffice e publica uma notícia,
   **Then** a notícia aparece no app de homologação.
2. **Given** um alerta publicado no backoffice de homologação, **When** o associado abre a aba
   Alertas do app, **Then** o alerta aparece; com notificações ativadas, chega a notificação push.
3. **Given** os endereços de homologação, **When** alguém acessa por `http://`, **Then** é levado
   para `https://`.
4. **Given** o e-mail de recuperação de senha enviado em homologação, **When** o usuário clica no
   link, **Then** ele abre o backoffice de homologação (nunca o de produção ou o local).

---

### User Story 3 - Isolamento em relação à produção e a outros projetos (Priority: P1)

Homologação tem dados, segredos e credenciais próprios. Um erro em homologação nunca altera dados
de produção, e a credencial usada para publicar homologação não consegue mexer em nenhum outro
sistema do cluster.

**Why this priority**: O cluster é compartilhado com outros projetos em produção.

**Independent Test**: Com a credencial de publicação de homologação, tentar listar ou alterar
recursos fora do espaço de homologação e confirmar a recusa.

**Acceptance Scenarios**:

1. **Given** a credencial de publicação de homologação, **When** ela tenta agir fora do espaço do
   Abipesca homologação, **Then** a ação é recusada.
2. **Given** os segredos de homologação, **When** a publicação roda, **Then** ela recusa segredos
   iguais aos de produção (banco e chave de assinatura de sessão) quando estes existirem.
3. **Given** um segredo obrigatório faltando, **When** a publicação roda, **Then** ela falha dizendo
   o nome do segredo que falta, sem mostrar valor de nenhum segredo.

---

### User Story 4 - Documentação de operação (Priority: P2)

Quem operar o ambiente encontra, num só lugar, como preparar o ambiente pela primeira vez,
publicar, voltar versão, ver logs e ligar os endereços na Cloudflare.

**Why this priority**: Necessário para manter o ambiente, mas não bloqueia a primeira publicação.

**Independent Test**: Seguir o guia do zero até a primeira publicação sem consultar outra fonte.

**Acceptance Scenarios**:

1. **Given** o guia de operação, **When** alguém segue a preparação inicial, **Then** consegue criar
   o espaço no cluster, a credencial da publicação e cadastrar os segredos.

### Edge Cases

- Banco de homologação indisponível: a API não é marcada como pronta e a publicação falha com
  diagnóstico; a versão anterior segue no ar.
- Primeiro acesso com banco vazio: a estrutura do banco é criada pela própria API ao subir; o
  primeiro editor precisa ser criado pelo procedimento descrito no guia.
- Armazenamento de arquivos, IA ou push sem configuração em homologação: a respectiva função fica
  desligada (como já acontece hoje quando a configuração está vazia), sem derrubar o resto.
- Domínio `v7x.site` ainda não servido pela Cloudflare: os endereços não respondem até a troca de
  DNS; a publicação pode ser validada por dentro do cluster antes disso.
- App e backoffice em endereços diferentes não compartilham a sessão (cada um pede login), como já
  acontece no ambiente local.
- O app instalado (PWA) de homologação é independente de um eventual app de produção.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST ter um ambiente de execução "Homolog", distinto de Development, Docker e
  Production, com configuração própria não sensível versionada e segredos fora do repositório.
- **FR-002**: O app Conecta MUST responder em `https://app-abipesca.v7x.site`, o backoffice em
  `https://backoffice-abipesca.v7x.site` e a API em `https://api-abipesca.v7x.site`.
- **FR-003**: O app e o backoffice de homologação MUST consumir a API de homologação pelo caminho
  `/api/abipesca` no próprio endereço de cada um (mesma origem, como hoje), sem depender de liberar
  outros endereços na API; `https://api-abipesca.v7x.site` MUST responder a mesma API para uso direto
  (integrações, testes, Swagger).
- **FR-004**: A publicação MUST ser disparada sob demanda, escolhendo a versão (branch ou tag), com
  opção de pular testes para rollback; dois disparos simultâneos MUST esperar um pelo outro.
- **FR-005**: A publicação MUST rodar os testes do backend e do app, construir as imagens, aplicar a
  configuração e só concluir quando os três componentes estiverem saudáveis.
- **FR-006**: A publicação MUST usar uma credencial restrita ao espaço do Abipesca homologação.
- **FR-007**: Os segredos de homologação MUST ter nomes próprios, entrar no ambiente sem aparecer em
  logs, e a publicação MUST falhar nomeando o segredo obrigatório que faltar.
- **FR-008**: Homologação MUST ter banco de dados próprio, separado de produção, num banco do
  PostgreSQL gerenciado da DigitalOcean; a conexão MUST vir de um segredo com a connection string
  (nunca versionada).
- **FR-009**: Links gerados pela API (ex.: recuperação de senha) MUST apontar para o backoffice de
  homologação; a versão exibida no app MUST ser a versão publicada.
- **FR-010**: As telas de documentação da API (Swagger) MAY ficar disponíveis em homologação e MUST
  continuar desligadas em produção.
- **FR-011**: O repositório MUST ter um guia de operação do ambiente (preparação inicial, segredos,
  publicação, rollback, logs, troca na Cloudflare).
- **FR-012**: Nada desta feature MUST alterar a infraestrutura compartilhada do cluster nem os
  outros projetos nele hospedados.

### Key Entities

- **Ambiente Homolog**: conjunto de configuração, segredos, banco e endereços próprios.
- **Publicação**: execução sob demanda que leva uma versão do código ao ambiente.
- **Credencial de publicação**: acesso limitado ao espaço de homologação no cluster.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Uma publicação de `main` termina em até 20 minutos, e os três endereços respondem pela
  versão publicada.
- **SC-002**: Durante uma publicação bem-sucedida, os endereços seguem respondendo (zero minutos fora
  do ar).
- **SC-003**: Um rollback para uma versão já publicada termina em até 5 minutos.
- **SC-004**: 100% das tentativas da credencial de publicação fora do espaço de homologação são recusadas.
- **SC-005**: Nenhum valor de segredo aparece em logs de publicação nem em arquivos do repositório.
- **SC-006**: Um editor consegue publicar uma notícia e um alerta em homologação e vê-los no app em
  menos de 2 minutos.

## Assumptions

- Cluster: o cluster Kubernetes compartilhado da emagine (`do-nyc2-emagine-k8s`), com a entrada via
  Cloudflare Tunnel já existente, seguindo o mesmo padrão do ambiente de homologação de outro projeto
  da casa (espaço `<projeto>-homolog`, publicação só manual).
- Domínio: `v7x.site` está hoje com DNS fora da Cloudflare; ligá-lo à Cloudflare (ou criar as rotas
  no túnel) é feito pelo responsável no painel, com o passo a passo no guia.
- Produção do Abipesca no cluster não faz parte desta feature; a estrutura deve permitir adicioná-la
  depois sem refazer homologação.
- Banco: o responsável cria o banco no PostgreSQL gerenciado da DigitalOcean, libera o acesso a
  partir do cluster e cadastra a connection string como segredo de homologação.
- Dados de homologação começam vazios; o primeiro editor é criado por cadastro + concessão do papel
  conforme o guia.
- Armazenamento de arquivos, IA e push usam segredos próprios de homologação (chaves de push
  próprias); quando ausentes, a função correspondente fica desligada.
- Imagens publicadas no registro de contêineres da organização no GitHub.
- O app mobile legado não é afetado.
