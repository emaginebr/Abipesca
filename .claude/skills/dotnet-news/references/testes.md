# Testes

Backend com a `dotnet-test` (xUnit + Moq + FluentAssertions); testes HTTP opcionais com a
`dotnet-test-api`. Frontend com Vitest quando o projeto tiver.

## Obrigatórios (backend)

**Domínio do artigo**
- Cada transição válida da máquina de estados e as inválidas (ex.: arquivar rascunho, agendar no
  passado) lançando erro de domínio.
- Slug congelado depois da primeira publicação.
- Criar sempre nasce `Draft`, com autor da sessão.

**Slug**
- Normalização (acentos, símbolos, hifens, tamanho).
- Sufixo `-2`, `-3` quando já existe.

**Tags**
- Lista com repetidas/maiúsculas/espaços vira conjunto único; limite de 10.
- Existentes reaproveitadas e novas criadas com uma consulta de leitura (verificar no mock que não há
  uma chamada por tag).
- Merge move vínculos sem duplicar e apaga a origem.

**Categorias**
- Recusa ciclo em profundidade (A→B→C, mover A para baixo de C).
- Recusa excluir com filhos ou artigos.

**Visibilidade** (com banco em memória/SQLite ou consulta sobre lista)
- Anônimo (`roles = null`) não vê: artigo com papel, rascunho, revisão, agendado futuro, arquivado.
- Usuário com papel `x` vê público + artigos de `x`, não os de `y`.
- Por slug, artigo não visível → 404.

**Sanitização**
- Remove `<script>`, `on*=`, `javascript:`, `<iframe>`, `style` perigoso; mantém formatação permitida.
- `img` de domínio externo removida; do S3 do projeto mantida.
- Links externos recebem `rel` seguro.

**Agendador**
- Publica só `Scheduled` com `published_at <= agora`; rodar de novo não altera nada.

**Imagens**
- Tipo/assinatura/tamanho inválidos recusados **sem** chamar o S3; válido chama `UploadAsync` com
  `subFolder: "news"`; 503 quando o serviço não está registrado.

## Roteiro manual

1. Criar categoria, artigo com tags novas e capa; publicar; abrir `/noticias/{slug}` anônimo.
2. Restringir o artigo a um papel; anônimo recebe 404; usuário com o papel vê.
3. Agendar para daqui a 2 minutos; conferir que aparece sozinho.
4. Colar HTML com `<script>` no editor; conferir que não chega ao banco nem à tela.
5. Mesclar duas tags; conferir contagens.
