# Feature Specification: Alertas para associados (avulso, notícia e link externo) com Web Push

**Feature Branch**: `013-member-alerts`
**Created**: 2026-12-22
**Status**: Draft
**Input**: "Criação de Alertas: alertas de mercado ou avisos que a Abipesca quer mandar para os associados;
podem ou não ser vinculados a uma notícia; 3 tipos — Avulso (mensagem curta, uma frase, sem clique),
Notícia (o clique leva para uma notícia no site ou app), Externo (o clique leva para um link externo);
no app aparecem com ícones e cores; ao cadastrar, várias opções de ícones e cores para o usuário escolher;
na notícia, opção de já criar o alerta no cadastro; no app os alertas devem gerar uma Web Push Notification."

## Contexto

O app ABIPESCA Conecta tem, no protótipo visual, uma aba **Alertas** (lista com ícone colorido, rótulo,
título, horário, indicador de novo e "Marcar tudo como lido") que ainda não foi implementada. A ABIPESCA
precisa avisar rapidamente os associados sobre movimentos de mercado, prazos regulatórios e comunicados
do setor. Hoje só existem notícias, que exigem que o associado abra o app para descobrir a novidade.

Esta feature cria o cadastro de alertas no backoffice, a aba Alertas no app e o envio de notificação
push para os aparelhos dos associados que autorizarem.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Editor cria um alerta e o associado o vê no app (Priority: P1)

O editor (papel `editor` ou admin) abre "Alertas" no backoffice, escolhe o tipo (Avulso, Notícia ou
Externo), escreve a mensagem, escolhe um ícone e uma cor entre as opções oferecidas e, conforme o tipo,
seleciona a notícia ou informa o link externo. Ao publicar, o alerta aparece no topo da aba Alertas do
app para todos os associados logados, com o ícone e a cor escolhidos.

**Why this priority**: É o núcleo da funcionalidade: sem cadastro e exibição não há alerta. Já entrega
valor mesmo sem push (o associado vê os alertas ao abrir o app).

**Independent Test**: Criar um alerta de cada tipo no backoffice; abrir o app como associado e conferir
os três na aba Alertas, do mais recente para o mais antigo, com ícone e cor corretos; tocar em cada um e
verificar que o Avulso não faz nada, o de Notícia abre a notícia no app e o Externo abre o link.

**Acceptance Scenarios**:

1. **Given** um editor no backoffice, **When** cria um alerta Avulso com a mensagem "Porto de Itajaí
   opera normalmente hoje", ícone "bandeira" e cor "amarelo", **Then** o alerta aparece na aba Alertas
   do app com esse ícone e cor e não é clicável.
2. **Given** uma notícia publicada, **When** o editor cria um alerta do tipo Notícia apontando para ela,
   **Then** no app o toque no alerta abre essa notícia.
3. **Given** um alerta do tipo Externo com o link `https://www.gov.br/agricultura`, **When** o associado
   toca no alerta, **Then** o link abre fora do app (nova aba ou navegador), sem fechar o app.
4. **Given** o formulário de alerta, **When** o editor tenta salvar sem mensagem, sem ícone/cor, com tipo
   Notícia sem notícia escolhida ou com tipo Externo sem link válido, **Then** o salvamento é bloqueado
   com a mensagem do campo correspondente.
5. **Given** um usuário sem papel `editor` nem admin, **When** tenta acessar o cadastro de alertas,
   **Then** o acesso é negado.

---

### User Story 2 - Associado recebe o alerta como notificação push (Priority: P2)

O associado permite notificações no app (uma vez por aparelho). Quando um alerta é publicado, o aparelho
recebe uma notificação com a mensagem do alerta, mesmo com o app fechado. Ao tocar na notificação, o app
abre no destino do alerta: a notícia (tipo Notícia), o link externo (tipo Externo) ou a aba Alertas
(tipo Avulso).

**Why this priority**: É o que torna o alerta "urgente" de verdade, mas depende da US1 para existir.

**Independent Test**: Num aparelho/navegador com o app e notificações permitidas, publicar um alerta no
backoffice e conferir que a notificação chega em até 1 minuto e que o toque leva ao destino correto.

**Acceptance Scenarios**:

1. **Given** um associado que ainda não decidiu sobre notificações, **When** abre a aba Alertas,
   **Then** vê um convite para ativar as notificações, e o pedido de permissão do navegador só aparece
   depois que ele toca em "Ativar".
2. **Given** um associado com notificações ativas, **When** um alerta é publicado, **Then** o aparelho
   recebe uma notificação com o título "ABIPESCA" e a mensagem do alerta.
3. **Given** a notificação de um alerta do tipo Notícia, **When** o associado toca nela, **Then** o app
   abre direto na notícia.
4. **Given** um associado com notificações ativas, **When** desativa as notificações no Perfil (ou sai da
   conta naquele aparelho), **Then** esse aparelho deixa de receber notificações.
5. **Given** um navegador sem suporte a notificações push (ou com permissão negada), **When** o associado
   abre a aba Alertas, **Then** a lista funciona normalmente e é exibida uma explicação curta de por que
   as notificações não estão disponíveis, sem bloquear o uso.

---

### User Story 3 - Editor cria o alerta junto com a notícia (Priority: P2)

No cadastro/edição de uma notícia, o editor marca "Criar alerta para esta notícia". Aparecem a mensagem
(pré-preenchida com o título da notícia, editável), o ícone e a cor. O alerta, do tipo Notícia e vinculado
a ela, é publicado quando a notícia for publicada: na hora, se a notícia for publicada agora, ou no
momento do agendamento, se ela for agendada. Uma notícia em rascunho não dispara o alerta.

**Why this priority**: Evita trabalho duplicado no caso mais comum (avisar sobre uma notícia nova), mas o
mesmo resultado pode ser obtido pela US1.

**Independent Test**: Criar uma notícia agendada para daqui a 5 minutos com "Criar alerta" marcado;
conferir que o alerta não aparece no app antes do horário e aparece (com push) depois da publicação.

**Acceptance Scenarios**:

1. **Given** uma notícia nova com "Criar alerta" marcado, **When** o editor a salva como publicada,
   **Then** um alerta do tipo Notícia vinculado a ela é publicado imediatamente.
2. **Given** uma notícia agendada com "Criar alerta" marcado, **When** chega o horário da publicação,
   **Then** o alerta é publicado junto com a notícia.
3. **Given** uma notícia em rascunho com "Criar alerta" marcado, **When** é salva, **Then** nenhum alerta
   é publicado; o alerta fica pendente e é publicado quando a notícia for publicada.
4. **Given** uma notícia que já teve seu alerta publicado, **When** o editor a edita e salva de novo,
   **Then** nenhum alerta novo é publicado (no máximo um alerta automático por notícia); o formulário
   indica que o alerta já foi enviado.

---

### User Story 4 - Associado acompanha o que é novo (Priority: P3)

Na aba Alertas, os alertas que o associado ainda não viu têm um indicador de "novo", e a aba no menu
inferior mostra a quantidade de alertas não vistos. "Marcar tudo como lido" zera os indicadores.

**Why this priority**: Melhora a experiência e segue o protótipo, mas a lista já é útil sem isso.

**Independent Test**: Publicar 2 alertas; conferir o contador "2" na aba, os indicadores nos dois itens e
que "Marcar tudo como lido" zera ambos, inclusive depois de reabrir o app.

**Acceptance Scenarios**:

1. **Given** 2 alertas publicados depois da última leitura do associado, **When** ele abre o app,
   **Then** a aba Alertas mostra o contador 2 e os dois itens têm o indicador de novo.
2. **Given** alertas não lidos, **When** o associado toca em "Marcar tudo como lido", **Then** os
   indicadores e o contador somem e continuam zerados em outro acesso com a mesma conta.

---

### User Story 5 - Editor gerencia os alertas publicados (Priority: P3)

O editor vê a lista de alertas no backoffice (mais recentes primeiro, com tipo, mensagem, ícone/cor,
data e notícia ou link vinculado), pode corrigir um alerta e pode excluí-lo.

**Why this priority**: Necessário para corrigir erros, mas não bloqueia o envio.

**Acceptance Scenarios**:

1. **Given** um alerta publicado com erro de digitação, **When** o editor o corrige, **Then** o app passa
   a exibir o texto corrigido e **nenhuma** nova notificação push é enviada.
2. **Given** um alerta publicado, **When** o editor o exclui (com confirmação), **Then** ele some da aba
   Alertas do app.

---

### Edge Cases

- **Notícia vinculada deixa de estar disponível** (despublicada, arquivada ou excluída): o alerta continua
  na lista, mas o toque mostra "Esta notícia não está mais disponível" em vez de uma página quebrada.
- **Excluir notícia com alerta pendente** (rascunho/agendada com "Criar alerta"): o alerta pendente é
  descartado e nunca é enviado.
- **Link externo inválido ou não seguro**: só são aceitos links `https://` completos; outros são recusados
  no cadastro.
- **Mensagem longa**: limite de 140 caracteres (uma frase); o contador de caracteres aparece no formulário.
- **Aparelho com assinatura de push expirada ou revogada**: deixa de ser usado no envio, sem afetar os
  demais aparelhos; a falha de envio para um aparelho não impede o envio aos outros.
- **Associado com vários aparelhos**: cada aparelho que permitiu notificações recebe a sua.
- **Associado sem conexão**: a aba Alertas mostra os últimos alertas já carregados, com aviso de offline.
- **Sem nenhum alerta**: a aba mostra um estado vazio amigável.
- **iPhone/iPad**: as notificações só funcionam com o app instalado na tela de início; o convite explica
  isso quando o app está aberto no Safari sem instalação.

## Requirements *(mandatory)*

### Functional Requirements

**Cadastro (backoffice)**

- **FR-001**: O sistema MUST permitir que usuários com papel `editor` ou admin criem, listem, editem e
  excluam alertas; os demais usuários MUST ser impedidos.
- **FR-002**: Todo alerta MUST ter: tipo (Avulso, Notícia ou Externo), mensagem (1 frase, até 140
  caracteres), ícone e cor; e MUST registrar a data/hora de publicação e quem o criou.
- **FR-003**: Alerta do tipo Notícia MUST estar vinculado a uma notícia publicada (ou, quando criado pelo
  cadastro da notícia, à notícia em edição); alerta do tipo Externo MUST ter um link `https://` válido;
  alerta Avulso MUST NOT ter destino.
- **FR-004**: O formulário MUST oferecer um conjunto fixo de ícones (ao menos 10, ex.: alta, queda,
  bandeira, regulação/livro, calendário, atenção, informação, peixe, navio/porto, documento) e de cores
  (ao menos 6, da paleta da marca, ex.: verde, vermelho, azul-marinho, azul, amarelo, cinza), com
  pré-visualização de como o alerta aparecerá no app.
- **FR-005**: Editar um alerta publicado MUST atualizar a exibição no app sem reenviar notificação;
  excluir MUST removê-lo do app.

**Alerta a partir da notícia**

- **FR-006**: O formulário da notícia MUST ter a opção "Criar alerta para esta notícia", com mensagem
  pré-preenchida pelo título (editável), ícone e cor.
- **FR-007**: O alerta criado pela notícia MUST ser do tipo Notícia, vinculado a ela, e MUST ser publicado
  somente quando a notícia ficar publicada (imediatamente ou no horário agendado).
- **FR-008**: Cada notícia MUST gerar no máximo um alerta automático; depois de enviado, o formulário
  MUST indicar que o alerta já foi enviado e não reenviá-lo em novas gravações.

**Exibição no app**

- **FR-009**: O app MUST ter a aba Alertas acessível pelo menu inferior, listando os alertas publicados
  do mais recente para o mais antigo, cada um com ícone e cor escolhidos, mensagem e horário relativo
  (ex.: "há 12 min", "ontem").
- **FR-010**: O toque no alerta MUST: não fazer nada (Avulso), abrir a notícia no app (Notícia) ou abrir
  o link fora do app (Externo); alertas clicáveis MUST ter indicação visual de que são clicáveis.
- **FR-011**: A aba Alertas MUST ser restrita a usuários logados, como o restante do app.
- **FR-012**: O app MUST indicar quantos alertas o associado ainda não viu e permitir "Marcar tudo como
  lido"; o estado de leitura MUST acompanhar a conta, não só o aparelho.

**Notificação push**

- **FR-013**: O app MUST permitir que o associado ative e desative as notificações por aparelho; o
  pedido de permissão do navegador MUST ser feito apenas após ação explícita do associado.
- **FR-014**: Ao publicar um alerta, o sistema MUST enviar uma notificação push a todos os aparelhos com
  notificações ativas, com a mensagem do alerta; o toque na notificação MUST levar ao mesmo destino do
  toque no alerta (aba Alertas no caso Avulso).
- **FR-015**: O envio MUST ocorrer uma única vez por alerta e MUST NOT bloquear nem atrasar o salvamento
  no backoffice; falhas por aparelho MUST ser registradas e aparelhos com inscrição inválida MUST ser
  descartados.
- **FR-016**: Sair da conta num aparelho MUST interromper as notificações daquele aparelho.

### Key Entities *(include if feature involves data)*

- **Alerta**: tipo (Avulso/Notícia/Externo), mensagem, ícone, cor, notícia vinculada (opcional), link
  externo (opcional), situação (pendente — aguardando a publicação da notícia — ou publicado), data de
  publicação, autor, indicação de que o push já foi enviado.
- **Inscrição de notificação**: um aparelho/navegador de um associado autorizado a receber push; pertence
  a um usuário; pode ser removida pelo associado, pelo logout ou quando o serviço de push a recusar.
- **Leitura de alertas**: marca, por associado, até quando ele já viu os alertas (base do contador de
  não lidos).
- Relaciona-se com **Notícia** (existente) e **Usuário** (existente).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um editor cria e publica um alerta em menos de 1 minuto.
- **SC-002**: 95% das notificações chegam aos aparelhos com notificações ativas em até 1 minuto após a
  publicação.
- **SC-003**: Em 100% dos testes, o toque no alerta (ou na notificação) leva ao destino correto do tipo.
- **SC-004**: Nenhuma notícia gera mais de um alerta automático, e nenhum alerta gera mais de uma
  notificação por aparelho.
- **SC-005**: Um alerta criado junto com uma notícia agendada só aparece no app depois da publicação da
  notícia (0 envios antecipados).
- **SC-006**: A aba Alertas abre com a lista em até 2 segundos numa conexão móvel comum.

## Assumptions

- **Escolha de ícone e cor é do editor, no cadastro**: o trecho "ao clicar, várias opções de ícones e
  cores para o usuário escolher" foi entendido como a escolha feita por quem cria o alerta no backoffice;
  o associado não personaliza ícones/cores no app.
- **Público**: todos os associados com acesso ao app (usuários logados); não há segmentação por grupo,
  região ou interesse nesta versão.
- **Publicação imediata**: alertas criados direto em "Alertas" são publicados ao salvar; não há
  agendamento próprio de alerta (só o herdado da notícia agendada) nem data de expiração.
- **Notícia "no site ou app"**: o destino é a notícia dentro do app Conecta, que é o site dos associados.
- **Rótulo**: não há campo de categoria do alerta (Mercado/Regulação/Setor como no protótipo); o ícone e
  a cor cumprem esse papel. Os filtros por categoria do protótipo ficam fora desta versão.
- **Idioma**: mensagem cadastrada em um único idioma (pt-BR); não há tradução automática.
- **Plataformas de push**: navegadores com suporte a Web Push (Chrome/Edge/Firefox no Android e desktop,
  Safari com o app instalado na tela de início no iOS 16.4+). Onde não houver suporte, o alerta aparece só
  na lista do app.
- **Backoffice e app móvel legado (`mobile/`)** não recebem push; o MAUI legado não é alterado.
- **Retenção**: a lista do app mostra os alertas dos últimos 90 dias; alertas mais antigos continuam no
  backoffice.
