export const JOURNEY_STORAGE_KEY = "pokesad-journey";

export const JOURNEY_EMPTY_MESSAGE =
  "Nenhum Pokémon disponível nesse ponto da jornada entra nesse ranking.";

export type JourneyGameId = "firered" | "leafgreen";
export type JourneyCheckpointId =
  | "pallet"
  | "viridian-forest"
  | "cerulean"
  | "vermilion"
  | "celadon"
  | "fuchsia"
  | "saffron"
  | "cinnabar"
  | "viridian-gym"
  | "league"
  | "mt-ember";
export type JourneyBattleId =
  | "brock"
  | "misty"
  | "surge"
  | "erika"
  | "koga"
  | "sabrina"
  | "blaine"
  | "giovanni"
  | "lorelei"
  | "bruno"
  | "agatha"
  | "lance"
  | "blue-lab"
  | "blue-route-22"
  | "blue-cerulean"
  | "blue-anne"
  | "blue-tower"
  | "blue-silph"
  | "blue-route-22-league"
  | "blue-champion";

export type BlueBattleId =
  | "blue-lab"
  | "blue-route-22"
  | "blue-cerulean"
  | "blue-anne"
  | "blue-tower"
  | "blue-silph"
  | "blue-route-22-league"
  | "blue-champion";

export type JourneyStarterId = "bulbasaur" | "charmander" | "squirtle";

export const JOURNEY_STARTERS: readonly { id: JourneyStarterId; label: string }[] = [
  { id: "bulbasaur", label: "Bulbasaur" },
  { id: "charmander", label: "Charmander" },
  { id: "squirtle", label: "Squirtle" },
];

export type JourneySelection = {
  gameId: JourneyGameId | null;
  checkpointId: JourneyCheckpointId | null;
  battleId: JourneyBattleId | null;
  starterId: JourneyStarterId | null;
};

export const JOURNEY_NONE: JourneySelection = {
  gameId: null,
  checkpointId: null,
  battleId: null,
  starterId: null,
};

/** Grama das rotas 1, 2 e 22 e da Floresta de Viridian, mais evolução por nível. */
export const VIRIDIAN_FOREST_IDS: readonly number[] = [
  10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 25, 56, 57,
];

/**
 * Grama da Rota 3, do Monte Moon, da Rota 4 e das Rotas 24 e 25,
 * mais evolução por nível e por Pedra da Lua, e o Magikarp comprado.
 * Sem Gyarados, troca, Pedra da Folha, Pedra do Sol, amizade, pesca ou surfe.
 */
const CERULEAN_SHARED_IDS: readonly number[] = [
  29, 30, 31, 32, 33, 34, 35, 36, 39, 40, 41, 42, 46, 47, 63, 64, 74, 75, 129,
];

function sortedUnique(ids: readonly number[]): readonly number[] {
  return [...new Set(ids)].sort((a, b) => a - b);
}

/** FireRed: Ekans, Arbok, Oddish e Gloom. */
export const CERULEAN_FIRERED_IDS: readonly number[] = sortedUnique([
  ...VIRIDIAN_FOREST_IDS,
  ...CERULEAN_SHARED_IDS,
  23, 24, 43, 44,
]);

/** LeafGreen: Sandshrew, Sandslash, Bellsprout e Weepinbell. */
export const CERULEAN_LEAFGREEN_IDS: readonly number[] = sortedUnique([
  ...VIRIDIAN_FOREST_IDS,
  ...CERULEAN_SHARED_IDS,
  27, 28, 69, 70,
]);

/**
 * Grama das Rotas 5, 6 e 11 e da Caverna do Diglett, mais evolução por nível,
 * e o Farfetch'd trocado por um Spearow em Vermilion.
 * Sem Rota 9, Rota 10, Rock Tunnel, Pedra do Trovão, pesca ou surfe.
 */
const VERMILION_SHARED_IDS: readonly number[] = [50, 51, 52, 53, 83, 96, 97];

export const VERMILION_FIRERED_IDS: readonly number[] = sortedUnique([
  ...CERULEAN_FIRERED_IDS,
  ...VERMILION_SHARED_IDS,
]);

export const VERMILION_LEAFGREEN_IDS: readonly number[] = sortedUnique([
  ...CERULEAN_LEAFGREEN_IDS,
  ...VERMILION_SHARED_IDS,
]);

/**
 * Caminho até Celadon: Rotas 9 e 10, Rock Tunnel, Rotas 8 e 7,
 * grama da Rota 12 e da Rota 16 antes do Snorlax, mais evolução por nível.
 * A loja de Celadon vende Pedra do Trovão, do Fogo, da Água e da Folha.
 * O Eevee é o presente da mansão. Sem Torre Pokémon, Game Corner, Poké Flauta, pesca ou surfe.
 */
const CELADON_SHARED_IDS: readonly number[] = [
  26, 48, 49, 66, 67, 84, 85, 95, 100, 101, 133, 134, 135, 136,
];

/** FireRed: Growlithe, Arcanine e Vileplume. */
export const CELADON_FIRERED_IDS: readonly number[] = sortedUnique([
  ...VERMILION_FIRERED_IDS,
  ...CELADON_SHARED_IDS,
  45, 58, 59,
]);

/** LeafGreen: Vulpix, Ninetales e Victreebel. */
export const CELADON_LEAFGREEN_IDS: readonly number[] = sortedUnique([
  ...VERMILION_LEAFGREEN_IDS,
  ...CELADON_SHARED_IDS,
  37, 38, 71,
]);

/**
 * Caminho até Fuchsia: Torre Pokémon, Snorlax com a Poké Flauta,
 * Rotas 13, 14 e 15 e a estrada de ciclismo (17 e 18).
 * Sem Safari, troca do Lickitung, Mansão Pokémon, pesca ou surfe.
 */
const FUCHSIA_SHARED_IDS: readonly number[] = [92, 93, 104, 105, 132, 143];

export const FUCHSIA_FIRERED_IDS: readonly number[] = sortedUnique([
  ...CELADON_FIRERED_IDS,
  ...FUCHSIA_SHARED_IDS,
]);

export const FUCHSIA_LEAFGREEN_IDS: readonly number[] = sortedUnique([
  ...CELADON_LEAFGREEN_IDS,
  ...FUCHSIA_SHARED_IDS,
]);

/**
 * Depois da Insígnia da Alma o Surfe abre nas águas já visitadas.
 * A Silph Co. precisa ser liberada antes do ginásio e entrega o Lapras.
 * O Mr. Mime é a troca da Rota 2 por um Abra.
 * Sem Ilhas Espuma do Mar, Dojo, pesca ou evolução por troca.
 */
const SAFFRON_SHARED_IDS: readonly number[] = [72, 73, 109, 110, 122, 131];

/** FireRed: Psyduck e Golduck. */
export const SAFFRON_FIRERED_IDS: readonly number[] = sortedUnique([
  ...FUCHSIA_FIRERED_IDS,
  ...SAFFRON_SHARED_IDS,
  54, 55,
]);

/** LeafGreen: Slowpoke e Slowbro. */
export const SAFFRON_LEAFGREEN_IDS: readonly number[] = sortedUnique([
  ...FUCHSIA_LEAFGREEN_IDS,
  ...SAFFRON_SHARED_IDS,
  79, 80,
]);

/**
 * Caminho até Cinnabar: Rotas 19, 20 e 21, Ilhas Espuma do Mar e a Mansão Pokémon,
 * que guarda a chave do ginásio. Sem pesca, Articuno, fósseis ou Ilhas Sevii.
 */
const CINNABAR_SHARED_IDS: readonly number[] = [86, 87, 88, 89, 98, 99, 114, 116, 117];

export const CINNABAR_FIRERED_IDS: readonly number[] = sortedUnique([
  ...SAFFRON_FIRERED_IDS,
  ...CINNABAR_SHARED_IDS,
]);

export const CINNABAR_LEAFGREEN_IDS: readonly number[] = sortedUnique([
  ...SAFFRON_LEAFGREEN_IDS,
  ...CINNABAR_SHARED_IDS,
]);

/**
 * O ginásio de Viridian só abre depois da busca da Lostelle nas Ilhas Sevii.
 * Entram a Zona Safari, a Kindle Road e a Berry Forest.
 * O interior do Mt. Ember, atrás da Equipe Rocket, e as ilhas Four a Seven ficam para depois da Liga.
 */
const VIRIDIAN_GYM_SHARED_IDS: readonly number[] = [
  77, 78, 102, 103, 111, 112, 113, 115, 128, 206,
];

/** FireRed: Scyther. */
export const VIRIDIAN_GYM_FIRERED_IDS: readonly number[] = sortedUnique([
  ...CINNABAR_FIRERED_IDS,
  ...VIRIDIAN_GYM_SHARED_IDS,
  123,
]);

/** LeafGreen: Pinsir e Magmar. */
export const VIRIDIAN_GYM_LEAFGREEN_IDS: readonly number[] = sortedUnique([
  ...CINNABAR_LEAFGREEN_IDS,
  ...VIRIDIAN_GYM_SHARED_IDS,
  126, 127,
]);

/**
 * Rota 22, Rota 23 e Rota da Vitória, no caminho da Liga.
 * As espécies selvagens já estavam no marco do ginásio de Viridian.
 * Sem troca, pesca, fósseis, Dojo, lendários ou o interior do Mt. Ember.
 */
export const LEAGUE_FIRERED_IDS: readonly number[] = VIRIDIAN_GYM_FIRERED_IDS;

export const LEAGUE_LEAFGREEN_IDS: readonly number[] = VIRIDIAN_GYM_LEAFGREEN_IDS;

/**
 * Caminho do Ruby, no interior do Mt. Ember, depois da Liga.
 * A Equipe Rocket libera a caverna. Sem o Moltres do cume e sem as ilhas Four a Seven.
 */
const MT_EMBER_SHARED_IDS: readonly number[] = [218, 219];

export const MT_EMBER_FIRERED_IDS: readonly number[] = sortedUnique([
  ...LEAGUE_FIRERED_IDS,
  ...MT_EMBER_SHARED_IDS,
]);

export const MT_EMBER_LEAFGREEN_IDS: readonly number[] = sortedUnique([
  ...LEAGUE_LEAFGREEN_IDS,
  ...MT_EMBER_SHARED_IDS,
]);

/** Primeira luta do ginásio de Pewter em FireRed e LeafGreen. */
export const BROCK_TEAM_IDS: readonly number[] = [74, 95];

/** Primeira luta do ginásio de Cerulean em FireRed e LeafGreen. */
export const MISTY_TEAM_IDS: readonly number[] = [120, 121];

/** Primeira luta do ginásio de Vermilion em FireRed e LeafGreen. */
export const SURGE_TEAM_IDS: readonly number[] = [100, 25, 26];

/** Primeira luta do ginásio de Celadon em FireRed e LeafGreen. */
export const ERIKA_TEAM_IDS: readonly number[] = [71, 114, 45];

/** Primeira luta do ginásio de Fuchsia em FireRed e LeafGreen. Koffing entra duas vezes. */
export const KOGA_TEAM_IDS: readonly number[] = [109, 89, 109, 110];

/** Primeira luta do ginásio de Saffron em FireRed e LeafGreen. */
export const SABRINA_TEAM_IDS: readonly number[] = [64, 122, 49, 65];

/** Primeira luta do ginásio de Cinnabar em FireRed e LeafGreen. */
export const BLAINE_TEAM_IDS: readonly number[] = [58, 77, 78, 59];

/** Primeira luta do ginásio de Viridian em FireRed e LeafGreen. Rhyhorn entra duas vezes. */
export const GIOVANNI_TEAM_IDS: readonly number[] = [111, 51, 31, 34, 111];

/** Primeira luta da Lorelei em FireRed e LeafGreen. */
export const LORELEI_TEAM_IDS: readonly number[] = [87, 91, 80, 124, 131];

/** Primeira luta do Bruno em FireRed e LeafGreen. Onix entra duas vezes. */
export const BRUNO_TEAM_IDS: readonly number[] = [95, 107, 106, 95, 68];

/** Primeira luta da Agatha em FireRed e LeafGreen. Gengar entra duas vezes. */
export const AGATHA_TEAM_IDS: readonly number[] = [94, 42, 93, 24, 94];

/** Primeira luta do Lance em FireRed e LeafGreen. Dragonair entra duas vezes. */
export const LANCE_TEAM_IDS: readonly number[] = [130, 148, 148, 142, 149];

export const JOURNEY_GAMES: readonly { id: JourneyGameId; label: string }[] = [
  { id: "firered", label: "FireRed" },
  { id: "leafgreen", label: "LeafGreen" },
];

/** Primeira luta do Blue no laboratório. O jogador ainda não capturou nada. */
export const PALLET_IDS: readonly number[] = [];

export const BLUE_TEAMS: Record<BlueBattleId, Record<JourneyStarterId, readonly number[]>> = {
  "blue-lab": { bulbasaur: [4], charmander: [7], squirtle: [1] },
  "blue-route-22": { bulbasaur: [16, 4], charmander: [16, 7], squirtle: [16, 1] },
  "blue-cerulean": {
    bulbasaur: [17, 63, 19, 4],
    charmander: [17, 63, 19, 7],
    squirtle: [17, 63, 19, 1],
  },
  "blue-anne": {
    bulbasaur: [17, 20, 64, 5],
    charmander: [17, 20, 64, 8],
    squirtle: [17, 20, 64, 2],
  },
  "blue-tower": {
    bulbasaur: [17, 102, 130, 64, 5],
    charmander: [17, 58, 102, 64, 8],
    squirtle: [17, 130, 58, 64, 2],
  },
  "blue-silph": {
    bulbasaur: [18, 102, 130, 65, 6],
    charmander: [18, 58, 102, 65, 9],
    squirtle: [18, 130, 58, 65, 3],
  },
  "blue-route-22-league": {
    bulbasaur: [18, 111, 102, 130, 65, 6],
    charmander: [18, 111, 58, 102, 65, 9],
    squirtle: [18, 111, 130, 58, 65, 3],
  },
  "blue-champion": {
    bulbasaur: [18, 65, 112, 103, 130, 6],
    charmander: [18, 65, 112, 59, 103, 9],
    squirtle: [18, 65, 112, 130, 59, 3],
  },
};

export const JOURNEY_CHECKPOINTS: readonly {
  id: JourneyCheckpointId;
  label: string;
  speciesByGame: Record<JourneyGameId, readonly number[]>;
}[] = [
  {
    id: "pallet",
    label: "No laboratório do Oak",
    speciesByGame: {
      firered: PALLET_IDS,
      leafgreen: PALLET_IDS,
    },
  },
  {
    id: "viridian-forest",
    label: "Até a Floresta de Viridian",
    speciesByGame: {
      firered: VIRIDIAN_FOREST_IDS,
      leafgreen: VIRIDIAN_FOREST_IDS,
    },
  },
  {
    id: "cerulean",
    label: "Até Cerulean",
    speciesByGame: {
      firered: CERULEAN_FIRERED_IDS,
      leafgreen: CERULEAN_LEAFGREEN_IDS,
    },
  },
  {
    id: "vermilion",
    label: "Até Vermilion",
    speciesByGame: {
      firered: VERMILION_FIRERED_IDS,
      leafgreen: VERMILION_LEAFGREEN_IDS,
    },
  },
  {
    id: "celadon",
    label: "Até Celadon",
    speciesByGame: {
      firered: CELADON_FIRERED_IDS,
      leafgreen: CELADON_LEAFGREEN_IDS,
    },
  },
  {
    id: "fuchsia",
    label: "Até Fuchsia",
    speciesByGame: {
      firered: FUCHSIA_FIRERED_IDS,
      leafgreen: FUCHSIA_LEAFGREEN_IDS,
    },
  },
  {
    id: "saffron",
    label: "Até Saffron",
    speciesByGame: {
      firered: SAFFRON_FIRERED_IDS,
      leafgreen: SAFFRON_LEAFGREEN_IDS,
    },
  },
  {
    id: "cinnabar",
    label: "Até Cinnabar",
    speciesByGame: {
      firered: CINNABAR_FIRERED_IDS,
      leafgreen: CINNABAR_LEAFGREEN_IDS,
    },
  },
  {
    id: "viridian-gym",
    label: "Até o ginásio de Viridian",
    speciesByGame: {
      firered: VIRIDIAN_GYM_FIRERED_IDS,
      leafgreen: VIRIDIAN_GYM_LEAFGREEN_IDS,
    },
  },
  {
    id: "league",
    label: "Até a Liga",
    speciesByGame: {
      firered: LEAGUE_FIRERED_IDS,
      leafgreen: LEAGUE_LEAFGREEN_IDS,
    },
  },
  {
    id: "mt-ember",
    label: "Até o interior do Mt. Ember",
    speciesByGame: {
      firered: MT_EMBER_FIRERED_IDS,
      leafgreen: MT_EMBER_LEAFGREEN_IDS,
    },
  },
];

export const JOURNEY_BATTLES: readonly {
  id: JourneyBattleId;
  label: string;
  detail: string;
  teamIds: readonly number[];
  checkpointId: JourneyCheckpointId;
  sprite: string;
}[] = [
  {
    id: "brock",
    label: "Brock",
    detail: "Ginásio de Pewter",
    teamIds: BROCK_TEAM_IDS,
    checkpointId: "viridian-forest",
    sprite: "/journey/brock.png",
  },
  {
    id: "misty",
    label: "Misty",
    detail: "Ginásio de Cerulean",
    teamIds: MISTY_TEAM_IDS,
    checkpointId: "cerulean",
    sprite: "/journey/misty.png",
  },
  {
    id: "surge",
    label: "Lt. Surge",
    detail: "Ginásio de Vermilion",
    teamIds: SURGE_TEAM_IDS,
    checkpointId: "vermilion",
    sprite: "/journey/surge.png",
  },
  {
    id: "erika",
    label: "Erika",
    detail: "Ginásio de Celadon",
    teamIds: ERIKA_TEAM_IDS,
    checkpointId: "celadon",
    sprite: "/journey/erika.png",
  },
  {
    id: "koga",
    label: "Koga",
    detail: "Ginásio de Fuchsia",
    teamIds: KOGA_TEAM_IDS,
    checkpointId: "fuchsia",
    sprite: "/journey/koga.png",
  },
  {
    id: "sabrina",
    label: "Sabrina",
    detail: "Ginásio de Saffron",
    teamIds: SABRINA_TEAM_IDS,
    checkpointId: "saffron",
    sprite: "/journey/sabrina.png",
  },
  {
    id: "blaine",
    label: "Blaine",
    detail: "Ginásio de Cinnabar",
    teamIds: BLAINE_TEAM_IDS,
    checkpointId: "cinnabar",
    sprite: "/journey/blaine.png",
  },
  {
    id: "giovanni",
    label: "Giovanni",
    detail: "Ginásio de Viridian",
    teamIds: GIOVANNI_TEAM_IDS,
    checkpointId: "viridian-gym",
    sprite: "/journey/giovanni.png",
  },
  {
    id: "lorelei",
    label: "Lorelei",
    detail: "Liga Pokémon",
    teamIds: LORELEI_TEAM_IDS,
    checkpointId: "league",
    sprite: "/journey/lorelei.png",
  },
  {
    id: "bruno",
    label: "Bruno",
    detail: "Liga Pokémon",
    teamIds: BRUNO_TEAM_IDS,
    checkpointId: "league",
    sprite: "/journey/bruno.png",
  },
  {
    id: "agatha",
    label: "Agatha",
    detail: "Liga Pokémon",
    teamIds: AGATHA_TEAM_IDS,
    checkpointId: "league",
    sprite: "/journey/agatha.png",
  },
  {
    id: "lance",
    label: "Lance",
    detail: "Liga Pokémon",
    teamIds: LANCE_TEAM_IDS,
    checkpointId: "league",
    sprite: "/journey/lance.png",
  },
  {
    id: "blue-lab",
    label: "Blue",
    detail: "Laboratório do Oak",
    teamIds: [],
    checkpointId: "pallet",
    sprite: "/journey/blue.png",
  },
  {
    id: "blue-route-22",
    label: "Blue",
    detail: "Rota 22",
    teamIds: [],
    checkpointId: "viridian-forest",
    sprite: "/journey/blue.png",
  },
  {
    id: "blue-cerulean",
    label: "Blue",
    detail: "Cerulean",
    teamIds: [],
    checkpointId: "cerulean",
    sprite: "/journey/blue.png",
  },
  {
    id: "blue-anne",
    label: "Blue",
    detail: "S.S. Anne",
    teamIds: [],
    checkpointId: "vermilion",
    sprite: "/journey/blue.png",
  },
  {
    id: "blue-tower",
    label: "Blue",
    detail: "Torre Pokémon",
    teamIds: [],
    checkpointId: "fuchsia",
    sprite: "/journey/blue.png",
  },
  {
    id: "blue-silph",
    label: "Blue",
    detail: "Silph Co.",
    teamIds: [],
    checkpointId: "saffron",
    sprite: "/journey/blue.png",
  },
  {
    id: "blue-route-22-league",
    label: "Blue",
    detail: "Rota 22 · Liga",
    teamIds: [],
    checkpointId: "league",
    sprite: "/journey/blue.png",
  },
  {
    id: "blue-champion",
    label: "Blue",
    detail: "Liga Pokémon",
    teamIds: [],
    checkpointId: "league",
    sprite: "/journey/blue.png",
  },
];

const GAMES = new Set<JourneyGameId>(JOURNEY_GAMES.map((game) => game.id));

export function allowlistFor(selection: JourneySelection): readonly number[] | null {
  if (!selection.gameId || !selection.checkpointId) return null;
  const checkpoint = JOURNEY_CHECKPOINTS.find((item) => item.id === selection.checkpointId);
  return checkpoint?.speciesByGame[selection.gameId] ?? null;
}

export function selectGame(
  gameId: JourneyGameId,
  current: JourneySelection = JOURNEY_NONE,
): JourneySelection {
  if (current.gameId && GAMES.has(current.gameId) && GAMES.has(gameId)) {
    return { ...current, gameId };
  }
  return { gameId, checkpointId: null, battleId: null, starterId: null };
}

export function selectCheckpoint(
  current: JourneySelection,
  checkpointId: JourneyCheckpointId | null,
): JourneySelection {
  return {
    gameId: current.gameId,
    checkpointId,
    battleId: current.battleId,
    starterId: current.starterId,
  };
}

export function selectBattle(
  battleId: JourneyBattleId,
  gameId: JourneyGameId | null = "firered",
): JourneySelection {
  const battle = JOURNEY_BATTLES.find((item) => item.id === battleId);
  if (!battle || !gameId) return JOURNEY_NONE;
  return {
    gameId,
    checkpointId: battle.checkpointId,
    battleId: battle.id,
    starterId: null,
  };
}

export function selectStarter(
  current: JourneySelection,
  starterId: JourneyStarterId,
): JourneySelection {
  return { ...current, starterId };
}

export function clearBattle(current: JourneySelection): JourneySelection {
  return { ...current, battleId: null };
}

export function teamIdsForBattle(
  battleId: JourneyBattleId | null,
  starterId: JourneyStarterId | null = null,
): readonly number[] | null {
  if (!battleId) return null;
  if (Object.hasOwn(BLUE_TEAMS, battleId)) {
    if (!starterId) return null;
    return BLUE_TEAMS[battleId as BlueBattleId][starterId];
  }
  return JOURNEY_BATTLES.find((item) => item.id === battleId)?.teamIds ?? null;
}

function parseGame(value: unknown): JourneyGameId | null {
  if (value === "firered" || value === "leafgreen") return value;
  if (value === "firered-leafgreen") return "firered";
  return null;
}

function parseCheckpoint(value: unknown): JourneyCheckpointId | null {
  if (
    value === "pallet" ||
    value === "viridian-forest" ||
    value === "cerulean" ||
    value === "vermilion" ||
    value === "celadon" ||
    value === "fuchsia" ||
    value === "saffron" ||
    value === "cinnabar" ||
    value === "viridian-gym" ||
    value === "league" ||
    value === "mt-ember"
  ) {
    return value;
  }
  return null;
}

function parseStarter(value: unknown): JourneyStarterId | null {
  if (value === "bulbasaur" || value === "charmander" || value === "squirtle") return value;
  return null;
}

function parseBattle(value: unknown): JourneyBattleId | null {
  if (
    value === "brock" ||
    value === "misty" ||
    value === "surge" ||
    value === "erika" ||
    value === "koga" ||
    value === "sabrina" ||
    value === "blaine" ||
    value === "giovanni" ||
    value === "lorelei" ||
    value === "bruno" ||
    value === "agatha" ||
    value === "lance" ||
    value === "blue-lab" ||
    value === "blue-route-22" ||
    value === "blue-cerulean" ||
    value === "blue-anne" ||
    value === "blue-tower" ||
    value === "blue-silph" ||
    value === "blue-route-22-league" ||
    value === "blue-champion"
  ) {
    return value;
  }
  return null;
}

export function parseJourney(raw: string | null): JourneySelection {
  if (!raw || raw === "off") return JOURNEY_NONE;
  try {
    const data = JSON.parse(raw) as Partial<JourneySelection>;
    const gameId = parseGame(data.gameId);
    if (!gameId) return JOURNEY_NONE;
    return {
      gameId,
      checkpointId: parseCheckpoint(data.checkpointId),
      battleId: parseBattle(data.battleId),
      starterId: parseStarter(data.starterId),
    };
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
