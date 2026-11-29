import { speciesEvolves } from "../pokemon/evolutions.ts";
import { filterByRegions, type RegionId } from "../pokemon/generations.ts";
import { POKEMON_POOL, type Pokemon } from "../pokemon/pool.ts";
import {
  type Weights,
  DEFAULT_WEIGHTS,
  calculateOpponentModeScores,
  calculateComplementModeScores,
} from "./scoring.ts";
import {
  analyzeCandidateImpact,
  generateExplanations,
  type CandidateImpact,
} from "./explain.ts";

export { type CandidateImpact } from "./explain.ts";

export type ScoredPokemon = {
  pokemon: Pokemon;
  score: number;
  components: {
    attack: number;
    defense: number;
    stats: number;
    redundancy: number;
    score: number;
  };
  impact: CandidateImpact;
  reasons: string[];
};

export type RecommendationResult = {
  mode: "complement" | "opponent";
  ranking: ScoredPokemon[];
  fullTeamPreview?: Pokemon[];
};

function candidates(
  excluded: ReadonlySet<number>,
  regions: readonly RegionId[],
  boxIds: readonly number[] | null,
  allowIds: readonly number[] | null,
  withoutEvolutions: boolean,
): Pokemon[] {
  const allowed = boxIds === null ? null : new Set(boxIds);
  const journey = allowIds === null ? null : new Set(allowIds);
  return filterByRegions(POKEMON_POOL, regions).filter(
    (pokemon) =>
      !excluded.has(pokemon.id) &&
      (allowed === null || allowed.has(pokemon.id)) &&
      (journey === null || journey.has(pokemon.id)) &&
      (!withoutEvolutions || !speciesEvolves(pokemon.id)),
  );
}

export function getRecommendations(
  allyTeam: Pokemon[],
  opponentTeam: Pokemon[],
  mode: "complement" | "opponent" = "opponent",
  weights: Weights = DEFAULT_WEIGHTS,
  limit: number = 15,
  regions: readonly RegionId[] = [],
  boxIds: readonly number[] | null = null,
  allowIds: readonly number[] | null = null,
  withoutEvolutions = false,
): RecommendationResult {
  const excludedIds = new Set(allyTeam.map((p) => p.id));
  const candidatePool = candidates(excludedIds, regions, boxIds, allowIds, withoutEvolutions);

  const scoredList = candidatePool.map((candidate) => {
    const components =
      mode === "opponent"
        ? calculateOpponentModeScores(candidate, opponentTeam, allyTeam, weights)
        : calculateComplementModeScores(candidate, allyTeam, weights);

    return {
      pokemon: candidate,
      score: components.score,
      components,
    };
  });

  // Desempate: score, BST, número da Pokédex.
  scoredList.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.pokemon.bst !== a.pokemon.bst) return b.pokemon.bst - a.pokemon.bst;
    return a.pokemon.id - b.pokemon.id;
  });

  // RN10: impacto detalhado e texto só de quem entra no ranking.
  const ranking: ScoredPokemon[] = scoredList.slice(0, limit).map((item) => {
    const impact = analyzeCandidateImpact(item.pokemon, mode, allyTeam, opponentTeam);
    return {
      ...item,
      impact,
      reasons: generateExplanations(
        item.pokemon,
        mode,
        allyTeam,
        opponentTeam,
        item.components,
        impact,
      ),
    };
  });

  // Full 6-team greedy completion
  let fullTeamPreview: Pokemon[] | undefined;
  if (allyTeam.length < 6) {
    const currentTeam = [...allyTeam];
    while (currentTeam.length < 6) {
      const currentExcluded = new Set(currentTeam.map((p) => p.id));
      const nextPool = candidates(
        currentExcluded,
        regions,
        boxIds,
        allowIds,
        withoutEvolutions,
      );

      if (nextPool.length === 0) break;

      let bestPick: Pokemon = nextPool[0];
      let bestScore = -Infinity;

      for (const cand of nextPool) {
        const comp =
          mode === "opponent"
            ? calculateOpponentModeScores(cand, opponentTeam, currentTeam, weights)
            : calculateComplementModeScores(cand, currentTeam, weights);

        if (
          comp.score > bestScore ||
          (comp.score === bestScore && cand.bst > bestPick.bst) ||
          (comp.score === bestScore && cand.bst === bestPick.bst && cand.id < bestPick.id)
        ) {
          bestScore = comp.score;
          bestPick = cand;
        }
      }

      currentTeam.push(bestPick);
    }
    fullTeamPreview = currentTeam;
  }

  return {
    mode,
    ranking,
    fullTeamPreview,
  };
}
