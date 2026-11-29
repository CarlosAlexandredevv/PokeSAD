export const JOURNEY_STORAGE_KEY = "pokesad-journey";

export const JOURNEY_EMPTY_MESSAGE =
  "Nenhum Pokémon disponível nesse ponto da jornada entra nesse ranking.";

export type JourneyGameId = "firered-leafgreen";
export type JourneyCheckpointId = "viridian-forest";
export type JourneyBattleId = "brock";

export type JourneySelection = {
  gameId: JourneyGameId | null;
  checkpointId: JourneyCheckpointId | null;
  battleId: JourneyBattleId | null;
};

export const JOURNEY_NONE: JourneySelection = {
  gameId: null,
  checkpointId: null,
  battleId: null,
};

/** Grama das rotas 1, 2 e 22 e da Floresta de Viridian, mais evolução por nível. */
export const VIRIDIAN_FOREST_IDS: readonly number[] = [
  10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 25, 56, 57,
];

/** Primeira luta do ginásio de Pewter em FireRed e LeafGreen. */
export const BROCK_TEAM_IDS: readonly number[] = [74, 95];

export const JOURNEY_GAMES: readonly { id: JourneyGameId; label: string }[] = [
  { id: "firered-leafgreen", label: "FireRed / LeafGreen" },
];

export const JOURNEY_CHECKPOINTS: readonly {
  id: JourneyCheckpointId;
  gameId: JourneyGameId;
  label: string;
  speciesIds: readonly number[];
}[] = [
  {
    id: "viridian-forest",
    gameId: "firered-leafgreen",
    label: "Até a Floresta de Viridian",
    speciesIds: VIRIDIAN_FOREST_IDS,
  },
];

export const JOURNEY_BATTLES: readonly {
  id: JourneyBattleId;
  gameId: JourneyGameId;
  label: string;
  detail: string;
  teamIds: readonly number[];
  checkpointId: JourneyCheckpointId;
}[] = [
  {
    id: "brock",
    gameId: "firered-leafgreen",
    label: "Brock",
    detail: "Ginásio de Pewter",
    teamIds: BROCK_TEAM_IDS,
    checkpointId: "viridian-forest",
  },
];

export function allowlistFor(selection: JourneySelection): readonly number[] | null {
  if (!selection.checkpointId) return null;
  const checkpoint = JOURNEY_CHECKPOINTS.find((item) => item.id === selection.checkpointId);
  return checkpoint?.speciesIds ?? null;
}

export function selectGame(gameId: JourneyGameId): JourneySelection {
  return { gameId, checkpointId: null, battleId: null };
}

export function selectCheckpoint(
  current: JourneySelection,
  checkpointId: JourneyCheckpointId | null,
): JourneySelection {
  const checkpoint = checkpointId
    ? JOURNEY_CHECKPOINTS.find((item) => item.id === checkpointId)
    : undefined;
  return {
    gameId: checkpoint?.gameId ?? current.gameId,
    checkpointId,
    battleId: current.battleId,
  };
}

export function selectBattle(battleId: JourneyBattleId): JourneySelection {
  const battle = JOURNEY_BATTLES.find((item) => item.id === battleId);
  if (!battle) return JOURNEY_NONE;
  return {
    gameId: battle.gameId,
    checkpointId: battle.checkpointId,
    battleId: battle.id,
  };
}

export function clearBattle(current: JourneySelection): JourneySelection {
  return { ...current, battleId: null };
}

export function parseJourney(raw: string | null): JourneySelection {
  if (!raw || raw === "off") return JOURNEY_NONE;
  try {
    const data = JSON.parse(raw) as Partial<JourneySelection>;
    const gameId = data.gameId === "firered-leafgreen" ? data.gameId : null;
    if (!gameId) return JOURNEY_NONE;
    const checkpointId = data.checkpointId === "viridian-forest" ? data.checkpointId : null;
    const battleId = data.battleId === "brock" ? data.battleId : null;
    return { gameId, checkpointId, battleId };
  } catch {
    return JOURNEY_NONE;
  }
}

export function serializeJourney(selection: JourneySelection): string {
  if (!selection.gameId) return "off";
  return JSON.stringify(selection);
}

export function journeyExhausted(
  allowIds: readonly number[] | null,
  teamIds: readonly number[],
): boolean {
  if (!allowIds || allowIds.length === 0) return false;
  const team = new Set(teamIds);
  return allowIds.every((id) => team.has(id));
}
