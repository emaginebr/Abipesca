# Research: substituir o zTools por S3 e remover submodules NAuth/zTools

## R1 — Armazenamento

- **Decision**: seguir a skill `dotnet-s3` integralmente (AWSSDK.S3, `S3Settings` via IOptions com
  `ServiceUrl`/`BucketName`/`Folder`/`Region`/`AccessKey`/`SecretKey`, validação na subida,
  `IS3AppService`/`S3AppService`, proteção contra path traversal, mapeamento de erros, testes).
  Regras de imagem (FR-003: JPEG/PNG/WebP/GIF ≤ 5 MB) e caminho gerado pelo sistema (FR-004) ficam
  no serviço.
- **Rationale**: skill do projeto para S3; o provedor dos legados (DigitalOcean Spaces) é
  compatível.
- **Exposição**: nenhuma (decisão C): sem controller, sem tela. Só DI + testes.
- **Config ausente**: como a feature não expõe uso, a validação na subida só roda quando a seção
  `S3` estiver configurada? **Não** — FR-005 pede validação na subida. Decisão: registrar o serviço e
  validar quando `S3:BucketName` estiver preenchido; sem bucket o serviço não é registrado e a
  aplicação sobe (evita bloquear ambientes que ainda não têm bucket). Configuração **parcial**
  (bucket sem chaves, URL inválida, pasta com `..`) falha na subida.
- **Alternatives**: exigir S3 sempre (bloquearia ambientes atuais sem bucket, sem nenhum uso que
  justifique); guardar em disco local (não atende o pedido).

## R2 — Remoção do zTools do ambiente

- **Decision**: remover o serviço `ztools-api` e as variáveis `zTools__ApiUrl` de `nnews-api` e
  `bazzuca-api` no `docker-compose.yml`; remover `ZTOOLS_API_URL` do `.env.example` e trocar o
  comentário de MailerSend. Variáveis do zTools que eram só dele (ex.: ChatGPT) saem; as de
  MailerSend/S3 continuam (usadas pelo backend).
- **Impacto aceito**: NNews perde upload de imagem e IA.

## R3 — Remoção dos submodules

- **Decision**: `git submodule deinit -f` + `git rm -f` para `NAuth`, `nauth-react`, `zTools`;
  apagar `.git/modules/{NAuth,nauth-react,zTools}`; remover `update-nauth.ps1`.
- **Verificação de dependências**: backend não referencia; admin já sem `nauth-react`; `nnews-react`
  declara `nauth-react` do npm (não `file:`); `docker/nginx/Dockerfile` já não copia
  `nauth-react`; mobile usa `mobile/Lib/NAuth.DTO.dll`? — checar no implement; se só houver DLL
  vendorizada não referenciada, remover junto.
- **Rollback**: reverter o commit restaura `.gitmodules` e o gitlink; `git submodule update --init`.

## R4 — Script de banco

- **Decision**: remover o bloco "NAuth Tables" de `docker/postgres/migrations.sql` (sequences e
  tabelas `roles`, `users`, `user_roles`, `user_addresses`, `user_documents`, `user_phones` e o seed
  do admin). Só afeta instalações novas (init roda no primeiro start); bancos existentes intactos.
  A migração EF `CopyNAuthUsers` já é condicional (`to_regclass`). O admin de instalações novas vem
  do `Bootstrap:*`.

## R5 — Documentação

- **Decision**: constitution 1.4.0 (submodules sem NAuth/nauth-react/zTools; S3 próprio via
  `dotnet-s3` nas skills e variáveis; `nauth-guide`/`ztools-guide` fora da tabela), `CLAUDE.md`,
  `docs/system-design.md` (diagramas), `admin/src/lib/constants.ts` (comentário "// NAuth" →
  "// Auth"), `admin/.env` local (fora do Git) → `/api/abipesca`.
- Menções que **ficam** (não são dependência): iss/aud "NAuth" no token, migração `CopyNAuthUsers`,
  verificação BCrypt "legado NAuth", nome do projeto mobile `NAuth.Maui` (legado).
