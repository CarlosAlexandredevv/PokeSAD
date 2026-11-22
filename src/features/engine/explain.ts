import { type Pokemon } from "../pokemon/pool.ts";
import { TYPE_COLORS } from "../pokemon/types.ts";
import { teamImpact, type TeamImpact } from "./coverage.ts";
import { ALL_TYPES, getAttackMultiplier, type PokemonType } from "./typeChart.ts";

export type OpponentHit = {
  opponentId: number;
  opponentName: string;
  attackType: PokemonType;
  multiplier: number;
};

export type OpponentResistance = {
  opponentId: number;
  opponentName: string;
  attackType: PokemonType;
  multiplier: number;
};

export type OpponentImpact = {
  mode: "opponent";
  totalOpponents: number;
  opponentsHitSuperEffective: number;
  bestMultiplier: number;
  superEffectiveHits: OpponentHit[];
  immunities: PokemonType[];
  resistances: PokemonType[];
  defensiveMatches: OpponentResistance[];
};

export type ComplementImpact = TeamImpact & {
  mode: "complement";
  allySize: number;
  totalUncoveredBefore: number;
};

export type CandidateImpact = ComplementImpact | OpponentImpact;

const TYPE_SET: ReadonlySet<string> = new Set(ALL_TYPES);

function isPokemonType(type: string): type is PokemonType {
  return TYPE_SET.has(type);
}

function getTypeName(type: string): string {
  return TYPE_COLORS[type]?.label || type;
}

function formatMultiplier(mult: number): string {
  return `${mult.toString().replace(".", ",")}x`;
}

export function formatTypeList(types: readonly PokemonType[], maxItems: number = 4): string {
  const labels = types.slice(0, maxItems).map((type) => getTypeName(type));
  const extra = types.length - labels.length;
  if (extra > 0) {
    return `${labels.join(", ")} e +${extra}`;
  }
  if (labels.length <= 1) return labels[0] ?? "";
  return `${labels.slice(0, -1).join(", ")} e ${labels[labels.length - 1]}`;
}

export function analyzeCandidateImpact(
  candidate: Pokemon,
  mode: "complement" | "opponent",
  allyTeam: readonly Pokemon[],
  opponentTeam: readonly Pokemon[],
): CandidateImpact {
  if (mode === "opponent") {
    const superEffectiveHits: OpponentHit[] = [];
    const defensiveMatches: OpponentResistance[] = [];
    const immunitySet = new Set<PokemonType>();
    const resistanceSet = new Set<PokemonType>();
    let bestMultiplier = 0;

    for (const opp of opponentTeam) {
      let bestType: PokemonType | null = null;
      let bestMult = -1;
      for (const atkType of candidate.types) {
        if (!isPokemonType(atkType)) continue;
        const mult = getAttackMultiplier(atkType, opp.types);
        if (mult > bestMult) {
          bestMult = mult;
          bestType = atkType;
        }
      }
      if (bestMult > bestMultiplier) {
        bestMultiplier = bestMult;
      }
      if (bestType && bestMult >= 2) {
        superEffectiveHits.push({
          opponentId: opp.id,
          opponentName: opp.name,
          attackType: bestType,
          multiplier: bestMult,
        });
      }

      for (const oppType of opp.types) {
        if (!isPokemonType(oppType)) continue;
        const mult = getAttackMultiplier(oppType, candidate.types);
        if (mult === 0) {
          immunitySet.add(oppType);
          defensiveMatches.push({
            opponentId: opp.id,
            opponentName: opp.name,
            attackType: oppType,
            multiplier: 0,
          });
        } else if (mult < 1) {
          resistanceSet.add(oppType);
          defensiveMatches.push({
            opponentId: opp.id,
            opponentName: opp.name,
            attackType: oppType,
            multiplier: mult,
          });
        }
      }
    }

    // Prioriza 4x antes de 2x; desempata pela ordem original dos oponentes
    superEffectiveHits.sort((a, b) => b.multiplier - a.multiplier);
    // Prioriza imunidades (0x) antes de 0,25x e 0,5x
    defensiveMatches.sort((a, b) => a.multiplier - b.multiplier);

    // Se um tipo já é imunidade (0x), não duplica em resistances
    for (const immuneType of immunitySet) {
      resistanceSet.delete(immuneType);
    }

    return {
      mode: "opponent",
      totalOpponents: opponentTeam.length,
      opponentsHitSuperEffective: superEffectiveHits.length,
      bestMultiplier,
      superEffectiveHits,
      immunities: ALL_TYPES.filter((type) => immunitySet.has(type)),
      resistances: ALL_TYPES.filter((type) => resistanceSet.has(type)),
      defensiveMatches,
    };
  }

  const impact = teamImpact(allyTeam, candidate);
  return {
    mode: "complement",
    allySize: allyTeam.length,
    totalUncoveredBefore: ALL_TYPES.length - impact.coveredBefore,
    ...impact,
  };
}

function repeatedAllyTypes(candidate: Pokemon, allyTeam: readonly Pokemon[]): PokemonType[] {
  if (allyTeam.length === 0) return [];
  const allyTypes = new Set(allyTeam.flatMap((member) => member.types));
  return candidate.types.filter(
    (type): type is PokemonType => isPokemonType(type) && allyTypes.has(type),
  );
}

export function generateExplanations(
  candidate: Pokemon,
  mode: "complement" | "opponent",
  allyTeam: Pokemon[],
  opponentTeam: Pokemon[],
  components: { attack: number; defense: number; stats: number; redundancy: number; score: number },
  precomputedImpact?: CandidateImpact,
): string[] {
  const reasons: string[] = [];
  const impact =
    precomputedImpact ?? analyzeCandidateImpact(candidate, mode, allyTeam, opponentTeam);

  if (impact.mode === "opponent" && opponentTeam.length > 0) {
    // 1. Vantagem ofensiva priorizando 4x > 2x
    if (impact.superEffectiveHits.length === 1) {
      const hit = impact.superEffectiveHits[0];
      reasons.push(
        `Atinge ${hit.opponentName.toUpperCase()} com dano super-efetivo (${formatMultiplier(hit.multiplier)}) usando ${getTypeName(hit.attackType)}.`,
      );
    } else if (impact.superEffectiveHits.length === 2) {
      for (const hit of impact.superEffectiveHits) {
        reasons.push(
          `Atinge ${hit.opponentName.toUpperCase()} com dano super-efetivo (${formatMultiplier(hit.multiplier)}) usando ${getTypeName(hit.attackType)}.`,
        );
      }
    } else if (impact.superEffectiveHits.length >= 3) {
      const [first, second] = impact.superEffectiveHits;
      reasons.push(
        `Atinge ${impact.opponentsHitSuperEffective} de ${impact.totalOpponents} oponentes com dano super-efetivo: destaque para ${getTypeName(first.attackType)} (${formatMultiplier(first.multiplier)}) em ${first.opponentName.toUpperCase()} e ${getTypeName(second.attackType)} (${formatMultiplier(second.multiplier)}) em ${second.opponentName.toUpperCase()}.`,
      );
    } else {
      reasons.push(
        `Eficiência ofensiva de ${(components.attack * 100).toFixed(0)}% contra a equipe adversária (sem golpes super-efetivos diretos).`,
      );
    }

    // 2. Defesa priorizando imunidades (0x) antes de resistências (0,25x / 0,5x)
    if (impact.immunities.length > 0) {
      reasons.push(
        `Imune (0x) a ataques de ${formatTypeList(impact.immunities)} da equipe adversária.`,
      );
      if (impact.resistances.length > 0) {
        reasons.push(
          `Resiste também a ataques de ${formatTypeList(impact.resistances)} dos oponentes.`,
        );
      }
    } else if (impact.resistances.length > 0) {
      if (opponentTeam.length === 1) {
        const opp = opponentTeam[0];
        const parts = impact.defensiveMatches.map(
          (match) => `${getTypeName(match.attackType)} (${formatMultiplier(match.multiplier)})`,
        );
        const list =
          parts.length === 2 ? `${parts[0]} e ${parts[1]}` : parts.join(", ");
        reasons.push(`Resiste a ${list} de ${opp.name.toUpperCase()}.`);
      } else {
        reasons.push(
          `Resiste a ataques de ${formatTypeList(impact.resistances)} da equipe adversária.`,
        );
      }
    } else {
      reasons.push(
        `Defesa calculada em ${(components.defense * 100).toFixed(0)}% contra os tipos adversários (sem resistências diretas).`,
      );
    }

    // 3. Redundância com o time aliado, quando presente
    if (allyTeam.length > 0) {
      const repeated = repeatedAllyTypes(candidate, allyTeam);
      if (repeated.length === 0) {
        reasons.push(`Sinergia limpa: nenhum dos seus tipos se repete no seu time atual.`);
      } else {
        reasons.push(
          `Repete ${repeated.length === 1 ? "o tipo" : "os tipos"} ${formatTypeList(repeated)} já presente${repeated.length === 1 ? "" : "s"} no time.`,
        );
      }
    }
  } else if (impact.mode === "complement") {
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

    // 2. Defesa e fraquezas críticas reais do time
    if (impact.weaknessesBefore === 0) {
      reasons.push(
        `Time sem fraquezas críticas; perfil defensivo geral de ${(components.defense * 100).toFixed(0)}% contra os 18 tipos.`,
      );
    } else if (impact.resolvedWeaknesses.length > 0) {
      const plural = impact.resolvedWeaknesses.length > 1;
      reasons.push(
        `Neutraliza ${plural ? "as fraquezas críticas" : "a fraqueza crítica"} do time contra ${formatTypeList(impact.resolvedWeaknesses)}.`,
      );
    } else if (impact.resistedWeaknesses.length > 0) {
      const plural = impact.resistedWeaknesses.length > 1;
      reasons.push(
        `Resiste ${plural ? "às fraquezas críticas" : "à fraqueza crítica"} do time contra ${formatTypeList(impact.resistedWeaknesses)}.`,
      );
    } else {
      reasons.push(`Não resiste às fraquezas críticas atuais do time.`);
    }

    if (impact.allySize > 0 && impact.addedWeaknesses.length > 0) {
      const plural = impact.addedWeaknesses.length > 1;
      reasons.push(
        `Atenção: cria ${plural ? "novas fraquezas críticas" : "nova fraqueza crítica"} no time contra ${formatTypeList(impact.addedWeaknesses)}.`,
      );
    }

    // 3. Redundância real de tipos
    if (impact.allySize > 0) {
      const repeated = repeatedAllyTypes(candidate, allyTeam);
      if (repeated.length === 0) {
        reasons.push(`Sinergia limpa: nenhum dos seus tipos se repete no time atual.`);
      } else {
        reasons.push(
          `Repete ${repeated.length === 1 ? "o tipo" : "os tipos"} ${formatTypeList(repeated)} já presente${repeated.length === 1 ? "" : "s"} no time, sofrendo penalidade de redundância.`,
        );
      }
    }
  } else {
    // Modo oponente sem adversários definidos
    reasons.push(`Adicione oponentes para avaliar vantagem ofensiva e defensiva direta.`);
  }

  // Atributos base (BST)
  if (candidate.bst >= 500) {
    reasons.push(
      `Poder base excelente com BST ${candidate.bst} (${(components.stats * 100).toFixed(0)}% do teto competitivo).`,
    );
  } else if (candidate.bst >= 400) {
    reasons.push(
      `Estatísticas sólidas com BST ${candidate.bst}, proporcionando consistência em batalha.`,
    );
  } else {
    reasons.push(
      `BST ${candidate.bst} voltado ao papel de tipagem no time.`,
    );
  }

  // RN10: garante no mínimo 3 justificativas
  while (reasons.length < 3) {
    reasons.push(
      `Pontuação geral ponderada de ${components.score.toFixed(1)} pts no Sistema de Apoio à Decisão.`,
    );
  }

  return reasons;
}
