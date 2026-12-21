# Quickstart: IA no backoffice

1. No `.env`, preencha:
   ```env
   AI__APIKEY=sk-...                       # chave da Alibaba Model Studio (secret)
   AI__BASEURL=https://dashscope-intl.aliyuncs.com/compatible-mode/v1
   AI__IMAGEBASEURL=https://{WorkspaceId}.<regiao>.maas.aliyuncs.com/compatible-mode/v1
   ```
   Para imagens também é preciso o S3 (`S3__BUCKETNAME`, `S3__PUBLICBASEURL` para imagens no conteúdo).
2. `docker-compose up --build abipesca-api abipesca-backoffice` (a migration `AddAiGenerations` roda na subida).
3. Entre no backoffice como editor → **Notícias** → **Gerar com IA**: descreva o tema, marque "gerar
   capa" se quiser → o rascunho abre na tela de edição.
4. Na edição: **Gerar imagem** (capa ou conteúdo) e **Revisar com IA** (aceitar/descartar a proposta).
5. Sem `AI__APIKEY` os botões somem e `/ai/*` responde 503.

Verificação automática: `dotnet test backend/Abipesca.sln` e `npm run build` em `backoffice/`.
