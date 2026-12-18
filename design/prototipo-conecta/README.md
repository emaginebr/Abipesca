# ABIPESCA Conecta — protótipo navegável (handoff de design)

Protótipo de front-end do app **ABIPESCA Conecta**, com 14 telas em PT e EN. Ele é a **referência visual e de navegação** para o app mobile deste repositório (`mobile/`, .NET MAUI).

- **Ao vivo:** https://abipesca.com.br/aplicativo/
- **O que é:** um protótipo em React que roda no navegador, montado para apresentação ao cliente.
- **O que não é:** não é código para reaproveitar no MAUI. As telas devem ser refeitas em XAML/C#, seguindo este material.

> **Dados fictícios.** O usuário "Jairo", as manchetes, os autores, os números de mercado, os alertas e as cotações foram inventados para a apresentação. Nada disso é regra de negócio nem vem de API.

---

## Como abrir

O protótipo precisa ser servido por HTTP, porque o navegador não carrega os arquivos `.jsx` por `file://`. Dentro desta pasta:

```powershell
npx serve .
# ou
python -m http.server 8080
```

- `index.html`: a apresentação (celular no centro, navegação no clique, botão "Reiniciar").
- `tela.html?tela=<id>&lang=<pt|en>`: abre uma tela direto, por exemplo `tela.html?tela=bi&lang=en`. Os `id` estão na tabela abaixo.

Precisa de internet: React 18.3.1, ReactDOM 18.3.1 e Babel standalone 7.29.0 vêm do unpkg, com versão fixa e hash de integridade (SRI). São as mesmas versões do protótipo original.

---

## Estrutura

```
prototipo-conecta/
├── README.md               ← este arquivo
├── index.html              ← apresentação (celular no centro)
├── tela.html               ← uma tela por endereço (?tela=&lang=)
├── src/
│   ├── data.jsx            ← textos PT/EN (I18N, t()) e dados fictícios (SPECIES, NEWS, ALERTS)
│   ├── primitives.jsx      ← componentes compartilhados (botões, chips, cabeçalhos, barra inferior, gráficos, ícones)
│   ├── screens-onboarding.jsx  ← Splash, Login, Boas-vindas
│   ├── screens-noticias.jsx    ← Feed, Notícia, Explorar
│   ├── screens-bi.jsx          ← BI, Espécies, Tilápia, Atum, Comparar, Mapa
│   ├── screens-conta.jsx       ← Alertas, Perfil
│   └── app-apresentacao.jsx    ← moldura da apresentação (NÃO faz parte do app)
├── styles/
│   └── colors_and_type.css ← variáveis --abi-* (cores, tipografia, espaçamento, cantos, sombras, movimento) e @font-face
├── tokens/
│   ├── tokens.json         ← os mesmos tokens em JSON (gerado do CSS)
│   └── Colors.xaml         ← as cores como ResourceDictionary do MAUI (referência)
├── fonts/
│   ├── poppins/            ← Poppins estática, 9 pesos + itálicos, e OFL.txt
│   └── inter/
│       ├── variable/       ← Inter variável (a que o protótipo usa)
│       ├── static/         ← Inter estática: Regular, Medium, SemiBold, Bold, Italic (para o MAUI)
│       └── OFL.txt
├── assets/                 ← logos (PNG) e 13 ilustrações (WebP)
└── capturas/
    ├── pt/                 ← 14 telas em português, 360 × 760 pt (PNG em 2x: 720 × 1520)
    └── en/                 ← as mesmas em inglês
```

---

## Telas e navegação

Tamanho de referência da tela: **360 × 760 pt**.

| # | id | Tela | Arquivo | Vai para |
|---|----|------|---------|----------|
| 01 | `splash` | Abertura ("Toque para continuar") | `screens-onboarding.jsx` | login |
| 02 | `login` | Login do Portal do Associado (e-mail, senha, SSO) | `screens-onboarding.jsx` | welcome |
| 03 | `welcome` | Boas-vindas com resumo da semana | `screens-onboarding.jsx` | feed |
| 04 | `feed` | Notícias (filtros por editoria) | `screens-noticias.jsx` | news |
| 05 | `news` | Matéria aberta (citação, tags, "Dados no BI") | `screens-noticias.jsx` | voltar, feed, bi |
| 06 | `search` | Explorar / busca | `screens-noticias.jsx` | feed |
| 07 | `bi` | BI: visão geral do mercado | `screens-bi.jsx` | species-list, map, compare |
| 08 | `species-list` | Lista de espécies | `screens-bi.jsx` | tilapia, tuna, compare |
| 09 | `tilapia` | Detalhe da espécie: Tilápia | `screens-bi.jsx` | compare, map |
| 10 | `tuna` | Detalhe da espécie: Atum | `screens-bi.jsx` | compare, map |
| 11 | `compare` | Comparar espécies | `screens-bi.jsx` | species-list |
| 12 | `map` | Mapa mundial das exportações | `screens-bi.jsx` | bi |
| 13 | `alerts` | Alertas (mercado → bi, outros → news) | `screens-conta.jsx` | bi, news |
| 14 | `profile` | Perfil | `screens-conta.jsx` | login (sair) |

- **Barra inferior** (todas as telas a partir do Feed, menos a Matéria): Notícias `feed` · Explorar `search` · BI `bi` · Alertas `alerts` · Perfil `profile`.
- **Cabeçalho do Feed/BI:** o sino vai para `alerts` e o avatar para `profile`. O seletor PT/EN troca o idioma de todo o app.
- **Voltar:** volta para a tela anterior. Sem histórico, cai no "pai" definido em `BACK_TO` (`app-apresentacao.jsx`).

---

## Identidade visual

Tudo vem de `styles/colors_and_type.css`. A tabela resume o principal.

| Token | Hex | Uso |
|-------|-----|-----|
| `--abi-verde` | `#009E7F` | cor principal, botões, destaques |
| `--abi-verde-claro` | `#66CDAA` | acento em fundo escuro |
| `--abi-amarelo` | `#FFC72C` | destaques, traço sob títulos, CTA amarelo |
| `--abi-azul-marinho` | `#001D35` | texto principal, cartões escuros |
| `--abi-azul` | `#004E7C` | informação, gráficos |
| `--abi-bege-claro` | `#F3F1E6` | fundo das telas |
| `--abi-cinza-escuro` | `#6B7280` | texto secundário |
| `--abi-danger` | `#D7263D` | erro / queda |

**Tipografia:** **Poppins** nos títulos, botões e rótulos (pesos 600 e 700, com tracking negativo de cerca de −0,03em) e **Inter** no texto (400 na maior parte, 500 e 600, e 700 em poucos números de destaque). Hierarquia do manual da marca: título Poppins Bold 48/56, subtítulo Poppins SemiBold 20/28, texto Inter Regular 16/24.

**Espaçamento:** base de 4 px (`--abi-space-1` a `--abi-space-20`). **Cantos:** 6, 10, 14, 20, 28 e pílula (999). **Sombras:** 3 níveis + foco. Os valores exatos estão em `tokens/tokens.json`.

Cores usadas direto no código e fora da paleta:
- `#FF7A1A`: laranja de uma série nos gráficos e no mapa (Japão, Emirados) e da editoria Inovação.
- `#003A5C`: final do degradê dos cartões escuros (BI e Perfil), a partir de `#001D35`.
- `#007A63` → `#009E7F` → `#00B790`: degradê verde da abertura. `#00B790` também aparece no cartão da espécie.
- `#0B1B2A`: texto da barra de status.
- Só da moldura de apresentação, não usar no app: `#00634F` (fundo) e `#0C0C0E` (borda do celular).

---

## Levando para o .NET MAUI

1. **Fontes:** copie para `mobile/Abipesca.Main/Resources/Fonts/` os pesos usados: `fonts/poppins/Poppins-SemiBold.ttf` e `Poppins-Bold.ttf` (mais `Poppins-Medium.ttf`, se quiser), e `fonts/inter/static/Inter-*.ttf`. Use a Inter da pasta **`static/`**, porque o MAUI não trabalha bem com fonte variável. Registre cada arquivo em `MauiProgram.cs`, por exemplo:
   ```csharp
   fonts.AddFont("Poppins-Bold.ttf", "PoppinsBold");
   fonts.AddFont("Inter-Regular.ttf", "InterRegular");
   ```
   A Inter estática foi gerada da Inter variável do protótipo (eixo `opsz` = 14, o tamanho de texto). As duas fontes são livres (SIL Open Font License 1.1). Mantenha os `OFL.txt` junto.
2. **Cores:** `tokens/Colors.xaml` já está no formato `ResourceDictionary`. Copie para `Resources/Styles/` e inclua em `App.xaml`.
3. **Imagens:** as logos e ilustrações estão em `assets/`. As ilustrações são WebP. Se preferir PNG no MAUI, converta mantendo o nome.
4. **Medidas:** os números do código (`fontSize`, `padding`, `borderRadius`) estão em px CSS sobre uma tela de 360 pt de largura. Use o mesmo valor em unidades do MAUI.

---

## Pontos de atenção (o protótipo como está hoje)

- **Só duas espécies têm tela de detalhe:** Tilápia e Atum. Lagosta, Pargo, Sardinha e Camarão abrem a tela da Tilápia.
- **Toda notícia abre a mesma matéria** (`news`).
- **Login, SSO, "Esqueci minha senha" e "Criar conta"** são só visuais. O botão Entrar só avança para a próxima tela.
- **Textos sem tradução no EN:** o rótulo "PORTAL DO ASSOCIADO" no login aparece em português nas duas línguas.
- **Separador decimal misturado em PT:** alguns números usam ponto ("84.2", "US$ 6.40") e outros vírgula ("18,4").
- **Fora do Apple:** a barra de status usa a fonte do sistema (SF Pro) e, no Windows, cai numa fonte serifada. As bandeiras em emoji do mapa aparecem como letras ("US"). No iPhone aparecem certas.
- **Moldura da apresentação:** o celular desenhado, a ilha dinâmica, o fundo verde `#00634F` e o botão "Reiniciar" (`app-apresentacao.jsx`) são só da apresentação.
- **README de `design/`:** ele descreve a identidade antiga do ícone (azul-marinho/laranja, Open Sans). Este protótipo segue o manual de marca atual (verde/amarelo, Poppins + Inter).

---

## Origem

Este material foi extraído, sem mudar nada nas telas, do arquivo único `abipesca-conecta-v4` (protótipo publicado em `abipesca.com.br/aplicativo/`, dezembro de 2026). A única mudança de código foi na moldura da apresentação: o fundo passou a ser o verde `#00634F` direto no `app-apresentacao.jsx`.
