# Data Model: armazenamento S3

Sem tabelas novas: os arquivos vivem no bucket; o serviço não persiste metadados (sem uso exposto).

## S3Settings (seção `S3`)

| Campo | Obrigatório | Regra |
|---|---|---|
| `ServiceUrl` | sim, se `BucketName` preenchido | URL absoluta http(s) |
| `Region` | não | padrão da skill |
| `BucketName` | — | vazio ⇒ serviço não registrado |
| `Folder` | sim, se `BucketName` preenchido | sem `..`, sem barra inicial; padrão `abipesca` |
| `AccessKey` / `SecretKey` | sim, se `BucketName` preenchido | só via `.env` (`S3__AccessKey`, `S3__SecretKey`) |
| `PublicBaseUrl` | não | base do endereço público; senão URL pré-assinada (skill) |

## Arquivo armazenado (DTO de resultado)

- `key`: `{Folder}/{prefixo}/{yyyy/MM}/{guid}{ext}` — gerado pelo sistema; o nome enviado nunca
  compõe o caminho (só a extensão, validada pelo tipo).
- `contentType`: `image/jpeg|png|webp|gif`.
- `size`: bytes, 1 … 5 MB.
- `url`: endereço de exibição.

Validações: tipo fora da lista → erro de validação; tamanho 0 ou > 5 MB → erro; qualquer chave
recebida pelo serviço (ler/apagar/existe) normalizada e recusada se sair de `{Folder}/`.
