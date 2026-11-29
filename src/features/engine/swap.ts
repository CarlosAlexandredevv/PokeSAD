import { speciesEvolves } from "../pokemon/evolutions.ts";
import { filterByRegions, type RegionId } from "../pokemon/generations.ts";
import { POKEMON_POOL, type Pokemon } from "../pokemon/pool.ts";
import { teamSwapImpact } from "./coverage.ts";
import {
  analyzeCandidateImpact,
  formatTypeList,
  generateExplanations,
  type CandidateImpact,
  type ComplementImpact,
} from "./explain.ts";
import { type ScoredPokemon } from "./recommend.ts";
import {
  DEFAULT_WEIGHTS,
  calculateComplementModeScores,
  calculateOpponentModeScores,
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
  allowIds?: readonly number[] | null;
  withoutEvolutions?: boolean;
};

export type SwapRecommendationResult = {
  mode: "complement" | "opponent";
  members: TeamMemberEvaluation[];
  weakestMemberId: number | null;
  outgoing: TeamMemberEvaluation | null;
  ranking: ScoredSwapCandidate[];
  hasUpgrade: boolean;
};

function formatPts(value: number): string {
  return Math.abs(value).toFixed(1).replace(".", ",");
}

function buildSwapHeadline(
  outgoingName: string,
  before: string,
  after: string,
  scoreDelta: number,
): string {
  const displayDelta = Math.round(scoreDelta * 10) / 10 || 0;
  if (displayDelta > 0) {
    return `Substituir ${outgoingName} eleva o score da vaga em +${formatPts(displayDelta)} pts (de ${before} para ${after}).`;
  }
  if (displayDelta < 0) {
    return `Substituir ${outgoingName} reduz o score da vaga em -${formatPts(displayDelta)} pts (de ${before} para ${after}).`;
  }
  if (scoreDelta > 0) {
    return `Substituir ${outgoingName} eleva ligeiramente o score da vaga (de ${before} para ${after} pts).`;
  }
  if (scoreDelta < 0) {
    return `Substituir ${outgoingName} reduz ligeiramente o score da vaga (de ${before} para ${after} pts).`;
  }
  return `Substituir ${outgoingName} mantém o mesmo score da vaga (${after} pts).`;
}

function scoreMember(
  pokemon: Pokemon,
  baseTeam: Pokemon[],
  opponentTeam: Pokemon[],
  mode: "complement" | "opponent",
  weights: Weights,
): ScoreComponents {
  return mode === "opponent"
    ? calculateOpponentModeScores(pokemon, opponentTeam, baseTeam, weights)
    : calculateComplementModeScores(pokemon, baseTeam, weights);
}

export function evaluateTeamMembers(
  allyTeam: Pokemon[],
  opponentTeam: Pokemon[],
  mode: "complement" | "opponent",
  weights: Weights = DEFAULT_WEIGHTS,
): { members: TeamMemberEvaluation[]; weakestMemberId: number | null } {
  if (allyTeam.length === 0) {
    return { members: [], weakestMemberId: null };
  }

  const rawMembers = allyTeam.map((pokemon, slotIndex) => {
    const baseTeam = allyTeam.filter((member) => member.id !== pokemon.id);
    const components = scoreMember(pokemon, baseTeam, opponentTeam, mode, weights);
    return {
      pokemon,
      slotIndex,
      score: components.score,
      components,
    };
  });

  // Desempate espelho da RN09: menor score, menor BST, maior ID.
  const weakest = [...rawMembers].sort((a, b) => {
    if (a.score !== b.score) return a.score - b.score;
    if (a.pokemon.bst !== b.pokemon.bst) return a.pokemon.bst - b.pokemon.bst;
    return b.pokemon.id - a.pokemon.id;
  })[0];

  const members: TeamMemberEvaluation[] = rawMembers.map((member) => ({
    ...member,
    isWeakest: member.slotIndex === weakest.slotIndex,
  }));

  return {
    members,
    weakestMemberId: weakest.pokemon.id,
  };
}

export function getSwapRecommendations(
  allyTeam: Pokemon[],
  opponentTeam: Pokemon[],
  mode: "complement" | "opponent" = "opponent",
  weights: Weights = DEFAULT_WEIGHTS,
  options: SwapRecommendationOptions = {},
): SwapRecommendationResult {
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

  const {
    outgoingId = null,
    limit = 15,
    regions = [],
    boxIds = null,
    allowIds = null,
    withoutEvolutions = false,
  } = options;

  const { members, weakestMemberId } = evaluateTeamMembers(
    allyTeam,
    opponentTeam,
    mode,
    weights,
  );

  const outgoing =
    (outgoingId !== null
      ? members.find((member) => member.pokemon.id === outgoingId)
      : undefined) ??
    members.find((member) => member.pokemon.id === weakestMemberId) ??
    members[0];

  const baseTeam = allyTeam.filter((member) => member.id !== outgoing.pokemon.id);
  const excludedIds = new Set(allyTeam.map((member) => member.id));
  const allowedIds = boxIds === null ? null : new Set(boxIds);
  const journeyIds = allowIds === null ? null : new Set(allowIds);

  const candidatePool = filterByRegions(POKEMON_POOL, regions).filter(
    (pokemon) =>
      !excludedIds.has(pokemon.id) &&
      (allowedIds === null || allowedIds.has(pokemon.id)) &&
      (journeyIds === null || journeyIds.has(pokemon.id)) &&
      (!withoutEvolutions || !speciesEvolves(pokemon.id)),
  );

  const scoredCandidates = candidatePool.map((candidate) => {
    const components = scoreMember(candidate, baseTeam, opponentTeam, mode, weights);
    return {
      pokemon: candidate,
      score: components.score,
      components,
    };
  });

  // RN09: maior score, maior BST, menor ID.
  scoredCandidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.pokemon.bst !== a.pokemon.bst) return b.pokemon.bst - a.pokemon.bst;
    return a.pokemon.id - b.pokemon.id;
  });

  const outgoingName = outgoing.pokemon.name.toUpperCase();
  const before = formatPts(outgoing.score);

  const ranking: ScoredSwapCandidate[] = scoredCandidates.slice(0, limit).map((item) => {
    const rawDelta = Math.round((item.score - outgoing.score) * 100) / 100;
    const scoreDelta = rawDelta === 0 ? 0 : rawDelta;
    const improvesTeam = item.score > outgoing.score;

    let impact: CandidateImpact;
    if (mode === "complement") {
      const swapImpact = teamSwapImpact(allyTeam, outgoing.pokemon, item.pokemon);
      const complementImpact: ComplementImpact = {
        mode: "complement",
        allySize: allyTeam.length,
        totalUncoveredBefore: ALL_TYPES.length - swapImpact.coveredBefore,
        ...swapImpact,
      };
      impact = complementImpact;
    } else {
      impact = analyzeCandidateImpact(item.pokemon, "opponent", baseTeam, opponentTeam);
    }

    const after = formatPts(item.score);
    const reasons: string[] = [
      buildSwapHeadline(outgoingName, before, after, scoreDelta),
    ];

    if (
      impact.mode === "complement" &&
      impact.lostCoverage.length > 0 &&
      impact.newlyCovered.length > 0
    ) {
      reasons.push(
        `Atenção: ao tirar ${outgoingName}, o time perde cobertura ofensiva contra ${formatTypeList(impact.lostCoverage)}.`,
      );
    }

    reasons.push(
      ...generateExplanations(
        item.pokemon,
        mode,
        baseTeam,
        opponentTeam,
        item.components,
        impact,
      ),
    );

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
