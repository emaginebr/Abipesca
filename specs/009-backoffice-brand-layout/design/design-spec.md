# Design Spec — Backoffice ABIPESCA: "Maré Institucional"

**Feature**: `009-backoffice-brand-layout` · **Alvo**: `backoffice/` (React 19 + Vite 7 + Tailwind 3.4)
**Status**: Final (aprovação dispensada pelo usuário) · **Mockup**: [`mockup.html`](./mockup.html)

## 0. Direção visual

**Nome**: *Maré Institucional* — minimalismo editorial com acentos orgânicos.

- Base clara, neutra-esverdeada ("água parada"), superfícies brancas com borda fina; a cor aparece em
  **ações, estados e destaques**, nunca como fundo de leitura longa.
- **Azul-marinho** da palavra "ABIPESCA" = texto e estrutura (títulos, cabeçalhos de tabela, faixa da home).
- **Verde-água** da forma superior da logo = ação (botão primário, links, foco, item ativo).
- **Amarelo-ouro** da forma inferior = destaque pontual (indicador de item ativo na navbar, selo
  "Agendada", fio decorativo), sempre com texto marinho por cima — nunca texto amarelo sobre branco.
- As **duas formas orgânicas** da logo viram um motivo decorativo (SVG `aria-hidden`) usado apenas no
  login e no topo da home, em áreas sem texto.
- Tipografia harmonizada com o app Conecta: **Poppins** (títulos) + **Inter** (texto), self-hosted via
  `@fontsource`.
- Comportamento, rotas, permissões e textos traduzidos **não mudam** (FR-006). Só classes e tokens.

## 1. Paleta

### 1.1 Primitivos (extraídos da logomarca `backoffice/public/abipesca-logo.png`)

| Token primitivo | Hex | Origem / uso |
|---|---|---|
| `marinho-600` | `#1C3C65` | Exato da logo ("ABIPESCA"). Faixas, avatar, títulos grandes |
| `marinho-700` | `#16304F` | Texto principal (mais escuro p/ leitura) |
| `marinho-900` | `#0B1A2E` | Fundo do tema escuro |
| `marinho-800` | `#11243D` | Cards no tema escuro |
| `marinho-750` | `#173052` | Popover/hover no tema escuro |
| `ardosia-500` | `#4A5B70` | Texto secundário (muted) claro |
| `verde-agua-400` | `#00A996` | Exato da logo (forma superior). **Só decorativo/ícone grande** (2,95:1 em branco) |
| `verde-agua-600` | `#00796B` | Primário acessível (botões, links) |
| `verde-agua-700` | `#00665A` | Hover/pressed do primário |
| `verde-agua-300` | `#2EC4AE` | Primário no tema escuro |
| `verde-agua-50` | `#E0F5F1` | Fundo suave de ação (hover de item, badge publicado) |
| `ouro-400` | `#FFC20E` | Exato da logo (forma inferior). Indicador ativo, fios, selo |
| `ouro-50` | `#FFF4CC` | Fundo de badge "Em revisão" / avisos |
| `ouro-900` | `#7A5300` | Texto sobre `ouro-50` |
| `nevoa-50` | `#F6F8F7` | Fundo da página (claro) |
| `nevoa-100` | `#EEF2F1` | Muted / cabeçalho de tabela / zebra |
| `nevoa-200` | `#DCE3EA` | Bordas e divisórias |
| `nevoa-400` | `#8494A8` | Borda de campos (3,1:1) |
| `vermelho-700` | `#B42318` | Destrutivo (claro) |
| `vermelho-400` | `#FF8A8A` | Destrutivo (escuro) |

As cores antigas `brand-blue #0693e3` e `brand-orange #ff6900` **não pertencem à logo** e saem do uso
(ver §1.4 para a migração).

### 1.2 Semânticos — `backoffice/src/index.css` (HSL sem `hsl()`, formato atual)

```css
@layer base {
  :root {
    --background: 150 12% 97%;          /* #F6F8F7 */
    --foreground: 213 56% 20%;          /* #16304F */
    --card: 0 0% 100%;
    --card-foreground: 213 56% 20%;
    --popover: 0 0% 100%;
    --popover-foreground: 213 56% 20%;
    --primary: 173 100% 24%;            /* #00796B */
    --primary-hover: 173 100% 20%;      /* #00665A  (novo) */
    --primary-foreground: 0 0% 100%;
    --secondary: 214 57% 25%;           /* #1C3C65 marinho da logo */
    --secondary-foreground: 0 0% 100%;
    --muted: 165 13% 94%;               /* #EEF2F1 */
    --muted-foreground: 213 20% 36%;    /* #4A5B70 */
    --accent: 45 100% 53%;              /* #FFC20E ouro da logo */
    --accent-foreground: 213 56% 20%;   /* marinho sobre ouro */
    --accent-soft: 169 51% 92%;         /* #E0F5F1  (novo) hover/selecionado */
    --destructive: 4 76% 40%;           /* #B42318 */
    --destructive-foreground: 0 0% 100%;
    --border: 210 25% 89%;              /* #DCE3EA */
    --input: 213 17% 59%;               /* #8494A8 — borda de campo 3,1:1 */
    --ring: 173 100% 24%;               /* = primary */
    --radius: 0.75rem;                  /* 12px (era 8px) */
  }

  .dark {
    --background: 214 61% 11%;          /* #0B1A2E */
    --foreground: 212 43% 93%;          /* #E6EDF5 */
    --card: 214 56% 15%;                /* #11243D */
    --card-foreground: 212 43% 93%;
    --popover: 215 56% 21%;             /* #173052 */
    --popover-foreground: 212 43% 93%;
    --primary: 171 62% 47%;             /* #2EC4AE */
    --primary-hover: 169 64% 62%;       /* #5FDCC6 */
    --primary-foreground: 214 61% 11%;  /* texto escuro sobre verde claro */
    --secondary: 217 43% 25%;           /* #24395A */
    --secondary-foreground: 212 43% 93%;
    --muted: 215 56% 21%;               /* #173052 */
    --muted-foreground: 212 26% 70%;    /* #9DB0C6 */
    --accent: 45 100% 53%;              /* ouro mantém */
    --accent-foreground: 214 61% 11%;
    --accent-soft: 172 61% 13%;         /* #0D3530 */
    --destructive: 0 100% 77%;          /* #FF8A8A */
    --destructive-foreground: 214 61% 11%;
    --border: 217 43% 25%;              /* #24395A */
    --input: 215 23% 48%;               /* #5E7596 — 3,3:1 sobre card */
    --ring: 171 62% 47%;
  }
}
```

Adicionar também em `@layer base`:

```css
html { font-size: 100%; -webkit-text-size-adjust: 100%; }
body { @apply bg-background text-foreground font-sans text-base antialiased; }
h1, h2, h3, h4 { @apply font-display text-foreground; letter-spacing: -0.015em; }
:focus-visible { outline: 3px solid hsl(var(--ring)); outline-offset: 2px; border-radius: 4px; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
}
```

Remover o bloco atual `*:focus-visible { outline:none; ring:2px; ... }` (CSS inválido que hoje **some
com o foco**). Ajustar a scrollbar para `hsl(var(--muted-foreground) / .35)`.

### 1.3 Contraste (WCAG 2.1, calculado)

| Combinação | Claro | Escuro | Uso |
|---|---|---|---|
| foreground / background | `#16304F`/`#F6F8F7` **12,5:1** | `#E6EDF5`/`#0B1A2E` **14,8:1** | corpo |
| foreground / card | `#16304F`/`#FFF` **13,4:1** | `#E6EDF5`/`#11243D` **13,3:1** | cards, tabelas |
| muted-fg / card | `#4A5B70`/`#FFF` **6,9:1** | `#9DB0C6`/`#11243D` **7,0:1** | descrições, legendas |
| muted-fg / muted | `#4A5B70`/`#EEF2F1` **6,2:1** | `#9DB0C6`/`#173052` **6,0:1** | cabeçalho de tabela |
| primary-fg / primary | `#FFF`/`#00796B` **5,3:1** | `#0B1A2E`/`#2EC4AE` **8,0:1** | botão primário |
| primary-fg / primary-hover | `#FFF`/`#00665A` **6,9:1** | `#0B1A2E`/`#5FDCC6` **9,3:1** | hover |
| primary (link) / card | `#00796B`/`#FFF` **5,3:1** | `#2EC4AE`/`#11243D` **7,2:1** | links |
| primary / accent-soft | `#00665A`/`#E0F5F1` **6,1:1** | `#5FDCC6`/`#0D3530` **8,0:1** | item ativo/hover |
| accent-fg / accent | `#16304F`/`#FFC20E` **≈10:1** | `#0B1A2E`/`#FFC20E` **10,8:1** | selo ouro |
| branco / marinho-600 | `#FFF`/`#1C3C65` **11,2:1** | — | faixa da home, avatar |
| ouro / marinho-600 | `#FFC20E`/`#1C3C65` **6,9:1** | — | destaque na faixa |
| destructive-fg / destructive | `#FFF`/`#B42318` **6,6:1** | `#0B1A2E`/`#FF8A8A` **7,7:1** | botão perigo |
| texto de erro / card | `#B42318`/`#FFF` **6,6:1** | `#FF8A8A`/`#11243D` **6,9:1** | mensagens |

Regras: `#00A996` (verde exato da logo) **nunca** em texto < 24px ou em fundo de botão com texto branco
(2,95:1). Amarelo `#FFC20E` **nunca** como cor de texto sobre fundo claro. Borda `#DCE3EA` é
decorativa; campos de formulário reforçam com borda 1,5px `#8494A8` no estado normal (3,1:1 com o
branco, atende 1.4.11 para componentes) via token `--input`.

> Decisão: `--input: 213 17% 59%` (`#8494A8`, 3,1:1 em branco) no claro e `215 23% 48%` (`#5E7596`, 3,3:1 em `#11243D`) no escuro, para
> que a borda dos campos tenha ≥3:1. `--border` permanece mais sutil para divisórias.

### 1.4 `tailwind.config.js` — `theme.extend`

```js
// fontes
fontFamily: {
  sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
  display: ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
},
// escala tipográfica (substitui a padrão; ver §2)
fontSize: {
  xs:   ['0.875rem', { lineHeight: '1.25rem' }],   // 14px  (era 12) — mínimo absoluto
  sm:   ['0.9375rem', { lineHeight: '1.375rem' }], // 15px  (era 14)
  base: ['1rem', { lineHeight: '1.625rem' }],      // 16px / 26
  lg:   ['1.125rem', { lineHeight: '1.75rem' }],   // 18px
  xl:   ['1.25rem', { lineHeight: '1.875rem' }],   // 20px
  '2xl':['1.5rem', { lineHeight: '2rem' }],        // 24px
  '3xl':['1.875rem', { lineHeight: '2.375rem' }],  // 30px
  '4xl':['2.25rem', { lineHeight: '2.75rem' }],    // 36px
  '5xl':['2.75rem', { lineHeight: '3.25rem' }],    // 44px
},
colors: {
  brand: {
    navy:   '#1C3C65',   // ajustado ao hex real da logo (era #203e64)
    ink:    '#16304F',
    teal:   { DEFAULT: '#00796B', logo: '#00A996', dark: '#00665A', light: '#2EC4AE', soft: '#E0F5F1' },
    gold:   { DEFAULT: '#FFC20E', soft: '#FFF4CC', ink: '#7A5300' },
    mist:   '#F6F8F7',
    slate:  '#4A5B70',
    // LEGADO — manter só até a migração terminar, depois remover:
    blue:   '#00796B',   // alias: todo `brand-blue` passa a ser o verde-água acessível
    orange: '#FFC20E',   // alias: `brand-orange` vira ouro
    gray:   '#4A5B70',
  },
  primary: {
    DEFAULT: 'hsl(var(--primary))',
    hover: 'hsl(var(--primary-hover))',
    foreground: 'hsl(var(--primary-foreground))',
  },
  accent: {
    DEFAULT: 'hsl(var(--accent))',
    soft: 'hsl(var(--accent-soft))',
    foreground: 'hsl(var(--accent-foreground))',
  },
  // demais (border, input, ring, background, card, muted, destructive, popover, secondary) sem mudança
},
borderRadius: {
  xl: 'calc(var(--radius) + 4px)',   // 16px — cards
  lg: 'var(--radius)',               // 12px
  md: 'calc(var(--radius) - 4px)',   // 8px — botões, inputs
  sm: 'calc(var(--radius) - 6px)',   // 6px
},
boxShadow: {
  'brand-1': '0 1px 2px rgba(22,48,79,.05), 0 1px 3px rgba(22,48,79,.07)',
  'brand-2': '0 4px 12px rgba(22,48,79,.07), 0 2px 4px rgba(22,48,79,.04)',
  'brand-3': '0 16px 36px rgba(22,48,79,.14), 0 4px 10px rgba(22,48,79,.06)',
},
```

E no `theme.container`: `padding: { DEFAULT: '1rem', sm: '1.5rem', lg: '2rem' }`, `screens: { '2xl': '1280px' }`.

**Estratégia de migração**: o alias `brand-blue → #00796B` faz as 74 ocorrências de `brand-blue`
mudarem de uma vez com contraste AA. Mesmo assim, o implementador deve, ao passar em cada arquivo,
trocar por tokens semânticos (`bg-primary`, `text-primary`, `ring-ring`) e substituir `hover:bg-blue-600`
por `hover:bg-primary-hover`, `bg-white` por `bg-card`, `bg-gray-50` por `bg-background`,
`border-gray-200` por `border-border`, `text-gray-500/600` por `text-muted-foreground`,
`text-brand-navy` por `text-foreground`. Assim o tema escuro passa a funcionar sem `dark:` manuais.

### 1.5 Fontes — instalação

```bash
npm i @fontsource/inter @fontsource/poppins
```

Em `backoffice/src/main.tsx` (antes de `index.css`):
`@fontsource/inter/400.css`, `500.css`, `600.css`, `700.css`; `@fontsource/poppins/600.css`, `700.css`.
Apenas subset latin é carregado automaticamente pelo `unicode-range`; `font-display: swap` já vem no
pacote. Nada de Google Fonts CDN.

## 2. Tipografia

| Papel | Classe Tailwind | px / line-height | Peso | Família |
|---|---|---|---|---|
| Display (home hero) | `text-4xl md:text-5xl font-bold font-display` | 36→44 / 44→52 | 700 | Poppins |
| Título de página (H1) | `text-2xl md:text-3xl font-semibold font-display` | 24→30 / 32→38 | 600 | Poppins |
| Título de seção/card (H2) | `text-xl font-semibold font-display` | 20 / 30 | 600 | Poppins |
| Subtítulo (H3) | `text-lg font-semibold` | 18 / 28 | 600 | Inter |
| Corpo | `text-base` | **16 / 26** | 400 | Inter |
| Descrição de página | `text-base md:text-lg text-muted-foreground` | 16→18 | 400 | Inter |
| Navegação, botões, labels | `text-base font-medium` (botões `font-semibold`) | 16 / 26 | 500–600 | Inter |
| Células de tabela | `text-[15px]` = `text-sm` | 15 / 22 | 400 | Inter |
| Cabeçalho de tabela | `text-sm font-semibold` (sem uppercase) | 15 / 22 | 600 | Inter |
| Hint, erro, metadado, badge | `text-xs` | **14 / 20** (mínimo) | 500 | Inter |

- Nenhum texto informativo abaixo de 14px. Proibido `text-[11px]`, `text-[12px]`, `text-[13px]`.
- Abandonar `uppercase tracking-wider` em cabeçalhos de tabela (dificulta leitura com fonte maior).
- Textos longos (título de notícia, e-mail): `break-words` em células; `truncate` + `title` apenas em
  menus (e-mail no UserMenu). Larguras de colunas: título `min-w-[16rem]`.
- Editor Quill: `.ql-editor { font-size: 1rem; line-height: 1.7; font-family: Inter; min-height: 18rem }`,
  `.ql-toolbar` e `.ql-container` com `border-color: hsl(var(--input))`, raio 8px; dark: fundo
  `hsl(var(--card))`, ícones `stroke: hsl(var(--foreground))`.

## 3. Espaçamento, raio, sombra, ícones

- Grade de 4px. Ritmo vertical de página: `space-y-6` (24px) entre blocos; seções `py-8 md:py-10`.
- Padding de card: `p-5 md:p-6`; padding de cabeçalho de tabela/linha: `px-4 py-3.5`.
- Raio: cards e modais `rounded-xl` (16px); dropdowns e blocos de ícone `rounded-lg` (12px);
  botões e inputs `rounded-md` (8px); badges e avatar `rounded-full`.
- Sombras: cards `shadow-brand-1`, dropdown `shadow-brand-2`, modal `shadow-brand-3`. Nada de `shadow-lg`
  genérico em cards (o atual `Card` usa `shadow-lg`: trocar).
- Ícones lucide: `h-5 w-5` em navegação e botões (era 4), `h-4 w-4` só em chevrons e badges.
- Alvos de toque: mínimo **44×44px** (`min-h-11`), inclusive botões-ícone das linhas da tabela.

## 4. Componentes

### 4.1 Layout (`components/Layout.tsx`)
- Wrapper: `min-h-screen bg-background text-foreground` (remover `bg-gray-50`).
- `<main className="container py-6 md:py-10">` + adicionar `id="conteudo"` e um *skip link*
  `"Pular para o conteúdo"` (`sr-only focus:not-sr-only ...`) — só visual/acessibilidade, sem rota nova
  (usar chave i18n existente ou nova `layout.skipToContent`).
- Largura útil: container 1280px; páginas de lista `max-w-6xl`, formulários `max-w-3xl`.
- Sem rolagem horizontal ≥360px: tabelas ficam em `overflow-x-auto` **dentro** do card; `min-w-0` em
  filhos de flex.

### 4.2 Navbar (`components/Navbar.tsx`)
- Barra: `sticky top-0 z-40 bg-card/95 backdrop-blur border-b border-border` + fio de marca no topo:
  `before:` ou `<div className="h-1 bg-gradient-to-r from-brand-teal-logo via-brand-teal-logo to-brand-gold" />`
  (decorativo, 4px).
- Altura `h-[72px]`. Logo `h-11 w-auto` (era h-9) com `pr-6 mr-2 border-r border-border` separando dos links.
- Link: `relative inline-flex items-center gap-2 min-h-11 px-3 lg:px-4 rounded-md text-base font-medium
  text-foreground/80 hover:text-primary hover:bg-accent-soft transition-colors`.
- **Item ativo** (usar `NavLink`/`useLocation` só para classe, sem mudar rotas): `text-primary` + barra
  inferior ouro `after:absolute after:inset-x-3 after:-bottom-[15px] after:h-[3px] after:rounded-full after:bg-accent`
  e `aria-current="page"`.
- Dropdown: `absolute left-0 mt-2 w-60 rounded-lg border border-border bg-popover shadow-brand-2 p-1.5`;
  item `flex items-center gap-3 min-h-11 px-3 rounded-md text-base text-popover-foreground
  hover:bg-accent-soft hover:text-primary`. Botão do dropdown com `aria-expanded` e `aria-haspopup="menu"`.
  Fechar com `Esc` (comportamento só de acessibilidade).
- **Mobile (<1024px)**: hoje os links somem/quebram. Adicionar botão hambúrguer (`lg:hidden`, 44×44)
  que abre painel abaixo da barra com os mesmos links em lista vertical (`text-lg`, `min-h-12`). Os
  links desktop ficam `hidden lg:flex`. Mesmas rotas e permissões.
- Botão "Cadastrar" (deslogado): variante primária; "Entrar": variante ghost.

### 4.3 UserMenu e LanguageSelector
- Avatar: `h-10 w-10 rounded-full bg-brand-navy text-white font-semibold text-base ring-2 ring-accent ring-offset-2 ring-offset-card`.
- Nome: `text-base font-medium` (`hidden md:block`). Menu: mesmo padrão do dropdown (§4.2), cabeçalho
  com nome `text-base font-semibold` e e-mail `text-sm text-muted-foreground truncate`.
- **Abrir por clique e por foco** (`group-focus-within:` além de `group-hover:`) — hoje só hover, o que
  bloqueia teclado/touch.
- LanguageSelector: botão ghost `min-h-11 px-3 text-base`; item ativo `bg-accent-soft text-primary` + ícone Check.

### 4.4 Cabeçalho de página padrão (novo componente `PageHeader`)
Props: `title: string`, `description?: string`, `icon?: ReactNode`, `actions?: ReactNode`,
`breadcrumb?: ReactNode`.

```
<header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between pb-6 mb-6 border-b border-border">
  <div class="flex items-start gap-4 min-w-0">
    <span class="hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-primary">[icon h-6 w-6]</span>
    <div class="min-w-0">
      <h1 class="font-display text-2xl md:text-3xl font-semibold text-foreground">Título</h1>
      <p class="mt-1 text-base md:text-lg text-muted-foreground max-w-2xl">Descrição curta</p>
    </div>
  </div>
  <div class="flex flex-wrap gap-3 sm:shrink-0">[ação principal = Button primary]</div>
</header>
```
Aplicar em: ArticleListPage, ArticleEditPage, CategoryPage, TagsPage, SearchUsersPage, RolesPage,
UserEditPage, DashboardPage, ProfilePage, ChangePasswordPage. O título sai de dentro do `CardHeader`
e passa a ficar **fora** do card (o card contém filtros + tabela). Textos: reutilizar as chaves i18n
existentes; descrição pode usar chave nova (ex.: `articles.pageDescription`) com texto pt/en/es.

### 4.5 Card (`components/ui/Card.tsx`)
- `Card`: `rounded-xl border border-border bg-card text-card-foreground shadow-brand-1`.
- `CardHeader`: `p-5 md:p-6 pb-0 flex flex-col gap-1.5`. `CardTitle`: `font-display text-xl font-semibold`.
- `CardDescription`: `text-base text-muted-foreground`. `CardContent`: `p-5 md:p-6`.
- `CardFooter`: `p-5 md:p-6 pt-0 flex items-center gap-3`.
- Variante opcional `interactive` (home): `hover:shadow-brand-2 hover:-translate-y-0.5 transition`
  (desligado por `motion-reduce:transform-none`).

### 4.6 Botões (`ActionButton` em `auth/FormControls.tsx` → extrair `buttonVariants` para `ui/Button` reutilizável)
Base: `inline-flex items-center justify-center gap-2 min-h-11 rounded-md px-5 py-2.5 text-base
font-semibold transition-colors focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2
focus-visible:outline-ring disabled:opacity-60 disabled:cursor-not-allowed`.

| Variante | Classes |
|---|---|
| `primary` | `bg-primary text-primary-foreground hover:bg-primary-hover shadow-brand-1` |
| `secondary` | `bg-card text-foreground border border-input hover:bg-muted` |
| `danger` | `bg-destructive text-destructive-foreground hover:bg-destructive/90` |
| `ghost` (novo) | `bg-transparent text-foreground/80 hover:bg-accent-soft hover:text-primary` |
| `icon` (tamanho) | `h-11 w-11 p-0` (ações de linha da tabela, com `aria-label`) |
| `sm` (tamanho) | `min-h-10 px-4 text-sm` — só dentro de tabelas densas; nunca < 40px |

Ícones `h-5 w-5`; spinner `h-5 w-5 animate-spin`. Botão primário único por tela (no PageHeader).

### 4.7 Inputs e labels (`auth/FormControls.tsx`)
- `inputClass`: `w-full min-h-12 rounded-md border-[1.5px] border-input bg-card px-4 py-3 text-base
  text-foreground placeholder:text-muted-foreground/80 focus:outline-none focus:border-primary
  focus:ring-4 focus:ring-primary/15 disabled:bg-muted disabled:text-muted-foreground transition-colors`.
  Remover os `dark:slate-*` (os tokens cuidam do tema).
- Com ícone: `pl-11`, ícone `left-4 h-5 w-5 text-muted-foreground`. Botão olho: `w-11` área, `tabIndex`
  pode passar a 0 (acessibilidade) — opcional.
- Label: `block text-base font-medium text-foreground mb-2` (wrapper `space-y-2`).
- Hint: `text-xs text-muted-foreground` (14px). Erro: `text-xs font-medium text-destructive` com ícone
  `AlertCircle h-4 w-4` à esquerda (não depender só da cor); campo com `border-destructive focus:ring-destructive/15`.
- `select` e `textarea` das páginas de notícias/usuários usam o mesmo `inputClass` (`selectClass` da
  ArticleListPage passa a derivar dele, com `appearance-none pr-10` + chevron).
- Checkbox/switch: `h-5 w-5 rounded border-input text-primary focus:ring-primary/30` (accent-color: primary).

### 4.8 Tabelas (ArticleList, SearchUsers, Roles, Categories, Tags)
- Container: dentro do `CardContent` sem padding lateral (`p-0`), `overflow-x-auto`.
- `table`: `w-full text-sm` (15px). `thead`: `bg-muted`; `th`: `px-4 py-3 text-left text-sm font-semibold
  text-muted-foreground whitespace-nowrap` (sem uppercase). Primeira/última coluna `pl-5`/`pr-5`.
- `tbody tr`: `border-t border-border hover:bg-accent-soft/60 transition-colors`. `td`: `px-4 py-3.5 align-middle`.
- Coluna principal (título da notícia): `font-medium text-foreground text-base break-words min-w-[16rem]`,
  linha secundária (slug/categoria) `text-xs text-muted-foreground`.
- Ações da linha: grupo de botões `icon` ghost (44px) com `aria-label` + tooltip `title`; ação
  destrutiva em `text-destructive hover:bg-destructive/10`.
- **< 640px**: manter a tabela com rolagem horizontal *dentro* do card (página não rola), e esconder
  colunas secundárias (`hidden md:table-cell` para data/categoria/autor). Título + status + ações
  sempre visíveis.
- Paginação: botões `secondary` 44px, página atual `bg-primary text-primary-foreground`, texto
  "Página X de Y" `text-sm text-muted-foreground`.
- Estados vazio/erro/carregando: ícone `h-12 w-12` em círculo `bg-accent-soft text-primary`
  (erro: `bg-destructive/10 text-destructive`), título `text-lg font-semibold`, texto `text-base text-muted-foreground`.

### 4.9 Badges de status de notícia (`statusColors` em ArticleListPage)
Base: `inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap`
+ **ponto** `h-2 w-2 rounded-full` com a cor sólida (informação não depende só de cor: o texto do
status sempre aparece).

| Status | Claro (texto / fundo, contraste) | Escuro (texto / fundo) | Ponto |
|---|---|---|---|
| Draft (Rascunho) | `#3D4A5C` / `#EEF1F4` — 7,9:1 | `#C9D3DE` / `#1E2E44` — 9,1:1 | `#7C8CA1` |
| Review (Em revisão) | `#7A5300` / `#FFF4CC` — 6,2:1 | `#FFD866` / `#3A2F0A` — 9,6:1 | `#FFC20E` |
| Scheduled (Agendada) | `#1D4F91` / `#E3EEFB` — 6,9:1 | `#9CC3F5` / `#14304F` — 7,4:1 | `#1C3C65`/`#9CC3F5` |
| Published (Publicada) | `#00695C` / `#E0F5F1` — 5,8:1 | `#5FDCC6` / `#0D3530` — 8,0:1 | `#00A996` |
| Archived (Arquivada) | `#5B4B8A` / `#EFEBF8` — 6,4:1 | `#C7B8F0` / `#2A2248` — 8,1:1 | `#8B7BC0` |

Sugestão: registrar como classes em `index.css` (`@layer components { .badge-draft {...} }`) ou em
`theme.extend.colors.status.*` para evitar repetir hex no TSX.

### 4.10 Modais (`ui/Modal.tsx`, `ui/ConfirmModal.tsx`)
- Overlay: `bg-brand-ink/55 backdrop-blur-[2px]`.
- Content: `w-[calc(100%-2rem)] max-w-lg rounded-xl border border-border bg-popover text-popover-foreground
  shadow-brand-3 p-6 md:p-7`, `max-h-[calc(100dvh-2rem)] overflow-y-auto`.
- Título `font-display text-xl font-semibold`; descrição `text-base text-muted-foreground`.
- Footer: `flex flex-col-reverse gap-3 sm:flex-row sm:justify-end` (botões ocupam a largura em mobile).
- ConfirmModal destrutivo: ícone `AlertTriangle h-6 w-6` em círculo `h-12 w-12 bg-destructive/10
  text-destructive` à esquerda do título; botão confirmar `danger`, cancelar `secondary`.
- Botão fechar (X): 44×44, `aria-label`, canto superior direito.

### 4.11 AuthCard / LoginPage (e Register/Forgot/Reset)
- Página: layout **split** em `lg` — coluna esquerda (marca) + coluna direita (card).
  - Esquerda `hidden lg:flex` 45%: fundo `bg-brand-navy` com o **motivo orgânico** (§5) grande no canto
    inferior, título `font-display text-4xl text-white` ("Painel ABIPESCA" — chave i18n nova
    `auth.brandTitle`), texto `text-lg text-white/85` (contraste ≥ 9:1), fio ouro `h-1 w-16 bg-accent`.
  - Direita: `bg-background`, card centralizado `max-w-md w-full`.
  - < lg: só o card, com o motivo orgânico pequeno (opacidade 100%, 120px) atrás do topo do card,
    fora da área de texto.
- Card: `rounded-xl bg-card border border-border shadow-brand-2 p-6 sm:p-8`.
- Logo `h-16 sm:h-20 w-auto mx-auto mb-6` (no fundo branco do card — a logo tem texto marinho, por isso
  **nunca** sobre o painel marinho; no painel marinho usar só as formas orgânicas).
- Título `font-display text-2xl font-semibold text-center`; descrição `text-base text-muted-foreground text-center`.
- Campos com `space-y-5`; botão primário `w-full min-h-12 text-base`.
- Links ("Esqueci a senha", "Criar conta"): `text-base font-medium text-primary underline-offset-4 hover:underline`.
- Ícone opcional (páginas sem logo): círculo `h-14 w-14 bg-accent-soft text-primary`.
- Remover todos os `dark:bg-slate-*`/`dark:text-slate-*` do AuthCard; tokens resolvem.

### 4.12 HomePage
- Hero em card largo `relative overflow-hidden rounded-xl bg-card border border-border shadow-brand-1
  px-6 py-12 md:px-12 md:py-16`, alinhado à esquerda em `md+` (centro em mobile), com o **motivo
  orgânico** posicionado `absolute -right-10 -top-6 w-72 md:w-96` (`aria-hidden`, `pointer-events-none`,
  escondido abaixo de 480px ou reduzido a 160px, sempre fora da coluna de texto `max-w-xl`).
- Logo `h-20 md:h-24`; H1 `text-4xl md:text-5xl font-display font-bold text-foreground`; subtítulo
  `text-lg md:text-xl text-muted-foreground max-w-xl`; ações: primário + secundário, `min-h-12 px-6`.
- Grade de recursos: `grid gap-5 sm:grid-cols-2 lg:grid-cols-3`; cada card `interactive`, ícone em
  `h-12 w-12 rounded-lg` alternando `bg-accent-soft text-primary` e `bg-brand-gold-soft text-brand-gold-ink`
  (substitui as cores arbitrárias `feature.color`), título `text-lg font-semibold`, texto `text-base text-muted-foreground`.
- Faixa final: `bg-brand-navy text-white rounded-xl p-8 md:p-12`, ícones de check em `text-accent`
  (ouro sobre marinho 6,9:1), título `font-display text-3xl`, fio ouro decorativo.

### 4.13 Formulários de edição (ArticleEdit, UserEdit, Profile, ChangePassword, Category/Tags)
- `max-w-3xl` (ArticleEdit pode usar `max-w-5xl` com coluna lateral `lg:grid-cols-[1fr_20rem]` para
  status/categoria/tags/imagem). Seções em cards com `CardTitle` + `space-y-5`.
- Barra de ações no fim: `sticky bottom-0 bg-card/95 backdrop-blur border-t border-border py-4 flex
  justify-end gap-3` em telas longas (ArticleEdit). Ordem: secundário (Cancelar) → primário (Salvar).

## 5. Motivo orgânico (formas da logo)

SVG próprio `src/components/BrandShapes.tsx` (ou `public/brand-shapes.svg`), recriando as duas folhas:

```html
<svg viewBox="0 0 240 160" aria-hidden="true" focusable="false">
  <path d="M8 70 C 40 18, 150 4, 232 22 C 200 60, 120 82, 8 70 Z" fill="#00A996"/>
  <path d="M40 104 C 110 80, 190 76, 232 64 C 214 120, 130 150, 40 104 Z" fill="#FFC20E"/>
</svg>
```

Regras: sempre `aria-hidden`, `pointer-events-none`, posicionado em canto/margem **sem sobrepor texto**;
nunca como fundo de bloco de leitura; variantes permitidas: cores cheias (login/hero), ou
`opacity-[.12]` como marca d'água em estado vazio. No tema escuro as cores ficam iguais (contraste de
formas decorativas não é exigido). Sem animação contínua; no máximo `fade-in` respeitando
`motion-reduce`.

## 6. Arquivos afetados (para o `react-developer`)

| Arquivo | Mudança |
|---|---|
| `backoffice/package.json` | + `@fontsource/inter`, `@fontsource/poppins` |
| `backoffice/src/main.tsx` | imports das fontes |
| `backoffice/tailwind.config.js` | §1.4 (fontFamily, fontSize, colors brand/primary/accent, radius, shadow, container) |
| `backoffice/src/index.css` | §1.2 (`:root`, `.dark`, base, foco, reduced-motion, Quill) |
| `components/Layout.tsx` | §4.1 |
| `components/Navbar.tsx` | §4.2 (ativo, dropdown, menu mobile) |
| `components/UserMenu.tsx`, `LanguageSelector.tsx` | §4.3 |
| `components/PageHeader.tsx` (novo) | §4.4 |
| `components/BrandShapes.tsx` (novo) | §5 |
| `components/ui/Card.tsx` | §4.5 |
| `components/ui/Button.tsx` (novo, extraído) + `auth/FormControls.tsx` | §4.6, §4.7 |
| `components/ui/Modal.tsx`, `ConfirmModal.tsx` | §4.10 |
| `components/auth/AuthCard.tsx` + `pages/LoginPage.tsx` e `pages/auth/{Register,ForgotPassword,ResetPassword}Page.tsx` | §4.11 |
| `pages/HomePage.tsx` | §4.12 |
| `pages/news/*`, `pages/auth/{SearchUsers,Roles,UserEdit,Dashboard,Profile,ChangePassword}Page.tsx` | §4.4, §4.8, §4.9, §4.13 |
| `src/i18n` (pt/en/es) | só chaves **novas** (descrições de página, `auth.brandTitle`, `layout.skipToContent`, `navbar.openMenu`); nenhuma chave existente alterada |

## 7. Checklist de aceitação visual

- [ ] Corpo 16px; nada informativo < 14px (buscar `text-[1[0-3]px]` → zero ocorrências).
- [ ] Nenhum `brand-blue`/`brand-orange`/`blue-600`/`gray-*` hardcoded restante nas telas do escopo (ideal); aliases garantem AA no interino.
- [ ] Foco visível (outline 3px verde-água) em todos os interativos; menus abrem por teclado.
- [ ] Alvos ≥ 44px; 360px sem rolagem horizontal da página.
- [ ] `.dark` aplicado no `<html>` mantém todas as combinações da §1.3.
- [ ] Editor Quill legível (16px) em claro/escuro.
- [ ] Rotas, permissões e textos existentes inalterados.
