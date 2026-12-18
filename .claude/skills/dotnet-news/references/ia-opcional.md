# Extensão opcional: artigo gerado ou revisado por IA

Fora do padrão. Implemente **só com pedido explícito** do usuário e com o provedor de IA que ele
escolher (para Claude, carregue a skill `claude-api`). Nada de zTools ou outro serviço intermediário.

## Comportamento (extraído do NNews)

- **Gerar**: `POST /news/articles/ai` `{ prompt, generateCoverImage }` → o servidor envia ao modelo o
  pedido, o idioma do site e a lista de categorias (`id`, `title`), pedindo saída estruturada
  `{ title, summary, content (HTML), categoryId, tags[] }`. O resultado vira um artigo **Draft** do
  usuário da sessão, passando pelas mesmas regras (sanitização, slug, tags, validação).
- **Revisar**: `POST /news/articles/{id}/ai` `{ prompt }` → envia o artigo atual e devolve uma
  **proposta** (não grava sozinho); a tela mostra o diff e o editor aceita ou descarta.
- **Capa gerada** (se o provedor tiver geração de imagem): baixa os bytes e grava pela
  `IS3AppService` como qualquer upload.

## Regras

- A chave do provedor só em secrets (`dotnet-env`); recurso desligado quando a chave estiver vazia (a
  UI esconde os botões).
- `categoryId` retornado é validado contra as categorias existentes; inválido → categoria padrão ou
  erro.
- Saída do modelo é **não confiável**: sanitize o HTML e valide todos os campos como entrada de usuário.
- Limite por usuário (ex.: 20 gerações/dia) e tempo máximo da chamada.
- Testes com o cliente do provedor mockado: saída válida vira Draft; saída com `<script>` é limpa;
  `categoryId` inexistente é tratado.
