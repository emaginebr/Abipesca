# Feature Specification: Remover o Bazzuca (redes sociais)

**Feature Branch**: `008-remove-bazzuca`
**Created**: 2026-12-18
**Status**: Draft
**Input**: User description: "Esse projeto não irá gerenciar redes sociais, remova o bazzuca dele"

> Contexto: o Bazzuca (submodule `BazzucaMedia/`) é a única origem das telas de "Campanhas" do
> backoffice (clientes, redes sociais, posts, calendário). Hoje nada dele funciona: o pacote de telas
> foi apagado do submodule (o build do backoffice não fecha), a API sobe na porta errada (502), o
> serviço de publicação nunca foi ligado e as tabelas estão vazias no ambiente local.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Backoffice sem campanhas e voltando a ser gerado (Priority: P1)

Como administrador, uso o backoffice sem menu nem telas de redes sociais, e o backoffice volta a ser
gerado e publicado normalmente.

**Why this priority**: É o bloqueio atual: sem isso o backoffice não é gerado e a imagem web completa
não fecha.

**Independent Test**: Gerar o backoffice e a imagem web completa do zero; abrir o painel e conferir
que não há menu "Campanhas" e que endereços antigos de campanhas levam à tela inicial.

**Acceptance Scenarios**:

1. **Given** o repositório após a mudança, **When** o backoffice é gerado, **Then** o build termina
   sem erros, inclusive a checagem de tipos.
2. **Given** um administrador logado, **When** abre o menu, **Then** não há "Campanhas", "Clientes",
   "Posts" nem "Calendário".
3. **Given** um favorito para uma tela antiga de campanhas, **When** é aberto, **Then** o usuário cai
   na tela inicial do backoffice, sem erro.
4. **Given** as telas de usuários, papéis e notícias, **When** usadas, **Then** funcionam como antes.

---

### User Story 2 - Serviço e submodule removidos (Priority: P1)

Como mantenedor, o projeto deixa de subir, publicar e versionar qualquer coisa do Bazzuca.

**Why this priority**: O pedido é tirar o Bazzuca do projeto; um serviço quebrado no ar e um
submodule sem uso só geram custo e confusão.

**Independent Test**: Subir o ambiente local: só banco, API própria e servidor web; o endereço antigo
da API do Bazzuca responde "não encontrado"; o repositório não tem mais submodules.

**Acceptance Scenarios**:

1. **Given** o ambiente subido, **When** listo os serviços, **Then** não há serviço do Bazzuca.
2. **Given** o endereço antigo da API do Bazzuca, **When** chamado, **Then** responde "não encontrado".
3. **Given** um clone novo do repositório, **When** inicializado, **Then** não existe pasta nem
   referência ao BazzucaMedia.

---

### User Story 3 - Regras do projeto sem redes sociais (Priority: P2)

Como pessoa (ou agente) que trabalha no projeto, encontro nas regras que o projeto não gerencia redes
sociais e não usa mais submodules.

**Why this priority**: Evita reintroduzir o Bazzuca ou criar funcionalidade de redes sociais por
engano.

**Independent Test**: Ler constitution, `CLAUDE.md`, templates e instruções dos agentes: o Bazzuca só
aparece como removido, e redes sociais aparecem como fora de escopo.

**Acceptance Scenarios**:

1. **Given** as regras, **When** consultadas, **Then** BazzucaMedia e bazzuca-react constam como
   removidos e proibidos de voltar.
2. **Given** as regras, **When** consultadas, **Then** gerenciar redes sociais consta como fora do
   escopo do projeto.

### Edge Cases

- Sessões e tokens já emitidos continuam válidos após a mudança (o formato do login não muda).
- Tabelas antigas do Bazzuca no banco ficam onde estão, sem uso; nenhum dado é apagado.
- Alterações locais não versionadas dentro do submodule são guardadas antes da remoção.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O backoffice MUST NOT ter telas, menu, rotas, dependências nem configurações do
  Bazzuca; endereços antigos dessas telas levam à tela inicial.
- **FR-002**: O backoffice MUST ser gerado com sucesso, incluindo checagem de tipos real (que falha
  se houver erro de tipo).
- **FR-003**: O ambiente MUST NOT subir nem rotear o serviço do Bazzuca; a imagem web MUST ser
  gerada sem ele.
- **FR-004**: O submodule BazzucaMedia MUST ser removido do repositório (não restam submodules).
- **FR-005**: Os dados existentes MUST ser preservados: as tabelas do Bazzuca permanecem no banco,
  sem uso, e nada é apagado.
- **FR-006**: O login MUST continuar emitindo tokens no mesmo formato, para não derrubar sessões
  ativas; só saem menções ao Bazzuca como motivo dessa compatibilidade.
- **FR-007**: Constitution, `CLAUDE.md`, templates do Spec Kit e instruções dos agentes MUST declarar
  BazzucaMedia/bazzuca-react removidos e redes sociais fora de escopo; specs antigas ficam como
  histórico.
- **FR-008**: O app Conecta, o backend e o app mobile legado MUST continuar funcionando como antes.

### Key Entities

- **Dados de campanhas (clientes, redes sociais, posts)**: tabelas legadas que permanecem no banco,
  sem uso por nenhuma parte do projeto.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: O backoffice e a imagem web completa são gerados do zero com 0 erros.
- **SC-002**: 0 referências ao Bazzuca no código do backoffice, do app, do backend e na
  infraestrutura (exceto o histórico das tabelas legadas no script do banco).
- **SC-003**: 0 submodules no repositório.
- **SC-004**: 100% dos testes automatizados existentes passam.
- **SC-005**: 100% das telas restantes do backoffice (usuários, papéis, notícias) abrem e funcionam
  após a mudança.

## Assumptions

- Ninguém usa as telas de campanhas (não funcionam hoje e as tabelas estão vazias no ambiente local).
- As tabelas do Bazzuca não são apagadas; se um dia for preciso limpá-las, será uma decisão separada.
- O formato do token de login (emissor, público e claims herdados do NAuth) é mantido para não
  invalidar sessões; uma simplificação desse formato fica para outra feature, se desejada.
- Esta branch parte do trabalho ainda não commitado da feature 007 (remoção do NNews), que entra no
  mesmo PR.
