# Quickstart: validar o app em /app

```bash
cd frontend
npx tsc                       # tipos
npm run test                  # testes do app (Vitest)
npm run build:app             # gera dist-app/ com manifest e sw.js
npm run preview:app           # serve em http://localhost:4173/app/
```

Roteiro (backend rodando e algumas notícias publicadas):

1. Abrir `/app/` → abertura → login com usuário real → boas-vindas → feed com notícias reais.
2. Filtrar por editoria; abrir matéria; tocar numa tag; buscar em Explorar.
3. Trocar PT/EN no perfil: todos os textos mudam; recarregar mantém o idioma.
4. DevTools › Application: manifest com escopo `/app/`, service worker ativo; "Instalar app".
5. DevTools offline → recarregar: app abre, feed e matérias já vistas aparecem com aviso offline.
6. Publicar novo build → aviso "Nova versão disponível".
7. Sair → volta ao login; conteúdo salvo apagado.
8. Lighthouse (PWA + Acessibilidade) sem erros críticos.
