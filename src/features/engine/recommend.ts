import { filterByRegions, type RegionId } from "@/features/pokemon/generations";
import { POKEMON_POOL, type Pokemon } from "@/features/pokemon/pool";
import {
  type Weights,
  DEFAULT_WEIGHTS,
  calculateOpponentModeScores,
  calculateComplementModeScores,
} from "./scoring";
import { generateExplanations } from "./explain";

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
  reasons: string[];
};

export type RecommendationResult = {
  mode: "complement" | "opponent";
  ranking: ScoredPokemon[];
  fullTeamPreview?: Pokemon[];
};

export function getRecommendations(
  allyTeam: Pokemon[],
  opponentTeam: Pokemon[],
  mode: "complement" | "opponent" = "opponent",
  weights: Weights = DEFAULT_WEIGHTS,
  limit: number = 5,
  regions: readonly RegionId[] = [],
): RecommendationResult {
  const excludedIds = new Set(allyTeam.map((p) => p.id));
  const candidatePool = filterByRegions(POKEMON_POOL, regions).filter(
    (p) => !excludedIds.has(p.id),
  );

  const scoredList: ScoredPokemon[] = candidatePool.map((candidate) => {
    const components =
      mode === "opponent"
        ? calculateOpponentModeScores(candidate, opponentTeam, allyTeam, weights)
        : calculateComplementModeScores(candidate, allyTeam, weights);

    const reasons = generateExplanations(
      candidate,
      mode,
      allyTeam,
      opponentTeam,
      components
    );

    return {
      pokemon: candidate,
      score: components.score,
      components,
      reasons,
    };
  });

  // Sorting: Score (desc) -> BST (desc) -> ID (asc)
  scoredList.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.pokemon.bst !== a.pokemon.bst) return b.pokemon.bst - a.pokemon.bst;
    return a.pokemon.id - b.pokemon.id;
  });

  const ranking = scoredList.slice(0, limit);

  // Full 6-team greedy completion
  let fullTeamPreview: Pokemon[] | undefined;
  if (allyTeam.length < 6) {
    const currentTeam = [...allyTeam];
    while (currentTeam.length < 6) {
      const currentExcluded = new Set(currentTeam.map((p) => p.id));
      const nextPool = filterByRegions(POKEMON_POOL, regions).filter(
        (p) => !currentExcluded.has(p.id),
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
