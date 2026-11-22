# Design Spec — Sugestão de Substituição para Time Completo (6/6)

**Data:** 2026-11-22
**Projeto:** PokeSAD
**Escopo:** Evolução do motor de decisão e da tela de Decisão (Desktop e Mobile) para suportar diagnóstico do elo mais fraco e recomendação de trocas 1-por-1 quando o time aliado já possui 6 Pokémon.

---

## 1. Problema e Objetivo

Hoje, quando o usuário chega à tela de Decisão com 6 Pokémon no time aliado:

- `fullTeamPreview` não é gerado (`allyTeam.length < 6` é falso);
- no Desktop ([recommendation-view.tsx](../../../src/components/recommendation-view.tsx)), o botão `+ ESCOLHER` desaparece de todos os cards;
- no Mobile ([mobile-recommendations.tsx](../../../src/components/mobile/mobile-recommendations.tsx)), o botão fica desabilitado com `"TIME COMPLETO (6/6)"`;
- no modo Complementar, o usuário não consegue descobrir qual membro atual está sobrando nem simular trocas sem voltar à Arena e remover alguém manualmente.

**Objetivo:** quando `allyTeam.length === 6`, o PokeSAD passa a operar em modo de **Sugestão de Substituição** tanto no modo `complement` quanto no modo `opponent`:

1. Avalia os 6 membros atuais na mesma régua do motor (Leave-One-Out) e aponta automaticamente o **elo mais fraco**.
2. Permite ao usuário clicar em qualquer outro dos 6 membros para simular trocá-lo.
3. Exibe o Top 15 de substitutos com **delta de score** (`±X,X pts`), **delta real de cobertura/fraquezas** (incluindo tipos cuja cobertura seria perdida ao remover o membro atual) e justificativas fiéis.
4. Permite aplicar a troca em 1 clique, preservando a posição do slot e recalculando o diagnóstico imediatamente.

---

## 2. Regras de Negócio e Premissas

- **Compatibilidade total:** o comportamento para times de `0` a `5` Pokémon (`getRecommendations`) **não muda**. Todas as regras existentes (`RN01`–`RN14`) e testes atuais permanecem inalterados.
- **Nova regra `RN15` (a documentar em `AGENTS.md`):**
  - Quando o time aliado tem 6 Pokémon, cada membro $m_i$ é avaliado sobre o subtime $T_{-i} = T \setminus \{m_i\}$ (5 membros) usando exatamente a fórmula de pontuação do modo ativo (`complement` ou `opponent`) e os pesos atuais.
  - **Elo mais fraco automático:** membro com menor `score`; desempate determinístico por menor `bst` e, persistindo empate, maior `id` (espelho de `RN09`).
  - **Exclusão (`RN02`):** os 6 membros atuais do time (incluindo `outgoing`) nunca aparecem no ranking de substitutos.
  - **Ranking de substitutos:** todos os candidatos elegíveis (respeitando filtros de região e Box) são pontuados sobre $T_{-i}$ e ordenados por `RN09` (`score desc`, `bst desc`, `id asc`), retornando o Top 15 mesmo quando nenhum candidato supera o membro atual.
  - **Delta de score:** `scoreDelta = Math.round((candidate.score - outgoing.score) * 100) / 100`.
  - **Determinismo (`RN12`) e ≥ 3 justificativas (`RN10`):** garantidos em todos os cenários.
- **Fora de escopo:** movimentos, habilidades, itens, EVs/IVs, trocas múltiplas simultâneas (2-por-2) e persistência automática no banco (a troca altera o time aberto em memória, exatamente como `+ ESCOLHER` faz hoje).

---

## 3. Arquitetura do Motor (`src/features/engine`)

Todas as novas funções são **puras**, sem I/O, sem `fetch` e em TypeScript estrito (sem `any`).

### 3.1 Delta real de substituição em `src/features/engine/coverage.ts`

Estender `TeamImpact` com um campo opcional (ou incluir `lostCoverage: PokemonType[]` sempre preenchido, `[]` em `teamImpact`):

```ts
export type TeamImpact = {
  coveredBefore: number;
  coveredAfter: number;
  newlyCovered: PokemonType[];
  lostCoverage: PokemonType[];
  weaknessesBefore: number;
  weaknessesAfter: number;
  resolvedWeaknesses: PokemonType[];
  resistedWeaknesses: PokemonType[];
  addedWeaknesses: PokemonType[];
};
```

- Em `teamImpact(allyTeam, candidate)`: retorna `lostCoverage: []` (adicionar nunca remove cobertura).
- Nova função `teamSwapImpact(allyTeam: readonly Pokemon[], outgoing: Pokemon, candidate: Pokemon): TeamImpact`:
  - `beforeTeam = allyTeam` (os 6 atuais);
  - `afterTeam = allyTeam.map((m) => (m.id === outgoing.id ? candidate : m))` (os 6 após a troca);
  - `newlyCovered`: tipos cobertos em `afterTeam` que não eram cobertos em `beforeTeam`;
  - `lostCoverage`: tipos cobertos em `beforeTeam` que deixam de ser cobertos em `afterTeam`;
  - `resolvedWeaknesses`: fraquezas críticas em `beforeTeam` que deixam de existir em `afterTeam`;
  - `resistedWeaknesses`: fraquezas críticas de `beforeTeam` às quais `candidate` resiste (`mult < 1`);
  - `addedWeaknesses`: fraquezas críticas presentes em `afterTeam` que não existiam em `beforeTeam`.

### 3.2 Diagnóstico e recomendação de troca em `src/features/engine/swap.ts`

```ts
export type TeamMemberEvaluation = {
  pokemon: Pokemon;
  slotIndex: number;
  score: number;
  components: {
    attack: number;
    defense: number;
    stats: number;
    redundancy: number;
    score: number;
  };
  isWeakest: boolean;
};

export type ScoredSwapCandidate = ScoredPokemon & {
  scoreDelta: number;
  improvesTeam: boolean;
};

export type SwapRecommendationOptions = {
  outgoingId?: number | null;
  limit?: number;
  regions?: readonly RegionId[];
  boxIds?: readonly number[] | null;
};

export type SwapRecommendationResult = {
  mode: "complement" | "opponent";
  members: TeamMemberEvaluation[];
  weakestMemberId: number;
  outgoing: TeamMemberEvaluation;
  ranking: ScoredSwapCandidate[];
  hasUpgrade: boolean;
};
```

Funções exportadas:

1. `evaluateTeamMembers(allyTeam, opponentTeam, mode, weights)`:
   - Para cada `pokemon` em `allyTeam`, calcula `baseTeam = allyTeam.filter((m) => m.id !== pokemon.id)` e pontua `pokemon` contra `baseTeam` usando `calculateOpponentModeScores` ou `calculateComplementModeScores`.
   - Determina `weakestMemberId` comparando `(a, b)`: menor `score`, depois menor `pokemon.bst`, depois maior `pokemon.id`.
   - Retorna `{ members, weakestMemberId }` mantendo a ordem original dos slots de `allyTeam`.

2. `getSwapRecommendations(allyTeam, opponentTeam, mode, weights, options)`:
   - Se `allyTeam.length === 0`, retorna resultado vazio seguro (não quebra se chamada defensivamente).
   - Chama `evaluateTeamMembers(...)`.
   - Resolve `outgoing`: busca `options.outgoingId` em `members`; se ausente ou não encontrado, usa `weakestMemberId`.
   - `baseTeam = allyTeam.filter((m) => m.id !== outgoing.pokemon.id)`.
   - `excludedIds = new Set(allyTeam.map((m) => m.id))`.
   - Filtra `POKEMON_POOL` via `filterByRegions(POKEMON_POOL, regions)` e `boxIds`, excluindo `excludedIds`.
   - Pontua cada candidato sobre `baseTeam`, ordena por `RN09` (`score desc`, `bst desc`, `id asc`) e fatiamento `slice(0, limit)` (padrão `15`).
   - Para cada item do Top 15:
     - Calcula `scoreDelta = Math.round((item.score - outgoing.score) * 100) / 100` e `improvesTeam = item.score > outgoing.score`.
     - Calcula `impact`:
       - Em `mode === "complement"`: usa `teamSwapImpact(allyTeam, outgoing.pokemon, item.pokemon)` adaptado para `ComplementImpact` (`allySize: allyTeam.length`, `totalUncoveredBefore: ALL_TYPES.length - impact.coveredBefore`).
       - Em `mode === "opponent"`: usa `analyzeCandidateImpact(item.pokemon, "opponent", baseTeam, opponentTeam)`.
     - Gera `reasons`:
       - 1ª frase explícita sobre o saldo da troca:
         - `scoreDelta > 0`: `"Substituir {OUTGOING} eleva o score da vaga em +{delta} pts (de {before} para {after})."`
         - `scoreDelta === 0`: `"Substituir {OUTGOING} mantém o mesmo score da vaga ({after} pts)."`
         - `scoreDelta < 0`: `"Substituir {OUTGOING} reduz o score da vaga em {delta} pts (de {before} para {after})."`
       - Se `impact.mode === "complement" && impact.lostCoverage.length > 0`, adiciona aviso explícito: `"Atenção: ao tirar {OUTGOING}, o time perde cobertura ofensiva contra {tipos} ({coveredBefore}→{coveredAfter}/18)."`
       - Em `generateExplanations`, a frase `"mantém a cobertura completa"` só é emitida quando `totalUncoveredBefore === 0 && impact.lostCoverage.length === 0` (evitando contradição quando uma troca reduz de `18/18` para `< 18/18`).
       - Concatena as justificativas de `generateExplanations(item.pokemon, mode, baseTeam, opponentTeam, item.components, impact)` (sem duplicar avisos e garantindo `>= 3` itens).
   - `hasUpgrade = ranking.length > 0 && ranking[0].scoreDelta > 0`.

---

## 4. Arquitetura de Interface (Desktop e Mobile)

### 4.1 Fluxo de dados (`pokesad-app.tsx` e `mobile-pokesad-app.tsx`)

- Adicionar callback `onReplacePokemonInAlly: (outgoingId: number, incoming: Pokemon) => void` nas props de `RecommendationView` e `MobileRecommendations`.
- Implementação:
  - Verifica se `incoming.id` já pertence a `prev.team` (se sim, ignora — RN02).
  - Localiza `outgoingId` em `prev.team`; se encontrado, substitui **no mesmo índice** (`prev.team.map((p) => (p.id === outgoingId ? incoming : p))`).
  - Dispara toast: `"${outgoing.name} substituído por ${incoming.name}."`.
- Em `team-builder-arena.tsx`, quando `mode === "complement"` e `allyTeam.length === 6`, o texto do rodapé muda para `"Time completo (6/6): analisar substituições recomendadas."`.

### 4.2 Novo componente `src/components/swap-member-selector.tsx`

Componente compartilhado entre Desktop e Mobile (responsivo via `@container` / grid fluido), seguindo o Design System 8-bit v3:

- Usa `V3Panel` (`tone="cream"`, `headerTone="gold"`, título `"DIAGNÓSTICO · QUEM SAI?"`, badge à direita `"TIME 6/6"`).
- Grade responsiva dos 6 membros (`grid-cols-2 sm:grid-cols-3`):
  - Cada card é um `<button type="button" aria-pressed={isSelected}>` com:
    - posição `#1..#6`, sprite pixelado, nome capitalizado e chips de tipo;
    - score da vaga (`58,0 pts`);
    - selo `"ELO + FRACO"` (`bg-v3-gold text-v3-ink`) no membro sugerido automaticamente (`isWeakest`);
    - estado selecionado com borda `border-v3-red`, fundo `bg-v3-red-soft/45` e selo `"▼ SAI"` (`bg-v3-red text-white`) — sempre cor + símbolo + texto.
- Barra de veredito abaixo da grade:
  - Quando `hasUpgrade`: `"▲ Substituir {outgoing} ({score} pts) pode elevar esta vaga em até +{bestDelta} pts."`
  - Quando `!hasUpgrade`: `"✓ {outgoing} ({score} pts) já é difícil de superar nesta vaga com os filtros atuais."`

### 4.3 Atualizações em `candidate-impact-badges.tsx`

- Novo componente auxiliar exportado `ScoreDeltaBadge({ delta }: { delta: number })`:
  - `delta > 0`: pill verde `▲ +X,X PTS`
  - `delta === 0`: pill neutra `= 0,0 PTS`
  - `delta < 0`: pill vermelha `▼ -X,X PTS`
- Em `CandidateImpactBadges` (modo `complement`):
  - Se `impact.coveredBefore === 18 && impact.lostCoverage.length === 0`: exibe `✓ 18/18 COBERTOS` (verde).
  - Se `impact.newlyCovered.length > 0`: exibe `▲ +N COBERTO(S) (${coveredBefore}→${coveredAfter}/18)` (verde se `coveredAfter >= coveredBefore`, neutro se líquido negativo).
  - Se `impact.newlyCovered.length === 0 && impact.lostCoverage.length === 0`: exibe `= 0 NOVOS (${coveredBefore}/18)` (neutro).
  - Sempre que `impact.lostCoverage.length > 0`, exibe pill vermelha adicional `▼ -N COBERTURA` (ou `▼ -N COBERTURA (${coveredBefore}→${coveredAfter}/18)` quando `newlyCovered.length === 0`).
- Em `CandidateImpactDetails` (modo `complement`):
  - Se `impact.lostCoverage.length > 0`, exibe linha `"▼ PERDE COBERTURA:"` com os `TypeChip`s correspondentes.

### 4.4 Atualizações em `recommendation-view.tsx` e `mobile-recommendations.tsx`

- Estado local `selectedOutgoingId: number | null` (inicia `null` = segue automaticamente `weakestMemberId`).
- Quando `allyTeam.length === 6` (e, no modo `opponent`, `opponentTeam.length > 0`):
  - Chama `getSwapRecommendations(allyTeam, opponentTeam, mode, normalizedWeights, { outgoingId: selectedOutgoingId, limit: 15, regions, boxIds })`.
  - Renderiza `<SwapMemberSelector />` no lugar do painel `PROPOSTA DE TIME`.
  - Nos cards do Top 15:
    - Exibe `<ScoreDeltaBadge delta={item.scoreDelta} />`;
    - Substitui o botão `+ ESCOLHER` (ou o botão desabilitado `"TIME COMPLETO (6/6)"` no mobile) por botão azul `⇄ TROCAR` com `aria-label="Substituir ${outgoing.name} por ${candidate.name}"`;
    - Ao clicar em `⇄ TROCAR`: toca `playRetroConfirmSound()`, chama `onReplacePokemonInAlly(outgoing.pokemon.id, candidate.pokemon)` e limpa `selectedOutgoingId` para `null` (recalculando o novo elo mais fraco).
- Região `aria-live="polite"` atualiza anúncio para leitores de tela informando o membro selecionado para saída e o primeiro substituto sugerido.

---

## 5. Plano de Testes e Verificação

1. **Testes unitários em `src/features/engine/coverage.test.ts`:**
   - `teamSwapImpact` calcula `newlyCovered`, `lostCoverage`, `resolvedWeaknesses` e `addedWeaknesses` comparando 6 vs 6.
   - `teamImpact` continua retornando `lostCoverage: []`.
2. **Testes unitários em `src/features/engine/swap.test.ts`:**
   - Modo `complement`: detecta corretamente o elo mais fraco em um time com tipo redundante / baixo BST.
   - Modo `opponent`: detecta corretamente o membro com pior matchup contra o oponente.
   - `scoreDelta` coincide exatamente com `candidate.score - outgoing.score`.
   - Nenhum dos 6 membros atuais aparece no ranking de substitutos (`RN02`).
   - Seleção manual de `outgoingId` troca o alvo e gera ranking específico para aquele slot; `outgoingId` inválido cai no `weakestMemberId`.
   - Filtros `regions` e `boxIds` restringem o pool de substitutos corretamente.
   - Cenário sem melhoria (`hasUpgrade === false`): ranking continua preenchido com `scoreDelta <= 0` e justificativas ≥ 3 (`RN10`).
   - Determinismo (`RN12`): duas chamadas idênticas produzem saídas idênticas.
3. **Verificação completa do projeto:**
   - `npm test`
   - `npm run lint`
   - `npm run typecheck`
   - `npm run build:ci`
