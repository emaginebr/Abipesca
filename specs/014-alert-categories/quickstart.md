# Quickstart — validar 014

1. `dotnet test backend/Abipesca.sln`; `npm run build` em `backoffice/` e `app/`; `npm run test` em `app/`.
2. Docker (WSL): rebuild `abipesca-api`, `abipesca-backoffice`, `abipesca-app`; a migração `AddAlertCategory` roda no startup.
3. Backoffice → Notícias/Categorias: garantir "Mercado", "Setor", "Regulação".
4. Backoffice → Alertas → Novo: escolher categoria; tipo Notícia sugere a categoria da notícia; salvar.
   Categoria inexistente via API → 400 "Categoria não encontrada.". Lista mostra e filtra por categoria.
5. App `/app/alerts`: chips "Todos" + categorias presentes; filtrar; rótulo em caixa alta na cor do alerta;
   categoria sem alertas não aparece; vazio "Nenhum alerta nesta categoria." quando aplicável.
6. Feed: sino no cabeçalho com ponto quando há não lidos; toque abre Alertas.
7. Excluir categoria sem notícias que tem alertas → permitido; alerta fica sem categoria (só em "Todos").
