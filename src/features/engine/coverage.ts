import { ALL_TYPES, getAttackMultiplier, type PokemonType } from "./typeChart.ts";
import type { Pokemon } from "../pokemon/pool.ts";

export type TeamCoverageResult = {
  covered: Set<PokemonType>;
  uncovered: PokemonType[];
};

export type TeamImpact = {
  coveredBefore: number;
  coveredAfter: number;
  newlyCovered: PokemonType[];
  weaknessesBefore: number;
  weaknessesAfter: number;
  resolvedWeaknesses: PokemonType[];
  resistedWeaknesses: PokemonType[];
  addedWeaknesses: PokemonType[];
};

/**
 * Retorna os tipos defensores cobertos (onde o time possui pelo menos um membro com tipo atacante com mult >= 2)
 * e a lista dos tipos não cobertos.
 */
export function teamCoverage(team: readonly Pokemon[]): TeamCoverageResult {
  const covered = new Set<PokemonType>();
  for (const defType of ALL_TYPES) {
    const isCovered = team.some((member) =>
      member.types.some((atkType) => getAttackMultiplier(atkType, [defType]) >= 2)
    );
    if (isCovered) {
      covered.add(defType);
    }
  }
  const uncovered = ALL_TYPES.filter((t) => !covered.has(t));
  return { covered, uncovered };
}

/**
 * Retorna as fraquezas críticas do time: tipos atacantes X onde o número de membros
 * que sofrem dano super efetivo (mult >= 2) supera o número de membros que resistem (mult < 1).
 */
export function teamWeaknesses(team: readonly Pokemon[]): PokemonType[] {
  const criticalWeaknesses: PokemonType[] = [];
  for (const atkType of ALL_TYPES) {
    let weakCount = 0;
    let resistCount = 0;
    for (const member of team) {
      const mult = getAttackMultiplier(atkType, member.types);
      if (mult >= 2) weakCount++;
      else if (mult < 1) resistCount++;
    }
    if (weakCount > resistCount) {
      criticalWeaknesses.push(atkType);
    }
  }
  return criticalWeaknesses;
}

/**
 * Calcula o delta de cobertura ofensiva e de fraquezas críticas ao adicionar
 * um candidato ao time aliado atual.
 */
export function teamImpact(allyTeam: readonly Pokemon[], candidate: Pokemon): TeamImpact {
  const beforeCoverage = teamCoverage(allyTeam);
  const beforeWeaknesses = teamWeaknesses(allyTeam);
  const beforeWeaknessSet = new Set(beforeWeaknesses);

  const nextTeam = [...allyTeam, candidate];
  const afterCoverage = teamCoverage(nextTeam);
  const afterWeaknesses = teamWeaknesses(nextTeam);
  const afterWeaknessSet = new Set(afterWeaknesses);

  const newlyCovered = beforeCoverage.uncovered.filter((defType) =>
    afterCoverage.covered.has(defType),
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
    weaknessesBefore: beforeWeaknesses.length,
    weaknessesAfter: afterWeaknesses.length,
    resolvedWeaknesses,
    resistedWeaknesses,
    addedWeaknesses,
  };
}
