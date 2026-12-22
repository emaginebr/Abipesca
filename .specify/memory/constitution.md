<!--
Sync Impact Report (2.1.1)
- Version change: 2.1.0 → 2.1.1 (PATCH: backoffice e app independentes no ambiente local, cada um
  com porta própria e proxy da API; o backoffice deixa de ser a porta de entrada do app)
- Seções: Infraestrutura e Deploy (compose e imagens)
- Templates: ✅ CLAUDE.md, ✅ README.md; plan/spec/tasks templates sem impacto
- TODOs: nenhum

Sync Impact Report (2.1.0)
- Version change: 2.0.0 → 2.1.0 (MINOR: imagem abipesca-web dividida em abipesca-backoffice e
  abipesca-app, cada uma com Dockerfile na pasta do componente)
- Seções: Infraestrutura e Deploy (imagens); Estrutura (docker/ só com postgres)
- Templates: ✅ CLAUDE.md
- TODOs: nenhum

Sync Impact Report (2.0.0)
- Version change: 1.6.0 → 2.0.0 (MAJOR: Princípio I redefinido — o projeto não tem mais submodules;
  BazzucaMedia/bazzuca-react removidos; redes sociais fora do escopo)
- Princípios modificados: I. "Submodules Somente Leitura" → "Sem Submodules e Sem Dependências
  Legadas"; III. Estrutura (árvore sem submodules)
- Seções: Backend (banco, compatibilidade do JWT, variáveis), Backoffice (dependências, providers,
  URLs), App, Infraestrutura (compose e imagens sem APIs de submodules), Agentes
- Templates: ✅ .specify/templates/plan-template.md, ✅ CLAUDE.md, ✅ .claude/agents/*.md
- TODOs: nenhum

Sync Impact Report (1.6.0)
- Version change: 1.5.0 → 1.6.0 (MINOR: NNews e nnews-react removidos; notícias só pelo módulo próprio)
- Princípios modificados: II. Submodules (tabela só com BazzucaMedia; NNews/nnews-react na lista de
  removidos); III. Estrutura (árvore sem NNews/nnews-react)
- Seções: Backoffice (dependências, providers, URLs), App, Mobile (legado sem notícias), Backend
  (exposição e compatibilidade do JWT), Infraestrutura (compose sem nnews-api)
- Templates: ✅ .specify/templates/plan-template.md, ✅ CLAUDE.md
- TODOs: nenhum

Sync Impact Report (1.5.0)
- Version change: 1.4.1 → 1.5.0 (MINOR: frontend/ dividido em dois projetos independentes,
  backoffice/ e app/; painel passa de /admin para /backoffice, com /admin redirecionando)
- Princípios modificados: III. Estrutura do Repositório (backoffice/ e app/ no lugar de frontend/;
  regra de independência entre os dois); IV. Responsabilidades dos Agentes (react-developer →
  backoffice/ e app/); V. Regras Gerais (secrets em código cliente)
- Seções: "Frontend (`frontend/`)" → "Backoffice (`backoffice/`)"; adicionada "App Conecta (`app/`)";
  Infraestrutura e Deploy (imagem abipesca-web serve /backoffice e /app; /admin → /backoffice)
- Templates: ✅ .specify/templates/plan-template.md, ✅ .specify/templates/tasks-template.md,
  ✅ CLAUDE.md, ✅ .claude/agents/*.md; specs antigas (001–005) mantidas como histórico
- TODOs: nenhum

Sync Impact Report (1.4.1)
- Version change: 1.4.0 → 1.4.1 (PATCH: TODO(estrutura) concluído — admin/ renomeado para frontend/,
  Contexts/ e Services/ com o casing exigido; nenhuma regra nova)
- Seções alteradas: III (TODO removido), Frontend › Case Sensitivity (nota de TODO removida),
  Governança (lista de TODOs)
- Templates: sem mudanças
- TODOs adiados: nenhum

Sync Impact Report (1.4.0)
- Version change: 1.3.0 → 1.4.0 (MINOR: submodules NAuth/nauth-react/zTools removidos; armazenamento
  S3 próprio via skill dotnet-s3)
- Seções alteradas: I (tabela de submodules e regras), II (dotnet-s3), III (árvore), Backend ›
  Variáveis de Ambiente, Infraestrutura (compose sem ztools-api)
- Templates: sem mudanças (gate "Sem novas dependências legadas" continua válido)
- Impacto aceito: NNews perde upload de imagens e IA sem o zTools
- TODOs adiados: TODO(estrutura)

Sync Impact Report (1.3.0)
- Version change: 1.2.0 → 1.3.0 (MINOR: proibição explícita do padrão multi-tenant)
- Seções alteradas: I (nova regra: instalação única, sem multi-tenant), Backend › Autenticação e
  Segurança (claim de organização removida da compatibilidade), Variáveis de Ambiente (variável de
  organização removida)
- Templates: ✅ plan-template.md (gate "Sem multi-tenant")
- Impacto aceito: telas que dependem de NNews/Bazzuca (submodules a descontinuar) deixam de
  funcionar sem a claim de organização
- TODOs adiados: TODO(estrutura)

Sync Impact Report (1.2.0)
- Version change: 1.1.0 → 1.2.0 (MINOR: mobile MAUI reclassificado como legado — guidance material)
- Seções alteradas: II (maui-architecture só manutenção), III (mobile/ legado), IV
  (dotnet-mobile-developer só manutenção), Mobile (aviso de legado), TODO(estrutura) (frase obsoleta
  sobre backend/ removida)
- Templates: ✅ plan-template.md (gate "Mobile legado" adicionado); spec/tasks sem mudanças
- Runtime: ✅ CLAUDE.md já marca mobile/ como legado
- TODOs adiados: TODO(estrutura)

Sync Impact Report (1.1.0)
- Version change: 1.0.0 → 1.1.0 (MINOR: TODO(auth) resolvido — autenticação própria no backend)
- Seções alteradas: I (status NAuth/nauth-react), II (skills de auth), Backend › Autenticação e
  Segurança, Variáveis de Ambiente, Checklist do Backend, Frontend (providers/auth), Mobile (auth),
  Infraestrutura (compose sem nauth-api)
- Templates: ✅ plan-template.md (gates seguem válidos) — sem outras mudanças
- TODOs adiados: TODO(estrutura)

Sync Impact Report (1.0.0)
- Version change: (template não preenchido) → 1.0.0
- Princípios definidos (antes: placeholders [PRINCIPLE_1..5_NAME]):
  I. Sem Submodules e Sem Dependências Legadas (NÃO NEGOCIÁVEL)
  II. Skills Obrigatórias
  III. Estrutura do Repositório por Componente
  IV. Responsabilidades dos Agentes
  V. Regras Gerais: Segurança, Docker, Versionamento e Commits
- Seções adicionadas: Backend (`backend/`), Frontend (`frontend/`), Mobile (`mobile/`),
  Infraestrutura e Deploy, Governança (preenchida)
- Seções removidas: [SECTION_2_NAME], [SECTION_3_NAME] (substituídas pelas seções de componentes)
- Templates:
  ✅ .specify/templates/plan-template.md (Constitution Check com gates do Abipesca + nota de estrutura)
  ✅ .specify/templates/spec-template.md (sem mudanças necessárias)
  ✅ .specify/templates/tasks-template.md (sem mudanças necessárias; caminhos vêm do plan)
  ⚠ .specify/templates/commands/*.md (diretório inexistente — nada a verificar)
- TODOs adiados: TODO(auth) — migrar NAuth → dotnet-auth; TODO(estrutura) — renomear admin/ →
  frontend/, alinhar casing de contexts/, criar backend/
-->
# Abipesca Constitution

> Padrões obrigatórios de stack tecnológica, convenções de código, arquitetura, estrutura de pastas e
> responsabilidades dos agentes que devem ser seguidos por todos os contribuidores (pessoas e agentes).

## Core Principles

### I. Sem Submodules e Sem Dependências Legadas (NÃO NEGOCIÁVEL)

O Abipesca não usa git submodules: todo o código está neste repositório (`backend/`, `backoffice/`,
`app/` e o legado `mobile/`).

- **NÃO** adicionar submodules. NAuth, nauth-react, zTools, NNews, nnews-react, BazzucaMedia e
  bazzuca-react foram **descontinuados e removidos**; **NÃO** reintroduzi-los (nem como submodule, nem
  como pacote, nem como serviço): autenticação é do backend próprio (`dotnet-auth`), e-mail via
  `dotnet-mailersend`, armazenamento de arquivos via `dotnet-s3` e notícias pelo módulo próprio
  (skill `dotnet-news`).
- **Redes sociais estão fora do escopo**: o projeto **NÃO** gerencia clientes, contas, posts nem
  publicação em redes sociais.
- As tabelas antigas dos serviços removidos (NNews e Bazzuca) ficam no banco, sem uso; **NUNCA**
  são lidas nem alteradas pelo backend. Apagá-las é decisão separada do usuário.
- O Abipesca é uma **instalação única** (uma organização, um banco). **NÃO** usar o padrão
  multi-tenant: nada de identificador de organização no token, na configuração, nos dados ou nas
  requisições, nem a skill `dotnet-multi-tenant`.

**Racional**: as dependências externas viraram custo sem retorno (builds quebrados, serviços fora do
ar, multi-tenant indesejado); manter tudo no repositório dá rastreabilidade e um só ciclo de versão.

### II. Skills Obrigatórias

Para implementação de novas entidades e funcionalidades, as seguintes skills **DEVEM** ser utilizadas:

| Skill | Quando usar | Invocação |
|---|---|---|
| **dotnet-architecture** | Criar/modificar entidades, services, repositories, DTOs, migrations, DI no backend | `/dotnet-architecture` |
| **dotnet-auth** | Autenticação de usuários no backend (JWT, cadastro, login, `me`, senha, papéis) | `/dotnet-auth` |
| **dotnet-mailersend** | Envio de e-mail transacional (ex.: recuperação de senha) | `/dotnet-mailersend` |
| **dotnet-s3** | Armazenamento de arquivos (S3/DigitalOcean Spaces) no backend | `/dotnet-s3` |
| **react-architecture** | Criar Types, Service, Context, Hook e registrar Provider no backoffice ou no app | `/react-architecture` |
| **maui-architecture** | **Somente manutenção do app legado** (`mobile/`): correções em Models SQLite, ViewModels, Pages XAML, Shell e DI no `MauiProgram.cs` | `/maui-architecture` |
| **k8s-deploy** | Configurar e operar o deploy no cluster Kubernetes | `/k8s-deploy` |

**NÃO** reimplemente esses padrões manualmente — siga as skills.

### III. Estrutura do Repositório por Componente

O projeto é dividido em componentes, **cada um na sua pasta**. Nenhum código de um componente pode
ficar fora da sua pasta, e a raiz contém só arquivos de repositório, documentação e infraestrutura.

```text
/
├── backend/              # API .NET própria (dotnet-developer)
├── backoffice/           # painel administrativo React, servido em /backoffice (react-developer)
├── app/                  # app ABIPESCA Conecta (PWA React para associados), servido em /app (react-developer)
├── mobile/               # app .NET MAUI — LEGADO, só manutenção (dotnet-mobile-developer)
├── docker/               # scripts/migrations do postgres (devops-engineer); Dockerfiles ficam em cada componente
├── docker-compose.yml    # stack local (devops-engineer)
├── design/               # assets e materiais de design (ux-designer)
├── docs/                 # documentação (analyst)
├── deploy/k8s/           # manifestos Kubernetes (devops-engineer)
└── .github/workflows/    # pipelines (devops-engineer)
```

- `backoffice/` e `app/` são projetos **independentes**: cada um tem seu `package.json`, suas
  dependências, seus testes e seu build. **NENHUM** importa código da pasta do outro; o que for comum
  (ex.: cliente de autenticação) é duplicado de forma mínima. A sessão é compartilhada pela mesma
  origem e pela chave `abipesca_token` no localStorage — mudar essa chave exige mudar nos dois.

- Os contratos entre componentes (DTOs ↔ types TypeScript / DTOs ↔ Models) DEVEM usar os mesmos
  nomes de propriedades em camelCase no JSON.
- Cada componente tem build, testes e Dockerfile próprios dentro da sua pasta.
- O app mobile .NET MAUI (`mobile/`) é **LEGADO e será abandonado**: **NÃO** criar funcionalidades
  novas nele; só correções pontuais quando o usuário pedir. Funcionalidades novas vão para backend +
  backoffice/app. A pasta permanece até a desativação definitiva do app.

---

### IV. Responsabilidades dos Agentes

Toda tarefa DEVE ser executada pelo agente responsável. Um agente que receber uma tarefa fora do seu
escopo DEVE declarar que ela está fora do escopo, indicar o agente responsável e parar.

| Agente | Responsabilidade | Pastas |
|---|---|---|
| `analyst` | Documentação, README, diagramas Mermaid; especificações e análise de requisitos | `docs/`, `README.md` |
| `ux-designer` | Direção visual, design tokens, mockups HTML/CSS, specs de componentes, ícones/banners — **nunca** código `.tsx`/XAML | `design/`, `docs/design/` |
| `dotnet-developer` | API .NET própria: Clean Architecture, EF Core, migrations, validação, autenticação, configuração | `backend/` |
| `react-developer` | Frontend React + TypeScript (backoffice e app): types, services, contexts, hooks, páginas, i18n, PWA, implementação dos designs do `ux-designer` | `backoffice/`, `app/` |
| `dotnet-mobile-developer` | **Somente manutenção** do app .NET MAUI legado (correções pedidas pelo usuário, build do APK) — sem funcionalidades novas | `mobile/` |
| `qa-developer` | Testes unitários (`<Solution>.Tests`) e testes de API (`<Solution>.ApiTests`) — só testes | projetos de teste em `backend/` |
| `devops-engineer` | Infraestrutura: Dockerfiles, ambientes .NET (`dotnet-env`: `appsettings.{Ambiente}.json`, `docker-compose`, `.env`), deploy em produção no cluster Kubernetes (`k8s-deploy`), operação do cluster, DNS/Cloudflare, schema compartilhado do postgres | `deploy/`, `docker/`, `.github/workflows/`, `Dockerfile`s, `docker-compose*.yml`, `appsettings.*.json`, `.env.example`, `migrate.sh` |

Nenhum agente reintroduz submodules nem dependências removidas (ver Princípio I).

**Regras de colaboração**

- **Fluxo de uma funcionalidade**: `analyst` (especificação) → `ux-designer` (design, se houver UI)
  → desenvolvedor(es) do componente → `qa-developer` (testes) → `devops-engineer` (deploy).
- Mudança que atravessa componentes (ex.: novo endpoint + tela) é dividida por agente; nenhum agente
  implementa a parte do outro.
- Ajustes de aplicação exigidos pelo deploy (endpoint `/health`, forwarded headers, variáveis de
  ambiente) são feitos pelo desenvolvedor do componente, a pedido do `devops-engineer`.
- O `ux-designer` entrega especificações; quem converte em código é o `react-developer` (web).
  O `dotnet-mobile-developer` só atua em correções do app legado.

### V. Regras Gerais: Segurança, Docker, Versionamento e Commits

- **Docker** roda apenas dentro do WSL2 (skill `wsl-docker`) — **NÃO** existe `docker` no Windows;
  não tente executá-lo diretamente no PowerShell/Git Bash.
- **Secrets** (connection strings, tokens, chaves) **NUNCA** entram no Git, em logs ou no código
  cliente (backoffice/app/mobile).
- **Versionamento** com GitVersion (`GitVersion.yml` + workflows `version-tag.yml` e
  `create-release.yml`, gerados pela skill `gitversion`).
- **Commits** usam o prefixo **`fix:`** (patch) por padrão. Outro prefixo — `feat:` (minor),
  `major:`/`breaking:`/`!` (major) — **somente** quando o usuário pedir explicitamente. Escopo
  opcional: `fix(api): ...`. Só commitar/push quando solicitado.
- **Documentação** em `docs/` (pt-BR por padrão, sufixo `.pt-BR.md`), mantida pelo agente `analyst`.
- Cada agente só altera as pastas sob sua responsabilidade (seção **Responsabilidades dos Agentes**).

---

## Backend (`backend/`)

Responsável: `dotnet-developer` (testes: `qa-developer`). API própria do Abipesca, para regras de
negócio do projeto (autenticação, usuários, papéis e notícias).

### Stack Tecnológica

| Tecnologia | Versão | Finalidade |
|---|---|---|
| .NET | 8.0 | Runtime e framework principal |
| Entity Framework Core | 9.x | ORM e migrações |
| PostgreSQL | 16 | Banco de dados relacional (banco compartilhado `abipesca`) |
| Swashbuckle | 8.x | Swagger / OpenAPI |

- **NÃO** introduzir ORMs alternativos (Dapper, etc.) — EF Core é o único ORM permitido.
- Skills de apoio: `dotnet-env` (ambientes Development/Docker/Production — arquivos de ambiente
  pelo `devops-engineer`, classes `IOptions` pelo `dotnet-developer`),
  `dotnet-fluent-validation` (validação),
  `dotnet-test` / `dotnet-test-api` (testes, via `qa-developer`).
- Exposto pelo nginx/ingress em `/api/abipesca/`.

### Convenções de Código (.NET)

| Elemento | Convenção | Exemplo |
|---|---|---|
| Namespaces | PascalCase, file-scoped | `namespace Abipesca.Domain.Services;` |
| Classes / Interfaces | PascalCase | `CampaignService`, `ICampaignRepository` |
| Métodos | PascalCase | `GetById()`, `MapToDto()` |
| Propriedades | PascalCase | `CampaignId`, `CreatedAt` |
| Campos privados | _camelCase | `_repository`, `_context` |
| Constantes | UPPER_CASE | `BUCKET_NAME` |

- `[JsonPropertyName("camelCase")]` em todas as propriedades de DTOs.
- DTOs seguem `Info`, `InsertInfo`, `Result` e as chaves `sucesso`, `mensagem`, `erros`
  (detalhes na skill `dotnet-architecture`).

### Banco de Dados (PostgreSQL)

| Elemento | Convenção | Exemplo |
|---|---|---|
| Tabelas | snake_case plural | `campaigns`, `campaign_entries` |
| Colunas | snake_case | `campaign_id`, `created_at` |
| Primary Keys | `{entidade}_id`, bigint identity | `campaign_id bigint PK` |
| Constraint PK | `{tabela}_pkey` | `campaigns_pkey` |
| Foreign Keys | `fk_{pai}_{filho}` | `fk_campaign_entry` |
| Delete behavior | `ClientSetNull` | Nunca Cascade |
| Timestamps | `timestamp without time zone` | Sem timezone |
| Strings | `varchar` com MaxLength | `varchar(260)` |
| Booleans | `boolean` com default | `DEFAULT true` |
| Status/Enums | `integer` | `DEFAULT 1` |

> DbContext, Fluent API e migrações (`dotnet ef`) são detalhados na skill `dotnet-architecture`.

- O banco `abipesca` guarda também as tabelas legadas de NNews e Bazzuca, criadas por
  `docker/postgres/migrations.sql` (aplicado com `./migrate.sh`) e sem uso. As tabelas da API própria
  são geridas pelas migrações EF Core do `backend/` e **NUNCA** alteram as tabelas legadas.

### Autenticação e Segurança

A autenticação de usuários é do backend próprio, seguindo **exclusivamente** a skill `dotnet-auth`:

| Aspecto | Padrão |
|---|---|
| Emissor do token | Backend próprio (`/api/abipesca/auth/*`): cadastro, login, `me`, troca e recuperação de senha |
| Esquema | JWT Bearer (`JwtBearerDefaults.AuthenticationScheme`), HS256, secret compartilhado (`JWT_SECRET`, só ASCII, ≥ 32 bytes) |
| Compatibilidade | `iss=NAuth`, `aud=NAuth.API` e claims `userId`, `isAdmin`, `ClaimTypes.Name/Email/NameIdentifier/Role` — formato herdado do NAuth, mantido para não invalidar sessões |
| Expiração | 90 dias (`Jwt:ExpirationDays`) |
| Senhas | `PasswordHasher` (PBKDF2); hashes BCrypt migrados do NAuth são aceitos e regravados no 1º login |
| Administração | política `Admin` = claim `isAdmin == "true"` |
| Header | `Authorization: Bearer {token}` |
| Usuário logado | sempre pelas claims do token — nunca do body/query |
| Proteção de rotas | `[Authorize]` na classe do controller, `[AllowAnonymous]` explícito nos públicos |

- **NÃO** criar esquemas de autenticação fora da skill `dotnet-auth`.
- Login, cadastro e recuperação de senha com limite de tentativas por IP e mensagens genéricas.
- **NUNCA** logar senha, hash ou token, nem expor connection strings ou secrets em respostas da API.
- Controllers com dados sensíveis DEVEM ter `[Authorize]`.
- CORS `AllowAnyOrigin` apenas em Development.
- A API confia em forwarded headers (`X-Forwarded-For`/`X-Forwarded-Proto`) e expõe `/health`.

### Variáveis de Ambiente

| Variável | Obrigatória | Descrição |
|---|---|---|
| `ConnectionStrings__Default` | Sim | Connection string PostgreSQL do Abipesca (banco `abipesca`) |
| `ASPNETCORE_ENVIRONMENT` | Sim | Development, Docker, Production |
| `Jwt__Secret` | Sim | Secret do JWT (só em secrets, nunca no Git) |
| `MailerSend__ApiKey` / `MailerSend__FromEmail` | Não | Envio do e-mail de recuperação (sem chave, o envio é pulado) |
| `S3__ServiceUrl` / `S3__BucketName` / `S3__Folder` | Não | Armazenamento de arquivos; sem bucket o serviço fica desligado; com bucket, configuração incompleta falha na subida |
| `S3__AccessKey` / `S3__SecretKey` | Se houver bucket | Credenciais do bucket (só em secrets, nunca no Git) |
| `App__FrontendUrl` | Sim | Base do link de redefinição de senha |

### Tratamento de Erros

```csharp
try { /* lógica */ }
catch (Exception ex) { return StatusCode(500, ex.Message); }
```

### Checklist do Backend

- [ ] Utilizou a skill `dotnet-architecture` para novas entidades
- [ ] Tabelas e colunas seguem snake_case no PostgreSQL
- [ ] Nenhuma tabela legada (NNews/Bazzuca) foi alterada
- [ ] Autenticação pela skill `dotnet-auth`, formato do token mantido (sem NAuth/zTools/NNews/Bazzuca)
- [ ] Controllers com dados sensíveis possuem `[Authorize]`
- [ ] Testes criados/atualizados pelo `qa-developer`

---

## Backoffice (`backoffice/`)

Responsável: `react-developer` (design: `ux-designer`). Painel administrativo web (servido em
`/backoffice/`; endereços antigos sob `/admin` redirecionam com 301 para o mesmo caminho) que consome
o backend próprio. As regras desta seção (stack, casing, convenções,
segurança, variáveis) valem também para o `app/`, salvo o que a seção do App disser.

### Stack Tecnológica

| Tecnologia | Versão | Finalidade |
|---|---|---|
| React | 19.x | Framework UI |
| TypeScript | 5.9 | Tipagem estática |
| React Router | 7.x | Roteamento SPA |
| Vite | 7.x | Build toolchain |
| Tailwind CSS | 3.4 | Estilização utility-first (layout, grid e componentes) |
| i18next / react-i18next | 25.x / 16.x | Internacionalização (pt e en) |
| Fetch API | Nativo | HTTP client (novos serviços; Axios 1.x só em código legado) |
| lucide-react / sonner / @radix-ui/react-dialog / react-quill-new | — | Ícones, toasts, modais e editor rich text |

- **Vite é o bundler obrigatório** — NÃO usar CRA, Webpack manual ou outros bundlers.
- **Tailwind CSS é obrigatório** — NÃO usar Bootstrap, React-Bootstrap, Material UI ou outros
  frameworks CSS de componentes.
- **NÃO** adicionar state management (Redux, Zustand, MobX) — Context API é o padrão.
- Providers aninhados: `AuthProvider` (próprio) → providers de notícias (próprios, Fetch no módulo `/news` do
  backend).
- Cores da marca no Tailwind: `brand-navy` (#203e64), `brand-blue` (#0693e3), `brand-orange`
  (#ff6900), `brand-gray` (#32373c). Dark mode via estratégia `class` (`dark:`).
- Path alias `@/*` → `src/*`.
- Skills de apoio: `add-react-i18n` (i18n), `react-modal`, `react-alert`, `frontend-design`.

### Case Sensitivity de Diretórios (Inviolável)

| Diretório | Casing | Motivo |
|---|---|---|
| `Contexts/` | Uppercase C | Compatibilidade Docker/Linux |
| `Services/` | Uppercase S | Compatibilidade Docker/Linux |
| `hooks/` | Lowercase h | Convenção React |
| `types/` | Lowercase t | Convenção TypeScript |

**Todos os imports DEVEM corresponder exatamente ao casing no disco.**

### Convenções de Código (TypeScript/React)

| Elemento | Convenção | Exemplo |
|---|---|---|
| Componentes | PascalCase | `LoginPage`, `CampaignCard` |
| Interfaces | PascalCase | `CampaignContextType` |
| Variáveis / Funções | camelCase | `getHeaders`, `loadCampaigns` |
| Constantes | UPPER_CASE | `AUTH_STORAGE_KEY` |
| Tipos | `interface` (não `type`) | `interface CampaignInfo {}` |
| Funções | Arrow functions | `const fn = () => {}` |
| Variáveis | `const` por padrão | `const campaigns = []` |

### Autenticação e Segurança

- Login pelo backend próprio (`/api/abipesca/auth`) via `AuthProvider`/`useAuth()` (cada projeto com o seu); **NÃO** usar `nauth-react`.
- Header `Authorization: Bearer {token}` em toda chamada autenticada.
- Ao receber **401**, limpar a sessão e redirecionar para o login; rotas protegidas usam
  `ProtectedRoute` (guarda o destino em `sessionStorage('redirectAfterLogin')`).
- **NUNCA** armazenar tokens em cookies — usar localStorage.
- **NUNCA** expor connection strings ou secrets no frontend.

### Variáveis de Ambiente e URLs

- As APIs são acessadas por caminhos relativos na mesma origem (`/api/abipesca`), roteados
  pelo nginx/ingress.

| Variável | Obrigatória | Descrição |
|---|---|---|
| `VITE_API_URL` | Não | URL base das APIs (vazio = mesma origem) |
| `VITE_SITE_BASENAME` | Não | Base path do React Router (padrão `/backoffice/`) |

**Prefixo obrigatório `VITE_`** — acessar via `import.meta.env.VITE_*`. **NÃO** usar `REACT_APP_`.

### Checklist do Backoffice e do App

- [ ] Utilizou a skill `react-architecture` para novas entidades
- [ ] Imports respeitam o casing exato dos diretórios
- [ ] Variáveis de ambiente usam prefixo `VITE_`
- [ ] Textos de UI traduzidos (pt e en) via i18next
- [ ] Telas novas seguem a especificação do `ux-designer`
- [ ] Nenhum import cruza `backoffice/` ↔ `app/`

## App Conecta (`app/`)

Responsável: `react-developer` (design: `ux-designer`; referência visual em
`design/prototipo-conecta/`). PWA para os associados, servido em `/app/`, que consome o backend
próprio (auth e notícias públicas `/news`).

- Mesma stack do backoffice (React 19, TS 5.9, Vite 7, Tailwind 3.4, i18next, Fetch API), **sem**
  pacotes `file:` e sem Axios.
- PWA pela skill `react-pwa`: escopo `/app/`, aviso de nova versão, versão vinda do GitVersion
  (`VITE_APP_VERSION`); o service worker **NUNCA** guarda respostas da API nem atende `/api`,
  `/backoffice` ou `/admin`.
- Cores e fontes do protótipo no Tailwind com prefixo `conecta-`; idioma pt/en (chave `conecta_lang`).
- Conteúdo offline guardado pelo próprio app (localStorage, chaves `conecta_*`), apagado ao sair.
- HTML de notícias sempre sanitizado no cliente antes de renderizar (além do servidor).
- Testes com Vitest + Testing Library obrigatórios para services, cache e rotas protegidas.

---

## Mobile (`mobile/`) — LEGADO

> **LEGADO — será abandonado.** Nenhuma funcionalidade nova no app MAUI; apenas correções pontuais
> pedidas pelo usuário. As regras abaixo valem só para essa manutenção.

Responsável: `dotnet-mobile-developer` (design: `ux-designer`). O app consome as APIs do backend próprio
(auth). As notícias vinham do NNews, removido: o app legado fica sem notícias (o substituto é o
app Conecta).

### Stack Tecnológica

| Tecnologia | Versão | Finalidade |
|---|---|---|
| .NET MAUI | 8.0 | Framework multiplataforma (Android; Windows em desenvolvimento) |
| CommunityToolkit.Mvvm | Latest | MVVM source generators (ObservableProperty, RelayCommand) |
| SQLite-net | Latest | Banco de dados local no dispositivo (quando houver) |
| AutoMapper | Latest | Mapeamento DTO ↔ Model SQLite |
| Shell | Nativo MAUI | Navegação e roteamento |

- Solução `mobile/Abipesca.sln`: app `Abipesca.Main` + bibliotecas `NAuth.Maui` e `NNews.Maui`
  (integração com as APIs) + DLLs de ACL/DTO em `mobile/Lib/`.
- **NÃO** usar outros ORMs no app (Dapper, EF Core) — SQLite-net é o único permitido.
- **NÃO** usar frameworks MVVM alternativos (Prism, MVVMLight) — CommunityToolkit.Mvvm é o padrão.
- **NÃO** usar Xamarin.Forms — apenas .NET MAUI.
- Build do APK pelo workflow `build-apk.yml`.

### Convenções de Código (MAUI)

| Elemento | Convenção | Exemplo |
|---|---|---|
| ViewModels | PascalCase + sufixo `ViewModel` | `CampaignListViewModel` |
| Pages | PascalCase + sufixo `Page` | `CampaignListPage` |
| Models SQLite | PascalCase | `CampaignModel` |
| ObservableProperties | camelCase (campo) → PascalCase (gerado) | `[ObservableProperty] string name;` → `Name` |
| Commands | PascalCase + sufixo `Command` (gerado) | `[RelayCommand] async Task LoadData()` → `LoadDataCommand` |
| Shell Routes | kebab-case | `campaign-detail` |

### Banco Local (SQLite)

| Elemento | Convenção | Exemplo |
|---|---|---|
| Tabelas | PascalCase plural (`[Table]`) | `[Table("Campaigns")]` |
| Primary Keys | `Id` ou `{Entidade}Id`, autoincrement | `[PrimaryKey, AutoIncrement] public int Id` |
| Colunas | PascalCase | `CampaignId`, `CreatedAt` |
| Strings | `[MaxLength]` quando aplicável | `[MaxLength(260)]` |
| Booleans | `bool` com default no construtor | `IsActive = true` |
| Status/Enums | `int` | `Status = 1` |

### Autenticação e Segurança

- Login pelo backend próprio (`AbipescaAuthClient` em `NAuth.Maui`, sem o pacote NAuth); header `Authorization: Bearer {token}` nas
  chamadas às APIs; ao receber **401**, limpar a sessão e voltar para o login.
- Tokens e dados sensíveis **só** em `SecureStorage`; `Preferences` apenas para configurações
  não sensíveis.
- **NUNCA** secrets ou API keys hardcoded no app.

### Tratamento de Erros

Try/catch nos Commands e exibição de alertas conforme a skill `maui-architecture`.

### Checklist do Mobile

- [ ] Utilizou a skill `maui-architecture` (Model, ViewModel, Page, Shell route)
- [ ] Models SQLite com `[Table]`, `[PrimaryKey]`, `[AutoIncrement]`
- [ ] ViewModels com CommunityToolkit.Mvvm
- [ ] Pages registradas no Shell e no DI (`MauiProgram.cs`)
- [ ] Tokens armazenados via SecureStorage

---

## Infraestrutura e Deploy

Responsável: `devops-engineer` (skill `k8s-deploy`).

- Desenvolvimento local: `docker-compose.yml` na raiz (postgres, abipesca-api, abipesca-backoffice,
  abipesca-app), com Docker dentro do WSL2.
- Produção roda no cluster Kubernetes compartilhado da emagine (`do-nyc2-emagine-k8s`), atrás do
  Cloudflare Tunnel `emagine-k8s` e do `ingress-nginx`. Namespace do projeto: `abipesca`.
- Manifestos em `deploy/k8s/` (Kustomize), gerados a partir dos templates da skill `k8s-deploy`;
  pipeline em `.github/workflows/deploy-prod.yml` (imagens no GHCR + `kubectl apply -k`).
- Imagens: `abipesca-api` (backend), `abipesca-backoffice` (nginx servindo `backoffice/` em
  `/backoffice`; `/admin` redireciona) e `abipesca-app` (nginx servindo `app/` em `/app`). Cada uma tem
  `Dockerfile` e `nginx.conf` na pasta do componente (contexto de build = a pasta). Backoffice e app
  são independentes: localmente cada um publica a sua porta (`BACKOFFICE_PORT`, padrão 3000;
  `APP_PORT`, padrão 3001), encaminha `/api/abipesca` para a API e depende só dela; o backoffice
  **não** serve nem encaminha `/app`. Em produção o ingress roteia cada caminho direto para o seu
  serviço.
- Secrets exclusivos do projeto no GitHub com prefixo `ABIPESCA` (ex.:
  `ABIPESCA_CONNECTION_STRING` → `ConnectionStrings__Default`, `ABIPESCA_JWT_SECRET` → `Jwt__Secret`);
  a pipeline usa só o kubeconfig da ServiceAccount do projeto, **nunca** o kubeconfig de admin.
- Sem TLS no Ingress (HTTPS termina na Cloudflare); a aplicação confia em forwarded headers.
- Toda alteração no cluster ou nos secrets exige confirmação explícita do usuário.

---

## Governance

- Esta constitution prevalece sobre qualquer outra prática ou preferência individual.
- Emendas só via `/speckit.constitution` (ou `/generate-constitution`), com incremento de versão
  semântico: MAJOR (remoção/redefinição de princípio), MINOR (princípio ou seção nova), PATCH
  (clarificação/redação).
- Todo plano (`/speckit.plan`) e toda revisão de código DEVEM verificar conformidade com estes
  princípios; desvios precisam de justificativa explícita no plano.
- TODOs pendentes: nenhum.

**Version**: 2.1.1 | **Ratified**: 2026-12-17 | **Last Amended**: 2026-12-19
