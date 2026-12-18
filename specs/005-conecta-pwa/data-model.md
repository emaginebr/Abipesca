# Data Model: App ABIPESCA Conecta

Sem tabelas novas: o app só lê o módulo de notícias e usa as contas existentes.

Estado local no navegador (prefixo `conecta_`):

| Chave | Conteúdo | Limite |
|---|---|---|
| `abipesca_token` | token da sessão (compartilhado com o painel) | — |
| `conecta_lang` | `pt` ou `en` | — |
| `conecta_feed_{categoria\|all}` | 1ª página do feed + `savedAt` | 1 por editoria |
| `conecta_article_{slug}` | matéria aberta + `savedAt` | 20 mais recentes (LRU) |

Ao sair (logout) as chaves `conecta_feed_*` e `conecta_article_*` são apagadas (conteúdo pode ser
restrito por papel).
