# Sugestão de Substituição (Time Completo 6/6) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Quando o time aliado já tiver 6 Pokémon, diagnosticar automaticamente o elo mais fraco (Leave-One-Out na mesma régua do motor), permitir trocar o membro selecionado para saída e recomendar o Top 15 de substitutos com delta de score, delta real de cobertura/fraquezas e aplicação da troca em 1 clique no Desktop e no Mobile.

**Architecture:** Toda a lógica matemática fica em funções puras e determinísticas dentro de `src/features/engine` (`coverage.ts` ganha `teamSwapImpact` e `lostCoverage`; `swap.ts` encapsula `evaluateTeamMembers` e `getSwapRecommendations`). Na UI, um componente compartilhado (`SwapMemberSelector`) substitui o painel `PROPOSTA DE TIME` quando `allyTeam.length === 6`, enquanto `CandidateImpactBadges`, `RecommendationView` e `MobileRecommendations` exibem `ScoreDeltaBadge`, cobertura perdida e o botão `⇄ TROCAR` conectado a `onReplacePokemonInAlly`.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript estrito, Tailwind CSS v4 (tokens 8-bit v3), `node --test` (Node >= 22.18).

**Spec de referência:** [`docs/superpowers/specs/2026-11-22-team-swap-recommendations-design.md`](../specs/2026-11-22-team-swap-recommendations-design.md)

---

## Mapa de Arquivos

- **Modify:** `src/features/engine/coverage.ts` — incluir `lostCoverage: PokemonType[]` em `TeamImpact` e exportar `teamSwapImpact(allyTeam, outgoing, candidate)`.
- **Test:** `src/features/engine/coverage.test.ts` — testar `teamSwapImpact` e `lostCoverage: []` em `teamImpact`.
- **Modify:** `src/features/engine/explain.ts` — tratar `lostCoverage` em `generateExplanations` e exportar `formatTypeList`.
- **Test:** `src/features/engine/explain.test.ts` — testar explicação quando `lostCoverage.length > 0` partindo de `18/18`.
- **Create:** `src/features/engine/swap.ts` — exportar `evaluateTeamMembers`, `getSwapRecommendations` e tipos associados.
- **Test:** `src/features/engine/swap.test.ts` — testes unitários completos de substituição 6/6 (`complement`, `opponent`, `RN02`, `RN09`, `RN10`, `RN12`, `RN15`).
- **Modify:** `src/components/candidate-impact-badges.tsx` — adicionar `ScoreDeltaBadge` e renderização de `lostCoverage` nos selos e detalhes.
- **Create:** `src/components/swap-member-selector.tsx` — painel compartilhado `DIAGNÓSTICO · QUEM SAI?` no padrão 8-bit v3.
- **Modify:** `src/components/recommendation-view.tsx` — ativar modo 6/6 no Desktop com `getSwapRecommendations`, `SwapMemberSelector`, `ScoreDeltaBadge` e `⇄ TROCAR`.
- **Modify:** `src/components/mobile/mobile-recommendations.tsx` — ativar modo 6/6 no Mobile com os mesmos contratos.
- **Modify:** `src/components/pokesad-app.tsx`, `src/components/mobile/mobile-pokesad-app.tsx`, `src/components/team-builder-arena.tsx` — plugar `onReplacePokemonInAlly` e atualizar texto de resumo 6/6 na arena.
- **Modify:** `AGENTS.md` — documentar `RN15` e `src/features/engine/swap.ts`.

---

### Task 1: `teamSwapImpact` e `lostCoverage` em `coverage.ts`

**Files:**
- Modify: `src/features/engine/coverage.ts:9-96`
- Test: `src/features/engine/coverage.test.ts:89-117`

- [ ] **Step 1: Escrever os testes que falham em `src/features/engine/coverage.test.ts`**

Adicionar ao final de `src/features/engine/coverage.test.ts` (e atualizar o import na linha 3 para importar `teamSwapImpact`):

```ts
import { teamCoverage, teamImpact, teamSwapImpact, teamWeaknesses } from "./coverage.ts";
```

E ao final do arquivo:

```ts
test("teamImpact sempre retorna lostCoverage vazio", () => {
  const impact = teamImpact([charizard], blastoise);
  assert.deepEqual(impact.lostCoverage, []);
});

test("teamSwapImpact calcula cobertura ganha, cobertura perdida e fraquezas em troca 6 vs 6", () => {
  const pikachu: Pokemon = {
    id: 25,
    name: "Pikachu",
    types: ["electric"],
    bst: 320,
    sprite: "",
  };
  const snorlax: Pokemon = {
    id: 143,
    name: "Snorlax",
    types: ["normal"],
    bst: 540,
    sprite: "",
  };
  const alakazam: Pokemon = {
    id: 65,
    name: "Alakazam",
    types: ["psychic"],
    bst: 500,
    sprite: "",
  };
  const machamp: Pokemon = {
    id: 68,
    name: "Machamp",
    types: ["fighting"],
    bst: 505,
    sprite: "",
  };
  const gengar: Pokemon = {
    id: 94,
    name: "Gengar",
    types: ["ghost", "poison"],
    bst: 500,
    sprite: "",
  };

  // Time atual de 6: Charizard, Blastoise, Pikachu, Snorlax, Alakazam, Machamp
  // Só Pikachu cobre Água (Elétrico). Ao trocar Pikachu por Gengar (Fantasma/Veneno):
  // - perde cobertura exclusiva de Água (e Voador? Não, nenhum outro cobre Voador -> perde Água e Voador)
  // - ganha cobertura contra Fada, Fantasma e Psíquico
  const team = [charizard, blastoise, pikachu, snorlax, alakazam, machamp];
  const impact = teamSwapImpact(team, pikachu, gengar);

  const beforeCov = teamCoverage(team);
  const afterTeam = team.map((m) => (m.id === pikachu.id ? gengar : m));
  const afterCov = teamCoverage(afterTeam);

  assert.equal(impact.coveredBefore, beforeCov.covered.size);
  assert.equal(impact.coveredAfter, afterCov.covered.size);
  assert.deepEqual(impact.lostCoverage, ["water", "flying"]);
  assert.deepEqual(impact.newlyCovered, ["psychic", "ghost", "fairy"]);

  const beforeWeak = teamWeaknesses(team);
  const afterWeak = teamWeaknesses(afterTeam);
  assert.equal(impact.weaknessesBefore, beforeWeak.length);
  assert.equal(impact.weaknessesAfter, afterWeak.length);
});
```

- [ ] **Step 2: Rodar o teste para confirmar que falha**

Run: `node --test src/features/engine/coverage.test.ts`
Expected: FAIL com erro de exportação `teamSwapImpact` ausente em `./coverage.ts`.

- [ ] **Step 3: Implementar `lostCoverage` e `teamSwapImpact` em `src/features/engine/coverage.ts`**

Atualizar `TeamImpact`, `teamImpact` e adicionar `teamSwapImpact` em `src/features/engine/coverage.ts`:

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

Em `teamImpact`, retornar `lostCoverage: []`:

```ts
  return {
    coveredBefore: beforeCoverage.covered.size,
    coveredAfter: afterCoverage.covered.size,
    newlyCovered,
    lostCoverage: [],
    weaknessesBefore: beforeWeaknesses.length,
    weaknessesAfter: afterWeaknesses.length,
    resolvedWeaknesses,
    resistedWeaknesses,
    addedWeaknesses,
  };
```

E adicionar ao final de `src/features/engine/coverage.ts`:

```ts
/**
 * Calcula o delta real de cobertura ofensiva (incluindo tipos perdidos)
 * e de fraquezas críticas ao substituir `outgoing` por `candidate` no time aliado.
 */
export function teamSwapImpact(
  allyTeam: readonly Pokemon[],
  outgoing: Pokemon,
  candidate: Pokemon,
): TeamImpact {
  const beforeCoverage = teamCoverage(allyTeam);
  const beforeWeaknesses = teamWeaknesses(allyTeam);
  const beforeWeaknessSet = new Set(beforeWeaknesses);

  const nextTeam = allyTeam.map((member) =>
    member.id === outgoing.id ? candidate : member,
  );
  const afterCoverage = teamCoverage(nextTeam);
  const afterWeaknesses = teamWeaknesses(nextTeam);
  const afterWeaknessSet = new Set(afterWeaknesses);

  const newlyCovered = beforeCoverage.uncovered.filter((defType) =>
    afterCoverage.covered.has(defType),
  );
  const lostCoverage = ALL_TYPES.filter(
    (defType) => beforeCoverage.covered.has(defType) && !afterCoverage.covered.has(defType),
  );
  const resolvedWeaknesses = beforeWeaknesses.filter(
    (atkType) => !afterWeaknessSet.has(atkType),
  );
  const resistedWeaknesses = beforeWeaknesses.filter(
    (atkType) => getAttackMultiplier(atkType, candidate.types) < 1,
  );
  const addedWeaknesses = afterWeaknesses.filter(
    (atkType) => !beforeWeaknessSet.has(atkType),
  );

  return {
    coveredBefore: beforeCoverage.covered.size,
    coveredAfter: afterCoverage.covered.size,
    newlyCovered,
    lostCoverage,
    weaknessesBefore: beforeWeaknesses.length,
    weaknessesAfter: afterWeaknesses.length,
    resolvedWeaknesses,
    resistedWeaknesses,
    addedWeaknesses,
  };
}
```

- [ ] **Step 4: Rodar os testes para confirmar que passam**

Run: `node --test src/features/engine/coverage.test.ts`
Expected: PASS (todos os testes de `coverage.test.ts` passando).

- [ ] **Step 5: Commit**

```powershell
git add src/features/engine/coverage.ts src/features/engine/coverage.test.ts; if ($?) { git commit -m "feat(engine): adicionar teamSwapImpact e lostCoverage" }
```

---

### Task 2: Suporte a `lostCoverage` em `explain.ts`

**Files:**
- Modify: `src/features/engine/explain.ts:53-61,238-255`
- Test: `src/features/engine/explain.test.ts:115-151`

- [ ] **Step 1: Escrever o teste que falha em `src/features/engine/explain.test.ts`**

Adicionar ao final de `src/features/engine/explain.test.ts` (importando `teamSwapImpact` de `./coverage.ts`):

```ts
import { teamSwapImpact } from "./coverage.ts";
```

E o teste:

```ts
test("modo complementar: não afirma manter 18/18 quando uma troca perde cobertura", () => {
  const fullCoverTeam: Pokemon[] = [
    { id: 9001, name: "A", types: ["fighting", "ground"], bst: 500, sprite: "" },
    { id: 9002, name: "B", types: ["ice", "flying"], bst: 500, sprite: "" },
    { id: 9003, name: "C", types: ["ghost", "electric"], bst: 500, sprite: "" },
    { id: 9004, name: "D", types: ["steel", "water"], bst: 500, sprite: "" },
    { id: 9005, name: "E", types: ["fire", "dark"], bst: 500, sprite: "" },
    { id: 9006, name: "F", types: ["normal"], bst: 500, sprite: "" },
  ];
  // Remove A (Lutador/Terra -> único a cobrir Normal/Elétrico/Venenoso etc.) e entra Snorlax (Normal)
  const outgoing = fullCoverTeam[0];
  const baseTeam = fullCoverTeam.filter((p) => p.id !== outgoing.id);
  const comp = calculateComplementModeScores(snorlax, baseTeam);
  const swapImpact = teamSwapImpact(fullCoverTeam, outgoing, snorlax);
  const impact = {
    mode: "complement" as const,
    allySize: fullCoverTeam.length,
    totalUncoveredBefore: 18 - swapImpact.coveredBefore,
    ...swapImpact,
  };
  const reasons = generateExplanations(snorlax, "complement", baseTeam, [], comp, impact);

  assert.ok(impact.lostCoverage.length > 0);
  assert.equal(reasons.some((r) => /mantém a cobertura completa/i.test(r)), false);
  assert.ok(reasons.some((r) => /Cobertura ofensiva cai de 18\/18/i.test(r)));
  assert.ok(reasons.length >= 3);
});
```

- [ ] **Step 2: Rodar o teste para confirmar que falha**

Run: `node --test src/features/engine/explain.test.ts`
Expected: FAIL na asserção `mantém a cobertura completa`.

- [ ] **Step 3: Atualizar `src/features/engine/explain.ts`**

Exportar `formatTypeList` (linha 53) e ajustar o bloco `mode === "complement"` (linhas 240-253):

```ts
export function formatTypeList(types: readonly PokemonType[], maxItems: number = 4): string {
  const labels = types.slice(0, maxItems).map((type) => getTypeName(type));
  const extra = types.length - labels.length;
  if (extra > 0) {
    return `${labels.join(", ")} e +${extra}`;
  }
  if (labels.length <= 1) return labels[0] ?? "";
  return `${labels.slice(0, -1).join(", ")} e ${labels[labels.length - 1]}`;
}
```

E nas linhas 240-253:

```ts
    // 1. Cobertura ofensiva real (somente tipos ainda não cobertos pelo time)
    if (impact.totalUncoveredBefore === 0 && impact.lostCoverage.length === 0) {
      reasons.push(
        `O time já cobre os 18 tipos ofensivamente; mantém a cobertura completa.`,
      );
    } else if (impact.newlyCovered.length > 0) {
      const plural = impact.newlyCovered.length > 1;
      reasons.push(
        `Cobre ${impact.newlyCovered.length} ${plural ? "novos tipos ausentes" : "novo tipo ausente"} no time: ${formatTypeList(impact.newlyCovered)} (${impact.coveredBefore}→${impact.coveredAfter}/18).`,
      );
    } else if (impact.lostCoverage.length > 0) {
      reasons.push(
        `Cobertura ofensiva cai de ${impact.coveredBefore}/18 para ${impact.coveredAfter}/18 ao abrir mão de ${formatTypeList(impact.lostCoverage)}.`,
      );
    } else {
      reasons.push(
        `Não amplia a cobertura ofensiva para os tipos ainda descobertos pelo time (${impact.coveredBefore}/18).`,
      );
    }
```

- [ ] **Step 4: Rodar os testes para confirmar que passam**

Run: `node --test src/features/engine/explain.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/features/engine/explain.ts src/features/engine/explain.test.ts; if ($?) { git commit -m "feat(engine): tratar cobertura perdida em generateExplanations" }
```

---

### Task 3: Módulo `swap.ts` (`evaluateTeamMembers` e `getSwapRecommendations`)

**Files:**
- Create: `src/features/engine/swap.ts`
- Test: `src/features/engine/swap.test.ts`

- [ ] **Step 1: Escrever a suíte de testes em `src/features/engine/swap.test.ts`**

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { getPokemonById, type Pokemon } from "../pokemon/pool.ts";
import { DEFAULT_WEIGHTS } from "./scoring.ts";
import { evaluateTeamMembers, getSwapRecommendations } from "./swap.ts";

function must(id: number): Pokemon {
  const pokemon = getPokemonById(id);
  if (!pokemon) throw new Error(`Pokémon ${id} fora do pool`);
  return pokemon;
}

const charizard = must(6);
const blastoise = must(9);
const caterpie = must(10); // Inseto, BST 195 — elo mais fraco óbvio
const pikachu = must(25);
const golem = must(76);
const snorlax = must(143);
const dragonite = must(149);
const mewtwo = must(150);
const tyranitar = must(248);

test("evaluateTeamMembers identifica o elo mais fraco no modo complementar preservando a ordem do time", () => {
  const team = [charizard, blastoise, caterpie, pikachu, golem, dragonite];
  const { members, weakestMemberId } = evaluateTeamMembers(team, [], "complement", DEFAULT_WEIGHTS);

  assert.equal(members.length, 6);
  assert.deepEqual(
    members.map((m) => m.pokemon.id),
    team.map((p) => p.id),
  );
  assert.equal(weakestMemberId, caterpie.id);
  assert.equal(members.filter((m) => m.isWeakest).length, 1);
  assert.equal(members[2]?.isWeakest, true);
});

test("evaluateTeamMembers identifica o elo mais fraco no modo oponente", () => {
  // Contra Charizard (Fogo/Voador), Caterpie (Inseto, BST 195, fraco 4x/2x a Fogo e Voador) é o pior membro
  const team = [blastoise, golem, pikachu, caterpie, snorlax, dragonite];
  const { weakestMemberId } = evaluateTeamMembers(team, [charizard], "opponent", DEFAULT_WEIGHTS);

  assert.equal(weakestMemberId, caterpie.id);
});

test("getSwapRecommendations exclui os 6 membros atuais (RN02) e calcula scoreDelta exato", () => {
  const team = [charizard, blastoise, caterpie, pikachu, golem, dragonite];
  const result = getSwapRecommendations(team, [], "complement", DEFAULT_WEIGHTS, { limit: 15 });

  assert.ok(result.outgoing);
  assert.equal(result.outgoing.pokemon.id, caterpie.id);
  assert.equal(result.ranking.length, 15);
  assert.equal(result.hasUpgrade, true);

  const teamIds = new Set(team.map((p) => p.id));
  for (const row of result.ranking) {
    assert.equal(teamIds.has(row.pokemon.id), false, `${row.pokemon.name} já está no time`);
    const expectedDelta = Math.round((row.score - result.outgoing.score) * 100) / 100;
    assert.equal(row.scoreDelta, expectedDelta);
    assert.equal(row.improvesTeam, row.score > result.outgoing.score);
    assert.ok(row.reasons.length >= 3, `${row.pokemon.name} ficou com menos de 3 justificativas`);
    assert.match(row.reasons[0], /Substituir CATERPIE/i);
  }
});

test("getSwapRecommendations respeita outgoingId manual e faz fallback para weakestMemberId se inválido", () => {
  const team = [charizard, blastoise, caterpie, pikachu, golem, dragonite];

  const manual = getSwapRecommendations(team, [], "complement", DEFAULT_WEIGHTS, {
    outgoingId: pikachu.id,
    limit: 5,
  });
  assert.ok(manual.outgoing);
  assert.equal(manual.outgoing.pokemon.id, pikachu.id);
  assert.equal(manual.weakestMemberId, caterpie.id);
  assert.match(manual.ranking[0]?.reasons[0] ?? "", /Substituir PIKACHU/i);

  const invalid = getSwapRecommendations(team, [], "complement", DEFAULT_WEIGHTS, {
    outgoingId: 999999,
    limit: 5,
  });
  assert.ok(invalid.outgoing);
  assert.equal(invalid.outgoing.pokemon.id, caterpie.id);
});

test("getSwapRecommendations aplica filtros de região e box", () => {
  const team = [charizard, blastoise, caterpie, pikachu, golem, dragonite];
  const result = getSwapRecommendations(team, [charizard], "opponent", DEFAULT_WEIGHTS, {
    regions: ["johto"],
    boxIds: [tyranitar.id, caterpie.id, snorlax.id],
    limit: 15,
  });

  // Só Tyranitar é de Johto, está na box e não está no time
  assert.deepEqual(
    result.ranking.map((r) => r.pokemon.id),
    [tyranitar.id],
  );
});

test("getSwapRecommendations sinaliza hasUpgrade = false quando nenhum candidato supera o membro atual", () => {
  // Time forte; tentando trocar Mewtwo com box contendo apenas Caterpie
  const team = [charizard, blastoise, pikachu, golem, dragonite, mewtwo];
  const result = getSwapRecommendations(team, [charizard], "opponent", DEFAULT_WEIGHTS, {
    outgoingId: golem.id,
    boxIds: [caterpie.id],
    limit: 15,
  });

  assert.equal(result.ranking.length, 1);
  assert.equal(result.ranking[0]?.pokemon.id, caterpie.id);
  assert.equal(result.hasUpgrade, false);
  assert.ok((result.ranking[0]?.scoreDelta ?? 0) < 0);
  assert.equal(result.ranking[0]?.improvesTeam, false);
  assert.match(result.ranking[0]?.reasons[0] ?? "", /reduz o score da vaga/i);
});

test("getSwapRecommendations é determinístico (RN12)", () => {
  const team = [charizard, blastoise, caterpie, pikachu, golem, dragonite];
  const a = getSwapRecommendations(team, [], "complement", DEFAULT_WEIGHTS);
  const b = getSwapRecommendations(team, [], "complement", DEFAULT_WEIGHTS);
  assert.deepEqual(a, b);
});
```

- [ ] **Step 2: Rodar o teste para confirmar que falha**

Run: `node --test src/features/engine/swap.test.ts`
Expected: FAIL porque `src/features/engine/swap.ts` ainda não existe.

- [ ] **Step 3: Implementar `src/features/engine/swap.ts`**

```ts
import { filterByRegions, type RegionId } from "../pokemon/generations.ts";
import { POKEMON_POOL, type Pokemon } from "../pokemon/pool.ts";
import { teamSwapImpact } from "./coverage.ts";
import {
  analyzeCandidateImpact,
  formatTypeList,
  generateExplanations,
  type CandidateImpact,
} from "./explain.ts";
import type { ScoredPokemon } from "./recommend.ts";
import {
  calculateComplementModeScores,
  calculateOpponentModeScores,
  DEFAULT_WEIGHTS,
  type Weights,
} from "./scoring.ts";
import { ALL_TYPES } from "./typeChart.ts";

export type ScoreComponents = {
  attack: number;
  defense: number;
  stats: number;
  redundancy: number;
  score: number;
};

export type TeamMemberEvaluation = {
  pokemon: Pokemon;
  slotIndex: number;
  score: number;
  components: ScoreComponents;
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
  weakestMemberId: number | null;
  outgoing: TeamMemberEvaluation | null;
  ranking: ScoredSwapCandidate[];
  hasUpgrade: boolean;
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function formatPts(value: number): string {
  return Math.abs(value).toFixed(1).replace(".", ",");
}

function scoreForMode(
  candidate: Pokemon,
  baseTeam: Pokemon[],
  opponentTeam: Pokemon[],
  mode: "complement" | "opponent",
  weights: Weights,
): ScoreComponents {
  return mode === "opponent"
    ? calculateOpponentModeScores(candidate, opponentTeam, baseTeam, weights)
    : calculateComplementModeScores(candidate, baseTeam, weights);
}

/**
 * Avalia cada membro do time em Leave-One-Out (contra os demais membros)
 * usando a mesma função de score do motor e identifica o elo mais fraco.
 */
export function evaluateTeamMembers(
  allyTeam: readonly Pokemon[],
  opponentTeam: Pokemon[],
  mode: "complement" | "opponent",
  weights: Weights = DEFAULT_WEIGHTS,
): { members: TeamMemberEvaluation[]; weakestMemberId: number | null } {
  if (allyTeam.length === 0) {
    return { members: [], weakestMemberId: null };
  }

  const raw = allyTeam.map((pokemon, slotIndex) => {
    const baseTeam = allyTeam.filter((member) => member.id !== pokemon.id);
    const components = scoreForMode(pokemon, baseTeam, opponentTeam, mode, weights);
    return {
      pokemon,
      slotIndex,
      score: components.score,
      components,
    };
  });

  // Elo mais fraco: menor score; desempate por menor BST e depois maior ID (espelho de RN09)
  let weakest = raw[0];
  for (let i = 1; i < raw.length; i++) {
    const current = raw[i];
    if (
      current.score < weakest.score ||
      (current.score === weakest.score && current.pokemon.bst < weakest.pokemon.bst) ||
      (current.score === weakest.score &&
        current.pokemon.bst === weakest.pokemon.bst &&
        current.pokemon.id > weakest.pokemon.id)
    ) {
      weakest = current;
    }
  }

  const weakestMemberId = weakest.pokemon.id;
  const members: TeamMemberEvaluation[] = raw.map((item) => ({
    ...item,
    isWeakest: item.pokemon.id === weakestMemberId,
  }));

  return { members, weakestMemberId };
}

function buildSwapHeadline(
  outgoing: TeamMemberEvaluation,
  candidateScore: number,
  scoreDelta: number,
): string {
  const outgoingName = outgoing.pokemon.name.toUpperCase();
  const before = outgoing.score.toFixed(1).replace(".", ",");
  const after = candidateScore.toFixed(1).replace(".", ",");

  if (scoreDelta > 0) {
    return `Substituir ${outgoingName} eleva o score da vaga em +${formatPts(scoreDelta)} pts (de ${before} para ${after}).`;
  }
  if (scoreDelta < 0) {
    return `Substituir ${outgoingName} reduz o score da vaga em -${formatPts(scoreDelta)} pts (de ${before} para ${after}).`;
  }
  return `Substituir ${outgoingName} mantém o mesmo score da vaga (${after} pts).`;
}

/**
 * Recomenda os melhores substitutos para um membro do time completo (6/6),
 * mantendo exclusão de todos os membros atuais (RN02) e determinismo (RN12).
 */
export function getSwapRecommendations(
  allyTeam: Pokemon[],
  opponentTeam: Pokemon[],
  mode: "complement" | "opponent" = "opponent",
  weights: Weights = DEFAULT_WEIGHTS,
  options: SwapRecommendationOptions = {},
): SwapRecommendationResult {
  const { outgoingId = null, limit = 15, regions = [], boxIds = null } = options;

  if (allyTeam.length === 0) {
    return {
      mode,
      members: [],
      weakestMemberId: null,
      outgoing: null,
      ranking: [],
      hasUpgrade: false,
    };
  }

  const { members, weakestMemberId } = evaluateTeamMembers(
    allyTeam,
    opponentTeam,
    mode,
    weights,
  );

  const outgoing =
    members.find((member) => member.pokemon.id === outgoingId) ??
    members.find((member) => member.pokemon.id === weakestMemberId) ??
    members[0];

  const baseTeam = allyTeam.filter((member) => member.id !== outgoing.pokemon.id);
  const excludedIds = new Set(allyTeam.map((member) => member.id));
  const allowedBox = boxIds === null ? null : new Set(boxIds);

  const candidatePool = filterByRegions(POKEMON_POOL, regions).filter(
    (pokemon) => !excludedIds.has(pokemon.id) && (allowedBox === null || allowedBox.has(pokemon.id)),
  );

  const scoredList = candidatePool.map((candidate) => {
    const components = scoreForMode(candidate, baseTeam, opponentTeam, mode, weights);
    return {
      pokemon: candidate,
      score: components.score,
      components,
    };
  });

  // Desempate RN09: maior score, maior BST, menor ID
  scoredList.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.pokemon.bst !== a.pokemon.bst) return b.pokemon.bst - a.pokemon.bst;
    return a.pokemon.id - b.pokemon.id;
  });

  const ranking: ScoredSwapCandidate[] = scoredList.slice(0, limit).map((item) => {
    const scoreDelta = round2(item.score - outgoing.score);
    const improvesTeam = item.score > outgoing.score;

    let impact: CandidateImpact;
    if (mode === "complement") {
      const swapImpact = teamSwapImpact(allyTeam, outgoing.pokemon, item.pokemon);
      impact = {
        mode: "complement",
        allySize: allyTeam.length,
        totalUncoveredBefore: ALL_TYPES.length - swapImpact.coveredBefore,
        ...swapImpact,
      };
    } else {
      impact = analyzeCandidateImpact(item.pokemon, "opponent", baseTeam, opponentTeam);
    }

    const baseReasons = generateExplanations(
      item.pokemon,
      mode,
      baseTeam,
      opponentTeam,
      item.components,
      impact,
    );

    const reasons: string[] = [buildSwapHeadline(outgoing, item.score, scoreDelta)];
    if (
      impact.mode === "complement" &&
      impact.lostCoverage.length > 0 &&
      impact.newlyCovered.length > 0
    ) {
      reasons.push(
        `Atenção: ao tirar ${outgoing.pokemon.name.toUpperCase()}, o time perde cobertura ofensiva contra ${formatTypeList(impact.lostCoverage)}.`,
      );
    }
    reasons.push(...baseReasons);

    return {
      ...item,
      impact,
      reasons,
      scoreDelta,
      improvesTeam,
    };
  });

  return {
    mode,
    members,
    weakestMemberId,
    outgoing,
    ranking,
    hasUpgrade: ranking.length > 0 && ranking[0].scoreDelta > 0,
  };
}
```

- [ ] **Step 4: Rodar os testes para confirmar que passam**

Run: `node --test src/features/engine/swap.test.ts`
Expected: PASS (todos os testes de `swap.test.ts` passando).

- [ ] **Step 5: Commit**

```powershell
git add src/features/engine/swap.ts src/features/engine/swap.test.ts; if ($?) { git commit -m "feat(engine): implementar diagnóstico e sugestão de substituição 6/6" }
```

---

### Task 4: `ScoreDeltaBadge` e cobertura perdida em `candidate-impact-badges.tsx`

**Files:**
- Modify: `src/components/candidate-impact-badges.tsx:42-217`

- [ ] **Step 1: Atualizar `src/components/candidate-impact-badges.tsx`**

1. Adicionar `ScoreDeltaBadge` exportado (sempre cor + símbolo + texto):

```tsx
export function ScoreDeltaBadge({
  delta,
  className,
}: {
  delta: number;
  className?: string;
}) {
  const formatted = Math.abs(delta).toFixed(1).replace(".", ",");
  const tone: ImpactBadgeTone = delta > 0 ? "green" : delta < 0 ? "red" : "neutral";
  const label =
    delta > 0 ? `▲ +${formatted} PTS` : delta < 0 ? `▼ -${formatted} PTS` : "= 0,0 PTS";

  return (
    <span
      data-slot="score-delta-badge"
      className={cn(
        "v3-font-mono inline-flex items-center gap-1 rounded-none border-2 px-1.5 py-0.5 text-[0.75rem] leading-tight font-bold uppercase tabular-nums",
        TONE_CLASSES[tone],
        className,
      )}
    >
      {label}
    </span>
  );
}
```

2. Atualizar o bloco `complement` de `CandidateImpactBadges` para tratar `impact.lostCoverage`:

```tsx
  const hasLost = impact.lostCoverage.length > 0;
  const coverageTone: ImpactBadgeTone =
    impact.totalUncoveredBefore === 0 && !hasLost
      ? "green"
      : impact.newlyCovered.length > 0
        ? impact.coveredAfter >= impact.coveredBefore
          ? "green"
          : "neutral"
        : hasLost
          ? "red"
          : "neutral";

  const coverageLabel =
    impact.totalUncoveredBefore === 0 && !hasLost
      ? "✓ 18/18 COBERTOS"
      : impact.newlyCovered.length > 0
        ? `▲ +${impact.newlyCovered.length} ${pluralize(impact.newlyCovered.length, "COBERTO", "COBERTOS")} (${impact.coveredBefore}→${impact.coveredAfter}/18)`
        : hasLost
          ? `▼ -${impact.lostCoverage.length} ${pluralize(impact.lostCoverage.length, "COBERTURA", "COBERTURAS")} (${impact.coveredBefore}→${impact.coveredAfter}/18)`
          : `= 0 NOVOS (${impact.coveredBefore}/18)`;

  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      <ImpactPill tone={coverageTone}>{coverageLabel}</ImpactPill>

      {impact.newlyCovered.length > 0 && hasLost && (
        <ImpactPill tone="red">
          ▼ -{impact.lostCoverage.length}{" "}
          {pluralize(impact.lostCoverage.length, "PERDIDO", "PERDIDOS")}
        </ImpactPill>
      )}
```

3. Atualizar `CandidateImpactDetails` (modo `complement`) para exibir `lostCoverage`:

```tsx
  const showAdded = impact.allySize > 0 && impact.addedWeaknesses.length > 0;
  const showLost = impact.lostCoverage.length > 0;
  const hasAnyDetail =
    impact.newlyCovered.length > 0 ||
    showLost ||
    impact.resolvedWeaknesses.length > 0 ||
    impact.resistedWeaknesses.length > 0 ||
    showAdded;
```

E dentro do container `v3-cream-2/55`:

```tsx
      {showLost && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="v3-font-pixel text-[0.75rem] font-bold tracking-[0.06em] uppercase text-v3-red">
            ▼ PERDE COBERTURA:
          </span>
          {impact.lostCoverage.map((type) => (
            <TypeChip key={type} type={type} />
          ))}
        </div>
      )}
```

- [ ] **Step 2: Verificar compilação e lint**

Run: `npm run typecheck; if ($?) { npm run lint }`
Expected: PASS sem erros.

- [ ] **Step 3: Commit**

```powershell
git add src/components/candidate-impact-badges.tsx; if ($?) { git commit -m "feat(ui): adicionar ScoreDeltaBadge e cobertura perdida nos selos de impacto" }
```

---

### Task 5: Componente `SwapMemberSelector` (`DIAGNÓSTICO · QUEM SAI?`)

**Files:**
- Create: `src/components/swap-member-selector.tsx`

- [ ] **Step 1: Criar `src/components/swap-member-selector.tsx`**

```tsx
"use client";

import Image from "@/components/accessible-image";
import { TypeChip } from "@/components/ui/8bit/type-chip";
import { V3Panel } from "@/components/ui/8bit/v3-panel";
import type { TeamMemberEvaluation } from "@/features/engine/swap";
import { playRetroSelectSound } from "@/features/audio/sound-effects";

type SwapMemberSelectorProps = {
  members: readonly TeamMemberEvaluation[];
  selectedOutgoingId: number;
  onSelectOutgoing: (pokemonId: number) => void;
  hasUpgrade: boolean;
  bestDelta: number | null;
};

export function SwapMemberSelector({
  members,
  selectedOutgoingId,
  onSelectOutgoing,
  hasUpgrade,
  bestDelta,
}: SwapMemberSelectorProps) {
  const selected =
    members.find((member) => member.pokemon.id === selectedOutgoingId) ?? members[0];

  if (!selected) return null;

  const selectedScore = selected.score.toFixed(1).replace(".", ",");
  const formattedDelta =
    bestDelta !== null ? Math.abs(bestDelta).toFixed(1).replace(".", ",") : null;

  return (
    <V3Panel
      data-slot="swap-member-selector"
      tone="cream"
      headerTone="gold"
      headerTitle="DIAGNÓSTICO · QUEM SAI?"
      headerRight={
        <span className="v3-font-mono text-[0.75rem] font-bold uppercase text-v3-ink">
          TIME 6/6
        </span>
      }
    >
      <div className="flex flex-col gap-3 p-3.5">
        <p className="v3-caption text-[0.8125rem] text-v3-ink-2">
          Selecione qual membro deseja simular substituir. O SAD destaca automaticamente o elo mais fraco pelos critérios atuais.
        </p>

        <div
          role="radiogroup"
          aria-label="Escolher membro do time para substituir"
          className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9.5rem),1fr))] gap-2.5"
        >
          {members.map((member) => {
            const isSelected = member.pokemon.id === selected.pokemon.id;
            const scoreLabel = member.score.toFixed(1).replace(".", ",");

            return (
              <button
                key={member.pokemon.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => {
                  playRetroSelectSound();
                  onSelectOutgoing(member.pokemon.id);
                }}
                className={`relative flex cursor-pointer flex-col items-center gap-1 rounded-none border-2 p-2.5 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-v3-ink ${
                  isSelected
                    ? "border-v3-red bg-v3-red-soft/45 ring-2 ring-v3-red"
                    : "border-v3-ink bg-white hover:bg-v3-cream-2/50"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="v3-font-mono text-[0.75rem] font-semibold text-v3-ink-2">
                    #{member.slotIndex + 1}
                  </span>

                  {isSelected ? (
                    <span className="v3-font-pixel rounded-none border-2 border-v3-ink bg-v3-red px-1.5 py-0.5 text-[0.75rem] leading-none font-bold uppercase text-white">
                      ▼ SAI
                    </span>
                  ) : member.isWeakest ? (
                    <span className="v3-font-pixel rounded-none border-2 border-v3-ink bg-v3-gold px-1.5 py-0.5 text-[0.75rem] leading-none font-bold uppercase text-v3-ink">
                      ELO + FRACO
                    </span>
                  ) : null}
                </div>

                <div className="my-0.5 flex size-12 items-center justify-center">
                  <Image
                    src={member.pokemon.sprite}
                    alt=""
                    width={48}
                    height={48}
                    unoptimized
                    className="pixelated size-12 object-contain"
                  />
                </div>

                <span className="v3-font-pixel w-full text-[0.9375rem] leading-tight font-bold capitalize text-v3-ink [overflow-wrap:anywhere]">
                  {member.pokemon.name}
                </span>

                <div className="flex flex-wrap justify-center gap-1">
                  {member.pokemon.types.map((type) => (
                    <TypeChip key={type} type={type} />
                  ))}
                </div>

                <span className="v3-font-mono mt-0.5 text-[0.75rem] font-bold tabular-nums text-v3-ink">
                  {scoreLabel} pts
                </span>

                {isSelected && member.isWeakest && (
                  <span className="v3-font-pixel text-[0.75rem] font-bold uppercase text-v3-ink-2">
                    ★ ELO + FRACO
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div
          className={`rounded-none border-2 border-v3-ink px-3 py-2 text-[0.8125rem] ${
            hasUpgrade
              ? "bg-white text-v3-ink"
              : "bg-v3-cream-2/70 text-v3-ink"
          }`}
        >
          {hasUpgrade && formattedDelta !== null ? (
            <p className="v3-body leading-snug">
              <span className="v3-font-pixel font-bold text-v3-green">▲ UPGRADE DISPONÍVEL:</span>{" "}
              Substituir <strong className="capitalize">{selected.pokemon.name}</strong> ({selectedScore} pts) pode elevar esta vaga em até{" "}
              <strong className="text-v3-green">+{formattedDelta} pts</strong>.
            </p>
          ) : (
            <p className="v3-body leading-snug">
              <span className="v3-font-pixel font-bold text-v3-blue">✓ VAGA SÓLIDA:</span>{" "}
              <strong className="capitalize">{selected.pokemon.name}</strong> ({selectedScore} pts) já é difícil de superar nesta vaga com os filtros atuais.
            </p>
          )}
        </div>
      </div>
    </V3Panel>
  );
}
```

- [ ] **Step 2: Verificar compilação e lint**

Run: `npm run typecheck; if ($?) { npm run lint }`
Expected: PASS.

- [ ] **Step 3: Commit**

```powershell
git add src/components/swap-member-selector.tsx; if ($?) { git commit -m "feat(ui): criar componente SwapMemberSelector para diagnóstico 6/6" }
```

---

### Task 6: Integrar Substituição 6/6 no Desktop (`recommendation-view.tsx`)

**Files:**
- Modify: `src/components/recommendation-view.tsx:1-38,105-230,450-760`

- [ ] **Step 1: Atualizar imports e props em `src/components/recommendation-view.tsx`**

Adicionar `ArrowLeftRight` do `lucide-react`, `ScoreDeltaBadge` de `@/components/candidate-impact-badges`, `SwapMemberSelector` de `@/components/swap-member-selector`, e `getSwapRecommendations, type ScoredSwapCandidate, type SwapRecommendationResult` de `@/features/engine/swap`.

Adicionar `onReplacePokemonInAlly: (outgoingId: number, incoming: Pokemon) => void;` a `RecommendationViewProps`.

- [ ] **Step 2: Computar `swapResult` quando `allyTeam.length === 6` e controlar `selectedOutgoingId`**

Dentro de `RecommendationView`:
- `const isSwapMode = allyTeam.length >= PARTY_SIZE;`
- `const [selectedOutgoingId, setSelectedOutgoingId] = useState<number | null>(null);`
- Incluir `isSwapMode` e `selectedOutgoingId` na `requestKey`.
- Atualizar o estado `snapshot` para guardar `{ key: string; standard: RecommendationResult | null; swap: SwapRecommendationResult | null }`.
- Dentro do `useEffect`:
  ```ts
  if (isSwapMode) {
    setSnapshot({
      key: requestKey,
      standard: null,
      swap: getSwapRecommendations(allyTeam, opponentTeam, mode, normalizedWeights, {
        outgoingId: selectedOutgoingId,
        limit: 15,
        regions,
        boxIds: useBox ? boxIds : null,
      }),
    });
  } else {
    setSnapshot({
      key: requestKey,
      standard: getRecommendations(
        allyTeam,
        opponentTeam,
        mode,
        normalizedWeights,
        15,
        regions,
        useBox ? boxIds : null,
      ),
      swap: null,
    });
  }
  ```
- Derivar `const ranking: readonly (ScoredPokemon | ScoredSwapCandidate)[] = isSwapMode ? (swapResult?.ranking ?? []) : (standardResult?.ranking ?? []);` e `const activeOutgoing = swapResult?.outgoing ?? null;`.
- Atualizar o texto `aria-live="polite"` para anunciar o membro selecionado para saída quando `isSwapMode && activeOutgoing`.

- [ ] **Step 3: Renderizar `SwapMemberSelector`, `ScoreDeltaBadge` e botão `⇄ TROCAR`**

- Na área superior direita (onde hoje renderiza `PROPOSTA DE TIME`):
  - Se `isSwapMode && (mode !== "opponent" || opponentTeam.length > 0) && swapResult?.outgoing`:
    renderizar `<SwapMemberSelector members={swapResult.members} selectedOutgoingId={swapResult.outgoing.pokemon.id} onSelectOutgoing={setSelectedOutgoingId} hasUpgrade={swapResult.hasUpgrade} bestDelta={swapResult.ranking[0]?.scoreDelta ?? null} />`.
  - Caso contrário, manter a renderização existente de `PROPOSTA DE TIME`.
- No cabeçalho da lista de ranking:
  - Quando `isSwapMode && activeOutgoing`, exibir subtítulo `"Substitutos para ${activeOutgoing.pokemon.name}"` ao lado de `"15 melhores"`.
- Em cada card do ranking:
  - Quando `"scoreDelta" in item`: renderizar `<ScoreDeltaBadge delta={item.scoreDelta} />` junto aos tipos/badges.
  - No bloco de ações:
    - Se `allyTeam.length < 6`: manter o botão `+ ESCOLHER` atual.
    - Se `isSwapMode && activeOutgoing`: renderizar:
      ```tsx
      <Button
        type="button"
        v3Tone="blue"
        size="sm"
        onClick={() => {
          playRetroConfirmSound();
          onReplacePokemonInAlly(activeOutgoing.pokemon.id, item.pokemon);
          setSelectedOutgoingId(null);
        }}
        aria-label={`Substituir ${activeOutgoing.pokemon.name} por ${item.pokemon.name}`}
      >
        <ArrowLeftRight className="size-3.5" aria-hidden="true" />
        <span>TROCAR</span>
      </Button>
      ```

- [ ] **Step 4: Verificar compilação (após conectar props na Task 8) — aqui já passar `onReplacePokemonInAlly` como opcional ou seguir imediatamente para Tasks 7 e 8 antes do commit final de UI**

Observação: para manter cada commit compilando verde em `npm run typecheck`, defina `onReplacePokemonInAlly?: (outgoingId: number, incoming: Pokemon) => void;` na Task 6 e torne-a obrigatória após a Task 8 (ou conecte em `pokesad-app.tsx` já na Task 8).

Run: `npm run typecheck; if ($?) { npm run lint }`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/components/recommendation-view.tsx; if ($?) { git commit -m "feat(ui): integrar modo de substituição 6/6 no Desktop" }
```

---

### Task 7: Integrar Substituição 6/6 no Mobile (`mobile-recommendations.tsx`)

**Files:**
- Modify: `src/components/mobile/mobile-recommendations.tsx:1-386`

- [ ] **Step 1: Atualizar `src/components/mobile/mobile-recommendations.tsx`**

1. Importar `ArrowLeftRight` de `lucide-react`, `ScoreDeltaBadge` de `@/components/candidate-impact-badges`, `SwapMemberSelector` de `@/components/swap-member-selector`, e `getSwapRecommendations, type ScoredSwapCandidate` de `@/features/engine/swap`.
2. Adicionar `onReplacePokemonInAlly?: (outgoingId: number, incoming: Pokemon) => void;` em `MobileRecommendationsProps`.
3. Adicionar `const [selectedOutgoingId, setSelectedOutgoingId] = useState<number | null>(null);`.
4. Quando `isTeamFull` (`allyTeam.length >= 6`):
   - Calcular `swapResult = getSwapRecommendations(allyTeam, opponentTeam, mode, normalizedWeights, { outgoingId: selectedOutgoingId, limit: 15, regions, boxIds: useBox ? boxIds : null })`.
   - Renderizar `<SwapMemberSelector ... />` acima da lista de cards quando `mode !== "opponent" || opponentTeam.length > 0`.
   - Atualizar o subtítulo da tela para `Substituir ${activeOutgoing.pokemon.name} no time completo (6/6).`.
   - No card `#1` e nos cards `#2..#15`:
     - Mostrar `<ScoreDeltaBadge delta={candidate.scoreDelta} />`;
     - Trocar o botão desabilitado `"TIME COMPLETO (6/6)"` pelo botão ativo `⇄ TROCAR ${activeOutgoing.pokemon.name.toUpperCase()}` (no `#1`) e botão ícone `⇄` com `aria-label="Substituir ${activeOutgoing.pokemon.name} por ${candidate.pokemon.name}"` (nos `#2..#15`), chamando `onReplacePokemonInAlly?.(activeOutgoing.pokemon.id, candidate.pokemon)` e `setSelectedOutgoingId(null)`.

- [ ] **Step 2: Verificar compilação e lint**

Run: `npm run typecheck; if ($?) { npm run lint }`
Expected: PASS.

- [ ] **Step 3: Commit**

```powershell
git add src/components/mobile/mobile-recommendations.tsx; if ($?) { git commit -m "feat(mobile): integrar modo de substituição 6/6 nas recomendações mobile" }
```

---

### Task 8: Conectar `onReplacePokemonInAlly`, Arena 6/6 e Documentação (`AGENTS.md`)

**Files:**
- Modify: `src/components/pokesad-app.tsx:443-467`
- Modify: `src/components/mobile/mobile-pokesad-app.tsx:214-245`
- Modify: `src/components/team-builder-arena.tsx:281-289`
- Modify: `AGENTS.md:58-98`

- [ ] **Step 1: Conectar `onReplacePokemonInAlly` em `src/components/pokesad-app.tsx`**

Passar `onReplacePokemonInAlly` para `<RecommendationView />`:

```tsx
              onReplacePokemonInAlly={(outgoingId, incoming) => {
                const outgoing = battleSetup.team.find((p) => p.id === outgoingId);
                if (!outgoing) return;
                if (battleSetup.team.some((p) => p.id === incoming.id)) {
                  toast.error(`${incoming.name} já faz parte do time.`);
                  return;
                }
                setBattleSetup((prev) => ({
                  ...prev,
                  team: prev.team.map((p) => (p.id === outgoingId ? incoming : p)),
                }));
                toast.success(`${outgoing.name} substituído por ${incoming.name}.`);
              }}
```

- [ ] **Step 2: Conectar `onReplacePokemonInAlly` em `src/components/mobile/mobile-pokesad-app.tsx`**

Passar `onReplacePokemonInAlly` para `<MobileRecommendations />`:

```tsx
            onReplacePokemonInAlly={(outgoingId, incoming) => {
              const outgoing = battleSetup.team.find((p) => p.id === outgoingId);
              if (!outgoing) return;
              if (battleSetup.team.some((p) => p.id === incoming.id)) {
                toast.error(`${incoming.name} já faz parte do time.`);
                return;
              }
              setBattleSetup((prev) => ({
                ...prev,
                team: prev.team.map((p) => (p.id === outgoingId ? incoming : p)),
              }));
              toast.success(`${outgoing.name} substituído por ${incoming.name}.`);
            }}
```

- [ ] **Step 3: Ajustar texto de resumo 6/6 em `src/components/team-builder-arena.tsx`**

Nas linhas 281-289 de `src/components/team-builder-arena.tsx`:

```tsx
  const summaryText =
    mode === "opponent"
      ? opponentTeam.length === 0
        ? "Adicione pelo menos 1 Pokémon na equipe inimiga para avançar."
        : `Análise contra ${opponentTeam.length} oponente(s) configurada.`
      : allyTeam.length === 0
        ? "Adicione pelo menos 1 Pokémon no seu time para avançar."
        : allyTeam.length >= maxSlots
          ? "Time completo (6/6): analisar substituições recomendadas."
          : `Recomendação para completar o time de ${allyTeam.length} Pokémon até 6.`;
```

- [ ] **Step 4: Atualizar `AGENTS.md` com `swap.ts` e `RN15`**

Na seção `Estrutura de pastas` (`src/features/engine/`):
```text
      swap.ts               diagnóstico 6/6 (elo mais fraco) e sugestão de substituição
```

Na seção `Regras de negócio`:
```markdown
- **RN15** Com o time aliado completo (6 Pokémon), o motor avalia cada membro em Leave-One-Out sobre os outros 5 usando a mesma fórmula do modo ativo e pesos atuais, aponta automaticamente o elo mais fraco (menor score; desempate: menor BST, depois maior ID) e permite ao usuário escolher qualquer membro para simular trocas 1-por-1. Os 6 membros atuais ficam excluídos do ranking de substitutos (`RN02`), e cada sugestão informa o delta de score e o impacto real 6-vs-6 (incluindo cobertura perdida).
```

- [ ] **Step 5: Rodar a verificação completa do projeto**

Run:
```powershell
npm test; if ($?) { npm run lint }; if ($?) { npm run typecheck }; if ($?) { npm run build:ci }
```
Expected: todos os 4 checks (`test`, `lint`, `typecheck`, `build:ci`) passando com exit code 0.

- [ ] **Step 6: Commit**

```powershell
git add src/components/pokesad-app.tsx src/components/mobile/mobile-pokesad-app.tsx src/components/team-builder-arena.tsx AGENTS.md; if ($?) { git commit -m "feat: conectar substituição 6/6 no app e documentar RN15" }
```
