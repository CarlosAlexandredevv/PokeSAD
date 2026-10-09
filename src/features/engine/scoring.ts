import { ALL_TYPES, getAttackMultiplier } from "./typeChart";
import { type Pokemon } from "@/features/pokemon/pool";

export type Weights = {
  attack: number;
  defense: number;
  stats: number;
  redundancy: number;
};

export const DEFAULT_WEIGHTS: Weights = {
  attack: 0.35,
  defense: 0.35,
  stats: 0.30,
  redundancy: 0.20,
};

/**
 * Multiplier scaling function:
 * s(m) = 0 se m = 0
 * s(m) = (log2(m) + 2) / 4 se m > 0
 */
export function scaleMultiplier(m: number): number {
  if (m <= 0) return 0;
  return (Math.log2(m) + 2) / 4;
}

/**
 * Opponent mode score components
 */
export function calculateOpponentModeScores(
  candidate: Pokemon,
  opponentTeam: Pokemon[],
  allyTeam: Pokemon[],
  weights: Weights = DEFAULT_WEIGHTS
) {
  if (opponentTeam.length === 0) {
    return {
      attack: 0,
      defense: 0,
      stats: Math.min(candidate.bst / 600, 1),
      redundancy: 0,
      score: 0,
    };
  }

  // ataque(c) = média, para cada alvo o, de: max entre tipos t de c de s(mult(t, tipos de o))
  let totalAtk = 0;
  for (const opp of opponentTeam) {
    let maxS = 0;
    for (const t of candidate.types) {
      const mult = getAttackMultiplier(t, opp.types);
      const s = scaleMultiplier(mult);
      if (s > maxS) maxS = s;
    }
    totalAtk += maxS;
  }
  const attackScore = totalAtk / opponentTeam.length;

  // defesa(c) = média, para cada alvo o, de: 1 - max entre tipos u de o de s(mult(u, tipos de c))
  let totalDef = 0;
  for (const opp of opponentTeam) {
    let maxS = 0;
    for (const u of opp.types) {
      const mult = getAttackMultiplier(u, candidate.types);
      const s = scaleMultiplier(mult);
      if (s > maxS) maxS = s;
    }
    totalDef += (1 - maxS);
  }
  const defenseScore = totalDef / opponentTeam.length;

  const statsScore = Math.min(candidate.bst / 600, 1);

  // Redundância: tipos de c já presentes no time / nº de tipos de c (0 se time vazio)
  let redundancyScore = 0;
  if (allyTeam.length > 0) {
    const allyTypes = new Set(allyTeam.flatMap((p) => p.types));
    const repeated = candidate.types.filter((t) => allyTypes.has(t)).length;
    redundancyScore = repeated / candidate.types.length;
  }

  const rawScore = 100 * (
    weights.attack * attackScore +
    weights.defense * defenseScore +
    weights.stats * statsScore -
    weights.redundancy * redundancyScore
  );

  const score = Math.max(0, Math.min(100, Math.round(rawScore * 100) / 100));

  return {
    attack: Math.round(attackScore * 1000) / 1000,
    defense: Math.round(defenseScore * 1000) / 1000,
    stats: Math.round(statsScore * 1000) / 1000,
    redundancy: Math.round(redundancyScore * 1000) / 1000,
    score,
  };
}

/**
 * Complement mode score components
 */
export function calculateComplementModeScores(
  candidate: Pokemon,
  allyTeam: Pokemon[],
  weights: Weights = DEFAULT_WEIGHTS
) {
  // tipo defensor "coberto" = algum membro do time tem tipo com mult >= 2 contra ele
  const coveredDefenders = new Set<string>();
  for (const defType of ALL_TYPES) {
    const isCovered = allyTeam.some((member) =>
      member.types.some((atkType) => getAttackMultiplier(atkType, [defType]) >= 2)
    );
    if (isCovered) {
      coveredDefenders.add(defType);
    }
  }

  const uncoveredDefenders = ALL_TYPES.filter((t) => !coveredDefenders.has(t));
  let attackScore = 1;
  if (uncoveredDefenders.length > 0) {
    const hitsCovered = uncoveredDefenders.filter((defType) =>
      candidate.types.some((atkType) => getAttackMultiplier(atkType, [defType]) >= 2)
    ).length;
    attackScore = hitsCovered / uncoveredDefenders.length;
  }

  // fraqueza crítica = tipo atacante X em que nº de membros com mult(X, membro) >= 2 supera o nº dos que resistem (mult < 1)
  const criticalWeaknesses: string[] = [];
  for (const atkType of ALL_TYPES) {
    let weakCount = 0;
    let resistCount = 0;
    for (const member of allyTeam) {
      const mult = getAttackMultiplier(atkType, member.types);
      if (mult >= 2) weakCount++;
      else if (mult < 1) resistCount++;
    }
    if (weakCount > resistCount) {
      criticalWeaknesses.push(atkType);
    }
  }

  let defenseScore = 0;
  if (criticalWeaknesses.length > 0) {
    const resistsCrit = criticalWeaknesses.filter(
      (atkType) => getAttackMultiplier(atkType, candidate.types) < 1
    ).length;
    defenseScore = resistsCrit / criticalWeaknesses.length;
  } else {
    // sem fraquezas críticas: média dos 18 tipos X de 1 - s(mult(X, c))
    let sumDef = 0;
    for (const atkType of ALL_TYPES) {
      const mult = getAttackMultiplier(atkType, candidate.types);
      sumDef += 1 - scaleMultiplier(mult);
    }
    defenseScore = sumDef / ALL_TYPES.length;
  }

  const statsScore = Math.min(candidate.bst / 600, 1);

  // Redundância
  let redundancyScore = 0;
  if (allyTeam.length > 0) {
    const allyTypes = new Set(allyTeam.flatMap((p) => p.types));
    const repeated = candidate.types.filter((t) => allyTypes.has(t)).length;
    redundancyScore = repeated / candidate.types.length;
  }

  const rawScore = 100 * (
    weights.attack * attackScore +
    weights.defense * defenseScore +
    weights.stats * statsScore -
    weights.redundancy * redundancyScore
  );

  const score = Math.max(0, Math.min(100, Math.round(rawScore * 100) / 100));

  return {
    attack: Math.round(attackScore * 1000) / 1000,
    defense: Math.round(defenseScore * 1000) / 1000,
    stats: Math.round(statsScore * 1000) / 1000,
    redundancy: Math.round(redundancyScore * 1000) / 1000,
    score,
  };
}
