# Research: 012-ai-single-generate

- **D1 — Proposta em vez de rascunho**: o backend devolve os campos e não grava artigo. *Por quê*: FR-005
  (nada gravado até Salvar). *Alternativa*: criar rascunho e abrir edição (comportamento atual) — rejeitada
  pela spec.
- **D2 — Capa enviada no momento da geração**: a imagem é gerada e enviada ao armazenamento antes de
  devolver a proposta; o formulário só guarda a key. *Por quê*: reaproveita o mesmo fluxo de capa do
  upload manual; se o editor descartar, sobra um arquivo órfão (aceito pela spec, Assumptions).
- **D3 — Slug sugerido pelo título**: `SlugGenerator.Normalize` no backend; o Salvar continua resolvendo
  colisões com sufixo. *Alternativa*: pedir slug ao modelo — desnecessário e menos previsível.
- **D4 — Remoção das rotas de imagem avulsa e revisão**: decisão Q1=A deixa essas rotas sem consumidor;
  removê-las evita superfície morta. A tabela `ai_generations` mantém o histórico (sem migração).
