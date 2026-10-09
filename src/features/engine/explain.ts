import { type Pokemon } from "@/features/pokemon/pool";
import { getAttackMultiplier, ALL_TYPES } from "./typeChart";
import { TYPE_COLORS } from "@/features/pokemon/types";

function getTypeName(t: string): string {
  return TYPE_COLORS[t]?.label || t;
}

export function generateExplanations(
  candidate: Pokemon,
  mode: "complement" | "opponent",
  allyTeam: Pokemon[],
  opponentTeam: Pokemon[],
  components: { attack: number; defense: number; stats: number; redundancy: number; score: number }
): string[] {
  const reasons: string[] = [];

  if (mode === "opponent" && opponentTeam.length > 0) {
    // 1. Offensive advantage against specific opponents
    const superEffectiveHits: string[] = [];
    for (const opp of opponentTeam) {
      for (const atkType of candidate.types) {
        const mult = getAttackMultiplier(atkType, opp.types);
        if (mult >= 2) {
          superEffectiveHits.push(
            `Atinge ${opp.name.toUpperCase()} com dano super-efetivo (${mult}x) usando tipo ${getTypeName(atkType)}`
          );
        }
      }
    }

    if (superEffectiveHits.length > 0) {
      reasons.push(superEffectiveHits[0]);
      if (superEffectiveHits.length > 1) {
        reasons.push(superEffectiveHits[1]);
      }
    } else {
      reasons.push(
        `Eficiência ofensiva equilibrada (${(components.attack * 100).toFixed(0)}%) contra a equipe adversária.`
      );
    }

    // 2. Defensive resistance against opponent types
    const resistantOpponents: string[] = [];
    for (const opp of opponentTeam) {
      for (const oppType of opp.types) {
        const mult = getAttackMultiplier(oppType, candidate.types);
        if (mult < 1) {
          resistantOpponents.push(
            `Resiste a ataques do tipo ${getTypeName(oppType)} (${mult}x) de ${opp.name.toUpperCase()}`
          );
        }
      }
    }

    if (resistantOpponents.length > 0) {
      reasons.push(resistantOpponents[0]);
    } else {
      reasons.push(
        `Defesa calculada em ${(components.defense * 100).toFixed(0)}% com resistência geral aos ataques oponentes.`
      );
    }
  } else {
    // Complement mode
    // 1. Offense coverage
    const coveredByCandidate: string[] = [];
    for (const defType of ALL_TYPES) {
      if (candidate.types.some((atk) => getAttackMultiplier(atk, [defType]) >= 2)) {
        coveredByCandidate.push(getTypeName(defType));
      }
    }
    if (coveredByCandidate.length > 0) {
      reasons.push(
        `Amplia a cobertura ofensiva da equipe contra tipos: ${coveredByCandidate.slice(0, 3).join(", ")}.`
      );
    } else {
      reasons.push(`Contribui para a diversidade ofensiva e equilíbrio geral da equipe.`);
    }

    // 2. Defense/Synergy
    if (components.redundancy === 0) {
      reasons.push(`Traz sinergia pura: nenhum dos seus tipos se repete no time atual.`);
    } else {
      reasons.push(`Possui perfil de tipagem complementar ao esquadrão aliado.`);
    }
  }

  // 3. Stats & Base Power
  if (candidate.bst >= 500) {
    reasons.push(
      `Poder base excelente com BST ${candidate.bst} (${(components.stats * 100).toFixed(0)}% do teto competitivo).`
    );
  } else if (candidate.bst >= 400) {
    reasons.push(
      `Estatísticas sólidas com BST ${candidate.bst}, proporcionando consistência em batalha.`
    );
  } else {
    reasons.push(
      `BST ${candidate.bst} otimizado para o papel estratégico designado no time.`
    );
  }

  // Ensure minimum 3 reasons
  while (reasons.length < 3) {
    reasons.push(
      `Pontuação geral ponderada de ${components.score.toFixed(1)} pts no Sistema de Apoio à Decisão.`
    );
  }

  return reasons;
}
