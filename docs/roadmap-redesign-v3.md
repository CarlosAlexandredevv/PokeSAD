# Roadmap — Redesign Design System 8-bit v3 (PokeSAD)

Referência visual: [`docs/PokeSAD · 3 direções do zero-selection.pdf`](./PokeSAD%20·%203%20direções%20do%20zero-selection.pdf)
Branch única de trabalho: `feat/redesign-8bit-v3`

## Premissas e regras invioláveis

- O motor de decisão (`src/features/engine/*`), as regras de negócio (`RN01`–`RN14` em `AGENTS.md`), as Server Actions (`src/actions/*`) e os testes existentes (`npm test`) **não mudam de comportamento**.
- Toda cor semântica (Azul = seu time, Vermelho = equipe inimiga, Verde = recomendado, Ouro = foco / nº 1 / destaque) deve sempre vir acompanhada de rótulo ou posição.
- Acessibilidade: preservar `AccessibilityToolbar`, modo de alto contraste (`html.high-contrast`), redução de movimento (`data-reduce-motion`), escala de texto e `VLibrasWidget`.
- Nenhum texto abaixo de `12px`; `Press Start 2P` apenas em títulos curtos de `20px+`; `Pixelify Sans` em rótulos, botões, nomes e scores; `IBM Plex Mono` em corpo e legendas.
- Geometria pixel: `border-radius: 0`, canto cortado com sombras sólidas e bisel interno de `4px` (sem blur e sem gradiente nos painéis/botões).

---

## Fase 0 — Alinhamento de escopo (Concluída)

Decisões fechadas para a branch `feat/redesign-8bit-v3`:

1. **Identidade visual única 8-bit v3 + Alto Contraste:** o visual do PDF (`Noite #14142B` + `Creme #F4F1E6`) passa a ser a aparência principal do app, substituindo o alternador Claro/Escuro na UI e preservando integralmente o modo **Alto Contraste** (`html.high-contrast`) na barra de `ACESSIBILIDADE`.
2. **Escopo Mobile incluído nesta branch:** a adaptação de `src/components/mobile/*` para os tokens, tipografia e componentes v3 será executada na Fase 6 antes do PR final.
3. **Top bar (`ACESSIBILIDADE` e `CONFIG`) e `PESOS`:**
   - `ACESSIBILIDADE` controla a `AccessibilityToolbar` (Alto Contraste, Redução de Movimento, Escala de Texto, Reset).
   - `CONFIG` concentra Áudio (SFX/BGM e volumes), Tutorial e Encerrar Sessão (enquanto Biblioteca, Poké PC e Treinador ficam no `MENU` de comando da sidebar).
   - `PESOS` na tela de Decisão alterna o painel de sliders (`ataque`, `defesa`, `stats`, `redundância`) já existente em `src/components/recommendation-view.tsx`, estilizado no padrão v3.
4. **Poké PC paginado por Box (`01–30`):** grade fixa `5x6` de 30 slots por página/box (`Box 1: 01–30`, `Box 2: 31–60`, etc.), mantendo exatamente o layout da Página 8 sem truncar coleções maiores.

---

## Fase 1 — Fundações do Design System 8-bit v3 (Concluída — Página 1 do PDF)

Objetivo: estabelecer tokens, tipografia, utilitários de borda/bisel e componentes base sem quebrar as telas atuais.

- **Tipografia (`src/app/layout.tsx`, `src/app/globals.css`):**
  - Carregar via `next/font/google`: `Press_Start_2P`, `Pixelify_Sans` (peso 700 e regulares necessários) e `IBM_Plex_Mono` (400/500/700).
  - Definir classes/tokens tipográficos correspondentes à escala do PDF:
    - Título de tela (`32px`, `Press Start 2P`)
    - Título de painel (`20px`, `Press Start 2P`)
    - Nome (`26px`, `Pixelify Sans 700`)
    - Rótulo (`15px`, `Pixelify Sans 700`, caixa alta, `tracking: 0.1em`)
    - Corpo (`16px/26px`, `IBM Plex Mono 400`)
    - Dado / score (`48px`, `Pixelify Sans 700`)
    - Legenda (`13px`, mínimo `12px`, `IBM Plex Mono 400`)
- **Paleta e tokens (`src/app/globals.css`):**
  - Mapear as cores v3: `Noite` (`#14142B`), `Noite 2` (`#1E1E3F`), `Contorno` (`#0A0A1C`), `Creme` (`#F4F1E6`), `Creme 2` (`#E4DFCB`), `Tinta 2` (`#4A4860`), `Azul` (`#1F4FE0`), `Vermelho` (`#D3202B`), `Verde` (`#0B7A4B`), `Ouro` (`#FFCB2F`), `Azul claro` (`#D5E1FF`), `Vermelho claro` (`#FFDADA`).
  - Atualizar regras de `html.high-contrast` para compatibilidade total com os novos seletores e slots.
- **Primitivos pixel e componentes base (`src/components/ui/8bit/*`):**
  - Molduras de `4px` (painéis/botões) e `2px` (chips, selos, campos), borda tracejada para vaga vazia, raio zero, canto cortado por sombras sólidas e bisel interno de `4px`.
  - Novo componente **Medidor em blocos** (10 blocos segmentados com cor semântica e porcentagem à direita, para `ATAQUE`, `DEFESA`, `STATS`, `REDUND.`).
  - Novo componente **Menu de Comando** (cartão escuro `Noite`/`Noite 2` com cursor `▶` no item ativo).
  - Alinhar `Badge` (inclusive chips dos 18 tipos em `src/features/pokemon/types.ts`), `Button` e `Card`.

---

## Fase 2 — Shell Global, Login e Navegação (Concluída — Página 2 + barras das Páginas 3–5)

Objetivo: unificar o frame da aplicação autenticada e refazer a tela de entrada.

- **Tela de Login (`src/components/pokesad-app.tsx`, `src/components/dancing-pokemon.tsx`, `src/components/google-sign-in.tsx`):**
  - Fundo `Noite` com grade pixel e Pokébolas decorativas (vermelha, azul, ouro).
  - Barra superior direita com botões `ACESSIBILIDADE` e `CONFIG`.
  - Selo `PETPROJECT · SAD`, logo `POKESAD`, subtítulo, mascote interativo com balão (`Pika-pika!`) e link `"Toque no {nome} para trocar de mascote"`.
  - Painel central `Creme` (`PLAYER 1 · INICIAR SESSÃO`) com CTA `Ouro` `▶ G ENTRAR COM GOOGLE` e texto explicativo.
  - Três cards escuros numerados (`1 Monte seu time`, `2 Escolha a equipe inimiga`, `3 Receba a recomendação`) e rodapé `PRESS START · TODAS AS GERAÇÕES`.
- **Shell Global autenticado (novo layout compartilhado entre Passo 1 e Passo 2):**
  - Top bar fixa: marca `POKESAD`, stepper central `[1 TIMES] ▶ [2 DECISÃO]`, e ações à direita `ACESSIBILIDADE` (integrada ao `AccessibilityToolbar` / `AccessibilityProvider`) e `CONFIG` (áudio BGM/SFX, tema/preferências, tutorial, encerrar sessão — migrando os controles hoje em `src/components/retro-nav-menu.tsx`).

---

## Fase 3 — Passo 1: Arena de Montagem de Times (Concluída — Páginas 3 e 4 do PDF)

Objetivo: refazer a arena desktop preservando toda a lógica de randomizer, box, times salvos e cobertura.

- **Sidebar esquerda (`MENU` + card do treinador):**
  - Card `Creme` com retrato do treinador, nome do usuário, badge do treinador (`RED`, etc.) e `PokeSAD · decision system`.
  - `MENU` de comando escuro com `BIBLIOTECA X/12`, `POKÉ PC N` e `TREINADOR` (com cursor `▶`).
- **Cabeçalho da etapa e alternância de modo (`src/components/arena-header.tsx`):**
  - Rótulo `PASSO 1 · MONTE OS TIMES` / `PASSO 1 · MONTE SEU TIME` e título de painel `20px`.
  - Abas `MODO OPONENTE` (vermelho quando ativo) e `MODO COMPLEMENTAR` (azul quando ativo).
- **Layout Modo Oponente (Página 3):**
  - Faixa superior `EQUIPE INIMIGA` (cabeçalho `Vermelho`, corpo `Creme`, controles `Substituir`, `Qtd`, `ALEATÓRIO`, aviso `"Entra só na análise. Não é gravada."`, `LIMPAR` e 6 slots horizontais `#1..#6`).
  - Divisor central com selo `VS` em `Ouro`.
  - Faixa inferior `SEU TIME` (cabeçalho `Azul`, corpo `Creme`, controles `Substituir`, `Da box`, `Qtd`, `ALEATÓRIO`, selo `TIME ATUAL` / `NÃO GRAVADO`, `SALVAR`, 6 slots horizontais `#1..#6` e barra inferior recolhível `COBERTURA ▾` com resumo `X/18 COBERTOS` e `Y FRAQUEZA`).
- **Layout Modo Complementar (Página 4):**
  - Grid de 2 colunas: à esquerda `SEU TIME` com os 6 slots em grade `3x2`; à direita painel escuro `COBERTURA X/18` (`src/components/team-coverage-panel.tsx`) com matriz `3x6` dos 18 tipos (`▲ cobre` em azul, `▼ fraco` em vermelho) e legenda.
- **Barra de ação inferior e busca de Pokémon:**
  - Resumo configurável à esquerda + botão `Ouro` `AVANÇAR PARA A DECISÃO ▶`.
  - Alinhar `src/components/pokemon-search-modal.tsx`, `src/components/team-name-dialog.tsx` e `src/components/team-leave-dialog.tsx` aos tokens v3.

---

## Fase 4 — Passo 2: Tela de Decisão e Recomendações (Concluída — Página 5 do PDF)

Objetivo: refazer a tela de recomendação com foco em leitura de decisão, mantendo cálculo instantâneo no cliente.

- **Sub-header:** `◀ EDITAR TIMES`, badge do modo ativo (`MODO COUNTER OPONENTE` / `MODO COMPLEMENTAR`), botões `COMPARTILHAR` e `PESOS` (abrindo popover/painel com os 4 sliders de `ataque`, `defesa`, `stats` e `redundância`).
- **Sidebar esquerda:**
  - Mini resumos compactos `SEU TIME X/6` e `OPONENTES Y/6` (slots numerados e chips dos Pokémon presentes).
  - Painel escuro `REGIÃO` (`src/components/region-filter.tsx`) com `TODAS`, `1 KANTO`..`9 PALDEA` e `MINHA BOX (N)`.
- **Área principal direita:**
  - **Painel `PROPOSTA DE TIME`** (cabeçalho `Verde #0B7A4B`, corpo `Creme`, CTA `Ouro` `+ ESCOLHER TIME` e grade de 6 slots distinguindo `Membro atual` de `Recomendado`).
  - **Lista `TOP RECOMENDAÇÕES` (`5 melhores`):**
    - Card `#1` expandido em destaque com moldura `Ouro` (`#FFCB2F`), sprite, nome + `#id`, chips de tipo, `BST`, score `48px` (`SCORE GERAL`), botão `Azul` `+ ESCOLHER`, 4 medidores em blocos (`ATAQUE`, `DEFESA`, `STATS`, `REDUND.`) e quadro `✓ JUSTIFICATIVAS`.
    - Cards `#2` a `#5` recolhidos por padrão com `#rank`, sprite, nome + `#id`, tipos, botão `DETALHES ▾` (expande medidores e justificativas sob demanda) e `+ ESCOLHER`.

---

## Fase 5 — Modais de Gerenciamento: Biblioteca, Treinador e Poké PC (Concluída — Páginas 6, 7 e 8 do PDF)

Objetivo: refazer os três modais principais seguindo exatamente as diretrizes das páginas 6–8.

- **Biblioteca de Times (`src/components/saved-teams-modal.tsx` — Página 6):**
  - Cabeçalho `Noite` com `BIBLIOTECA DE TIMES`, selo `X/12 SALVOS` em `Ouro` e `✕ FECHAR`.
  - Corpo `Creme` com campo `BUSCAR`, estado vazio escuro (`NENHUM TIME SALVO`), grade `4x3` dos `SLOT 01`..`SLOT 12` (com ações de carregar na arena, renomear, duplicar e excluir nos slots ocupados) e rodapé com dica + total.
- **Troque seu Treinador (`src/components/trainer-picker.tsx` — Página 7):**
  - Cabeçalho `Noite` + corpo `Creme` em 2 colunas.
  - Esquerda: filtros por `REGIÃO` com contagem, cabeçalho `PERSONAGENS (N)` com paginação `< 1/N >` e grade `3x2` (selecionado com borda `Ouro`).
  - Direita: ficha com faixa colorida (`REGIÃO`, `GERAÇÃO`, título), retrato + nome + citação, cards `PARCEIRO ASSINATURA`, `ESTILO DE BATALHA`, `ORIGEM & CIDADE NATAL`, bio em `Creme 2` e CTA `Ouro` `ESCOLHER {NOME} ▶`.
- **Poké PC (`src/components/box-pc.tsx` — Página 8):**
  - Moldura escura (`Noite` / `Noite 2`), cabeçalho com quadrado verde, `POKÉ PC`, badge `BOX N` em `Ouro` e `⏻ FECHAR`.
  - Coluna esquerda `BOX`: instrução `Arraste para tirar`, cartão `Creme` informativo quando vazia e grade `5x6` de slots `01..30` com drag-and-drop e clique.
  - Coluna direita `PESQUISAR`: instrução `Arraste para guardar`, campo `BUSCAR`, chips de `TIPO` (18 tipos + `TODOS`) e `REGIÃO`, e grade 3 colunas de cards `Creme`.

---

## Fase 6 — Telas Complementares, Mobile, Skeletons e Verificação Final (Concluída)

Objetivo: garantir consistência visual em toda a superfície do app e validar acessibilidade e testes.

- **Mobile (`src/components/mobile/*`):** adaptar `MobilePokeSadApp`, `MobileGuidedBuilder`, `MobileRecommendations`, `MobileBoxScreen`, `MobileSearchScreen`, `MobileSettingsScreen` e `MobileBottomNav` aos tokens e componentes v3.
- **Estados auxiliares:** atualizar `src/components/loading-skeletons.tsx`, `src/components/ui/retro-toast.tsx` e `src/components/arena-tour.tsx` para os novos seletores e contraste.
- **Verificação:**
  - `npm test`, `npm run lint`, `npm run typecheck` e `npm run build:ci`.
  - Inspeção visual no browser em desktop e mobile, além dos modos padrão e alto contraste (`high-contrast`).
