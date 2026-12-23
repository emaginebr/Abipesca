# Research: Cadastro de usuários só por admin

## R1 — Onde a criação de usuário mora
- **Decision**: `POST /users` no `UsersController` (já `ADMIN_POLICY`), lógica em `UserService.CreateAsync`.
- **Rationale**: o controller e o serviço de usuários já fazem a gestão administrativa (busca, leitura,
  edição com papéis); a criação é a operação que faltava no mesmo recurso.
- **Alternatives**: manter `/auth/register` exigindo admin — mistura autenticação com gestão e mantém
  um nome que sugere autocadastro.

## R2 — O que fazer com `POST /auth/register`
- **Decision**: remover a rota, `RegisterAsync`, `RegisterInfo` e o validador.
- **Rationale**: FR-010 exige que nenhuma conta seja criada sem admin, nem por chamada direta; código
  morto anônimo seria um risco. A rota passa a responder 404/405.
- **Alternatives**: devolver 403 fixo — mantém superfície sem uso.

## R3 — Senha inicial
- **Decision**: o admin informa a senha (mesma regra de força da troca de senha) e a confirmação; nenhum e-mail.
- **Rationale**: decisão Q2 = A; funciona com e-mail desligado (homologação).

## R4 — Papéis e admin na criação
- **Decision**: mesmas regras da edição: slugs precisam existir (400 caso contrário); `isAdmin` livre para o admin.
- **Rationale**: consistência com `UpdateAsync`; reaproveita o carregamento de papéis.

## R5 — Endereço antigo `/register`
- **Decision**: rota mantida só como `<Navigate replace>` para o login, no backoffice e no app.
- **Rationale**: links salvos e o service worker antigo não caem em 404.

## R6 — Link de associação no app
- **Decision**: constante `MEMBERSHIP_URL` no app, aberta em nova aba com `rel="noopener noreferrer"`.
- **Rationale**: URL pública e fixa; não é segredo nem configuração por ambiente (constitution: `.env` só secrets).

## R7 — Mobile MAUI legado
- **Decision**: não alterado; o cadastro dele passa a falhar (aceito na spec).
