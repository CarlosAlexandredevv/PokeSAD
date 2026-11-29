import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import {
  BROCK_TEAM_IDS,
  CELADON_FIRERED_IDS,
  CELADON_LEAFGREEN_IDS,
  CERULEAN_FIRERED_IDS,
  CERULEAN_LEAFGREEN_IDS,
  JOURNEY_BATTLES,
  JOURNEY_EMPTY_MESSAGE,
  JOURNEY_NONE,
  ERIKA_TEAM_IDS,
  FUCHSIA_FIRERED_IDS,
  FUCHSIA_LEAFGREEN_IDS,
  KOGA_TEAM_IDS,
  MISTY_TEAM_IDS,
  BLAINE_TEAM_IDS,
  CINNABAR_FIRERED_IDS,
  CINNABAR_LEAFGREEN_IDS,
  AGATHA_TEAM_IDS,
  BRUNO_TEAM_IDS,
  GIOVANNI_TEAM_IDS,
  LANCE_TEAM_IDS,
  LEAGUE_FIRERED_IDS,
  LEAGUE_LEAFGREEN_IDS,
  MT_EMBER_FIRERED_IDS,
  MT_EMBER_LEAFGREEN_IDS,
  LORELEI_TEAM_IDS,
  SABRINA_TEAM_IDS,
  SAFFRON_FIRERED_IDS,
  SAFFRON_LEAFGREEN_IDS,
  SURGE_TEAM_IDS,
  VERMILION_FIRERED_IDS,
  VERMILION_LEAFGREEN_IDS,
  VIRIDIAN_FOREST_IDS,
  VIRIDIAN_GYM_FIRERED_IDS,
  VIRIDIAN_GYM_LEAFGREEN_IDS,
  allowlistFor,
  clearBattle,
  journeyExhausted,
  parseJourney,
  selectBattle,
  selectCheckpoint,
  selectGame,
  selectStarter,
  serializeJourney,
  teamIdsForBattle,
} from "./journey.ts";

const EXCLUDED = [1, 4, 7, 26, 29, 32, 74, 76, 95];

test("Floresta de Viridian lista quem dá para conseguir e deixa de fora o resto do começo", () => {
  assert.deepEqual(
    [...VIRIDIAN_FOREST_IDS],
    [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 25, 56, 57],
  );
  for (const id of EXCLUDED) {
    assert.equal(VIRIDIAN_FOREST_IDS.includes(id), false, `id ${id} não entra no marco`);
  }
});

test("Brock de FireRed e LeafGreen é Geodude e Onix, e liga o marco da floresta", () => {
  assert.deepEqual([...BROCK_TEAM_IDS], [74, 95]);
  assert.deepEqual(selectBattle("brock"), {
    gameId: "firered",
    checkpointId: "viridian-forest",
    battleId: "brock",
    starterId: null,
  });
  assert.deepEqual(allowlistFor(selectBattle("brock")), VIRIDIAN_FOREST_IDS);
  assert.deepEqual(allowlistFor(selectBattle("brock", "leafgreen")), VIRIDIAN_FOREST_IDS);
});

test("sem jogo o allowlist fica desligado", () => {
  assert.equal(allowlistFor(JOURNEY_NONE), null);
  assert.equal(allowlistFor(selectGame("firered")), null);
});

test("desligar o marco depois do Brock mantém a luta e solta a Pokédex", () => {
  const next = selectCheckpoint(selectBattle("brock"), null);
  assert.equal(next.battleId, "brock");
  assert.equal(next.checkpointId, null);
  assert.equal(allowlistFor(next), null);
});

test("montar na mão tira a luta e preserva jogo e marco", () => {
  const next = clearBattle(selectBattle("brock"));
  assert.deepEqual(next, {
    gameId: "firered",
    checkpointId: "viridian-forest",
    battleId: null,
    starterId: null,
  });
});

test("localStorage inválido volta para Nenhum e a escolha válida faz a volta", () => {
  assert.deepEqual(parseJourney(null), JOURNEY_NONE);
  assert.deepEqual(parseJourney("off"), JOURNEY_NONE);
  assert.deepEqual(parseJourney("{"), JOURNEY_NONE);
  assert.deepEqual(parseJourney(JSON.stringify({ gameId: "emerald" })), JOURNEY_NONE);

  const chosen = selectCheckpoint(selectGame("firered"), "viridian-forest");
  assert.deepEqual(parseJourney(serializeJourney(chosen)), chosen);
  assert.equal(serializeJourney(JOURNEY_NONE), "off");
});

test("o inicial entra na escolha e uma gravação antiga segue sem ele", () => {
  const withStarter = selectStarter(selectGame("firered"), "charmander");
  assert.equal(withStarter.starterId, "charmander");
  assert.equal(withStarter.checkpointId, null);
  assert.deepEqual(parseJourney(serializeJourney(withStarter)), withStarter);
  assert.equal(
    parseJourney(
      JSON.stringify({ gameId: "leafgreen", checkpointId: "league", battleId: "lance" }),
    ).starterId,
    null,
  );
  const kept = selectGame("leafgreen", withStarter);
  assert.equal(kept.starterId, "charmander");
  assert.equal(kept.gameId, "leafgreen");
});

test("escolha antiga de FireRed / LeafGreen volta como FireRed", () => {
  assert.deepEqual(
    parseJourney(
      JSON.stringify({
        gameId: "firered-leafgreen",
        checkpointId: "viridian-forest",
        battleId: "brock",
      }),
    ),
    {
      gameId: "firered",
      checkpointId: "viridian-forest",
      battleId: "brock",
      starterId: null,
    },
  );
});

test("Misty é Staryu e Starmie, liga Cerulean e conserva a versão", () => {
  assert.deepEqual([...MISTY_TEAM_IDS], [120, 121]);
  assert.deepEqual(selectBattle("misty", "leafgreen"), {
    gameId: "leafgreen",
    checkpointId: "cerulean",
    battleId: "misty",
    starterId: null,
  });
  assert.deepEqual(teamIdsForBattle("misty"), MISTY_TEAM_IDS);
  assert.equal(teamIdsForBattle(null), null);
});

test("trocar entre FireRed e LeafGreen conserva marco e luta", () => {
  const misty = selectBattle("misty", "firered");
  const leaf = selectGame("leafgreen", misty);
  assert.equal(leaf.gameId, "leafgreen");
  assert.equal(leaf.checkpointId, "cerulean");
  assert.equal(leaf.battleId, "misty");
  assert.equal(selectGame("firered").checkpointId, null);
});

const CERULEAN_OUT = [1, 4, 7, 45, 54, 60, 65, 71, 72, 76, 79, 95, 98, 116, 118, 130, 169, 182];

test("Cerulean separa FireRed e LeafGreen e deixa Gyarados de fora", () => {
  for (const id of VIRIDIAN_FOREST_IDS) {
    assert.equal(CERULEAN_FIRERED_IDS.includes(id), true, `id ${id} continua no FireRed`);
    assert.equal(CERULEAN_LEAFGREEN_IDS.includes(id), true, `id ${id} continua no LeafGreen`);
  }
  for (const id of [23, 24, 43, 44, 29, 31, 32, 34, 35, 36, 39, 40, 41, 42, 46, 47, 63, 64, 74, 75, 129]) {
    assert.equal(CERULEAN_FIRERED_IDS.includes(id), true, `id ${id} entra no FireRed`);
  }
  for (const id of [27, 28, 69, 70]) {
    assert.equal(CERULEAN_LEAFGREEN_IDS.includes(id), true, `id ${id} entra no LeafGreen`);
    assert.equal(CERULEAN_FIRERED_IDS.includes(id), false, `id ${id} não entra no FireRed`);
  }
  for (const id of [23, 24, 43, 44]) {
    assert.equal(CERULEAN_LEAFGREEN_IDS.includes(id), false, `id ${id} não entra no LeafGreen`);
  }
  for (const id of CERULEAN_OUT) {
    assert.equal(CERULEAN_FIRERED_IDS.includes(id), false, `id ${id} fora do FireRed`);
    assert.equal(CERULEAN_LEAFGREEN_IDS.includes(id), false, `id ${id} fora do LeafGreen`);
  }
  assert.deepEqual(allowlistFor(selectBattle("misty", "firered")), CERULEAN_FIRERED_IDS);
  assert.deepEqual(allowlistFor(selectBattle("misty", "leafgreen")), CERULEAN_LEAFGREEN_IDS);
});

test("Lt. Surge é Voltorb, Pikachu e Raichu e liga Vermilion", () => {
  assert.deepEqual([...SURGE_TEAM_IDS], [100, 25, 26]);
  assert.deepEqual(selectBattle("surge", "leafgreen"), {
    gameId: "leafgreen",
    checkpointId: "vermilion",
    battleId: "surge",
    starterId: null,
  });
  assert.deepEqual(teamIdsForBattle("surge"), SURGE_TEAM_IDS);
});

const VERMILION_IN = [50, 51, 52, 53, 83, 96, 97];
const VERMILION_OUT = [26, 37, 58, 90, 100, 101, 116, 130];

test("Vermilion soma o caminho até a cidade e deixa Voltorb e Raichu de fora", () => {
  for (const id of CERULEAN_FIRERED_IDS) {
    assert.equal(VERMILION_FIRERED_IDS.includes(id), true, `id ${id} continua no FireRed`);
  }
  for (const id of CERULEAN_LEAFGREEN_IDS) {
    assert.equal(VERMILION_LEAFGREEN_IDS.includes(id), true, `id ${id} continua no LeafGreen`);
  }
  for (const id of VERMILION_IN) {
    assert.equal(VERMILION_FIRERED_IDS.includes(id), true, `id ${id} entra no FireRed`);
    assert.equal(VERMILION_LEAFGREEN_IDS.includes(id), true, `id ${id} entra no LeafGreen`);
  }
  for (const id of [23, 43]) {
    assert.equal(VERMILION_LEAFGREEN_IDS.includes(id), false, `id ${id} continua fora do LeafGreen`);
  }
  for (const id of [27, 69]) {
    assert.equal(VERMILION_FIRERED_IDS.includes(id), false, `id ${id} continua fora do FireRed`);
  }
  for (const id of VERMILION_OUT) {
    assert.equal(VERMILION_FIRERED_IDS.includes(id), false, `id ${id} fora do FireRed`);
    assert.equal(VERMILION_LEAFGREEN_IDS.includes(id), false, `id ${id} fora do LeafGreen`);
  }
  assert.deepEqual(allowlistFor(selectBattle("surge", "firered")), VERMILION_FIRERED_IDS);
  assert.deepEqual(allowlistFor(selectBattle("surge", "leafgreen")), VERMILION_LEAFGREEN_IDS);
});

test("Erika é Victreebel, Tangela e Vileplume e liga Celadon", () => {
  assert.deepEqual([...ERIKA_TEAM_IDS], [71, 114, 45]);
  assert.deepEqual(selectBattle("erika", "firered"), {
    gameId: "firered",
    checkpointId: "celadon",
    battleId: "erika",
    starterId: null,
  });
  assert.deepEqual(teamIdsForBattle("erika"), ERIKA_TEAM_IDS);
});

const CELADON_IN = [26, 48, 49, 66, 67, 84, 85, 95, 100, 101, 133, 134, 135, 136];
const CELADON_OUT = [68, 88, 92, 93, 94, 104, 105, 109, 114, 123, 127, 130, 137, 143, 147, 182, 196, 197, 208];

test("Celadon abre as pedras da loja e deixa a Torre e o Tangela de fora", () => {
  for (const id of VERMILION_FIRERED_IDS) {
    assert.equal(CELADON_FIRERED_IDS.includes(id), true, `id ${id} continua no FireRed`);
  }
  for (const id of VERMILION_LEAFGREEN_IDS) {
    assert.equal(CELADON_LEAFGREEN_IDS.includes(id), true, `id ${id} continua no LeafGreen`);
  }
  for (const id of CELADON_IN) {
    assert.equal(CELADON_FIRERED_IDS.includes(id), true, `id ${id} entra no FireRed`);
    assert.equal(CELADON_LEAFGREEN_IDS.includes(id), true, `id ${id} entra no LeafGreen`);
  }
  for (const id of [45, 58, 59]) {
    assert.equal(CELADON_FIRERED_IDS.includes(id), true, `id ${id} entra no FireRed`);
    assert.equal(CELADON_LEAFGREEN_IDS.includes(id), false, `id ${id} não entra no LeafGreen`);
  }
  for (const id of [37, 38, 71]) {
    assert.equal(CELADON_LEAFGREEN_IDS.includes(id), true, `id ${id} entra no LeafGreen`);
    assert.equal(CELADON_FIRERED_IDS.includes(id), false, `id ${id} não entra no FireRed`);
  }
  for (const id of CELADON_OUT) {
    assert.equal(CELADON_FIRERED_IDS.includes(id), false, `id ${id} fora do FireRed`);
    assert.equal(CELADON_LEAFGREEN_IDS.includes(id), false, `id ${id} fora do LeafGreen`);
  }
  assert.deepEqual(allowlistFor(selectBattle("erika", "firered")), CELADON_FIRERED_IDS);
  assert.deepEqual(allowlistFor(selectBattle("erika", "leafgreen")), CELADON_LEAFGREEN_IDS);
});

test("Koga repete Koffing e liga Fuchsia", () => {
  assert.deepEqual([...KOGA_TEAM_IDS], [109, 89, 109, 110]);
  assert.deepEqual(selectBattle("koga", "leafgreen"), {
    gameId: "leafgreen",
    checkpointId: "fuchsia",
    battleId: "koga",
    starterId: null,
  });
  assert.deepEqual(teamIdsForBattle("koga"), KOGA_TEAM_IDS);
});

const FUCHSIA_IN = [92, 93, 104, 105, 132, 143];
const FUCHSIA_OUT = [88, 89, 94, 102, 108, 109, 110, 111, 113, 115, 123, 127, 128, 130];

test("Fuchsia abre a torre e o Snorlax e deixa o Safari e o Koffing de fora", () => {
  for (const id of CELADON_FIRERED_IDS) {
    assert.equal(FUCHSIA_FIRERED_IDS.includes(id), true, `id ${id} continua no FireRed`);
  }
  for (const id of CELADON_LEAFGREEN_IDS) {
    assert.equal(FUCHSIA_LEAFGREEN_IDS.includes(id), true, `id ${id} continua no LeafGreen`);
  }
  for (const id of FUCHSIA_IN) {
    assert.equal(FUCHSIA_FIRERED_IDS.includes(id), true, `id ${id} entra no FireRed`);
    assert.equal(FUCHSIA_LEAFGREEN_IDS.includes(id), true, `id ${id} entra no LeafGreen`);
  }
  for (const id of FUCHSIA_OUT) {
    assert.equal(FUCHSIA_FIRERED_IDS.includes(id), false, `id ${id} fora do FireRed`);
    assert.equal(FUCHSIA_LEAFGREEN_IDS.includes(id), false, `id ${id} fora do LeafGreen`);
  }
  assert.deepEqual(allowlistFor(selectBattle("koga", "firered")), FUCHSIA_FIRERED_IDS);
  assert.deepEqual(allowlistFor(selectBattle("koga", "leafgreen")), FUCHSIA_LEAFGREEN_IDS);
});

test("Sabrina é Kadabra, Mr. Mime, Venomoth e Alakazam e liga Saffron", () => {
  assert.deepEqual([...SABRINA_TEAM_IDS], [64, 122, 49, 65]);
  assert.deepEqual(selectBattle("sabrina", "firered"), {
    gameId: "firered",
    checkpointId: "saffron",
    battleId: "sabrina",
    starterId: null,
  });
  assert.deepEqual(teamIdsForBattle("sabrina"), SABRINA_TEAM_IDS);
});

const SAFFRON_IN = [72, 73, 109, 110, 122, 131];
const SAFFRON_OUT = [65, 86, 87, 88, 89, 106, 107, 130];

test("Saffron abre o Surfe e o Lapras e deixa o Alakazam de fora", () => {
  for (const id of FUCHSIA_FIRERED_IDS) {
    assert.equal(SAFFRON_FIRERED_IDS.includes(id), true, `id ${id} continua no FireRed`);
  }
  for (const id of FUCHSIA_LEAFGREEN_IDS) {
    assert.equal(SAFFRON_LEAFGREEN_IDS.includes(id), true, `id ${id} continua no LeafGreen`);
  }
  for (const id of SAFFRON_IN) {
    assert.equal(SAFFRON_FIRERED_IDS.includes(id), true, `id ${id} entra no FireRed`);
    assert.equal(SAFFRON_LEAFGREEN_IDS.includes(id), true, `id ${id} entra no LeafGreen`);
  }
  for (const id of [54, 55]) {
    assert.equal(SAFFRON_FIRERED_IDS.includes(id), true, `id ${id} entra no FireRed`);
    assert.equal(SAFFRON_LEAFGREEN_IDS.includes(id), false, `id ${id} não entra no LeafGreen`);
  }
  for (const id of [79, 80]) {
    assert.equal(SAFFRON_LEAFGREEN_IDS.includes(id), true, `id ${id} entra no LeafGreen`);
    assert.equal(SAFFRON_FIRERED_IDS.includes(id), false, `id ${id} não entra no FireRed`);
  }
  for (const id of SAFFRON_OUT) {
    assert.equal(SAFFRON_FIRERED_IDS.includes(id), false, `id ${id} fora do FireRed`);
    assert.equal(SAFFRON_LEAFGREEN_IDS.includes(id), false, `id ${id} fora do LeafGreen`);
  }
  assert.deepEqual(allowlistFor(selectBattle("sabrina", "firered")), SAFFRON_FIRERED_IDS);
  assert.deepEqual(allowlistFor(selectBattle("sabrina", "leafgreen")), SAFFRON_LEAFGREEN_IDS);
});

test("Blaine é Growlithe, Ponyta, Rapidash e Arcanine e liga Cinnabar", () => {
  assert.deepEqual([...BLAINE_TEAM_IDS], [58, 77, 78, 59]);
  assert.deepEqual(selectBattle("blaine", "leafgreen"), {
    gameId: "leafgreen",
    checkpointId: "cinnabar",
    battleId: "blaine",
    starterId: null,
  });
  assert.deepEqual(teamIdsForBattle("blaine"), BLAINE_TEAM_IDS);
});

const CINNABAR_IN = [86, 87, 88, 89, 98, 99, 114, 116, 117];
const CINNABAR_OUT = [77, 78, 130, 138, 140, 142, 144, 230];

test("Cinnabar abre a mansão e o Tangela e deixa Ponyta de fora", () => {
  for (const id of SAFFRON_FIRERED_IDS) {
    assert.equal(CINNABAR_FIRERED_IDS.includes(id), true, `id ${id} continua no FireRed`);
  }
  for (const id of SAFFRON_LEAFGREEN_IDS) {
    assert.equal(CINNABAR_LEAFGREEN_IDS.includes(id), true, `id ${id} continua no LeafGreen`);
  }
  for (const id of CINNABAR_IN) {
    assert.equal(CINNABAR_FIRERED_IDS.includes(id), true, `id ${id} entra no FireRed`);
    assert.equal(CINNABAR_LEAFGREEN_IDS.includes(id), true, `id ${id} entra no LeafGreen`);
  }
  for (const id of [58, 59]) {
    assert.equal(CINNABAR_FIRERED_IDS.includes(id), true, `id ${id} continua no FireRed`);
    assert.equal(CINNABAR_LEAFGREEN_IDS.includes(id), false, `id ${id} continua fora do LeafGreen`);
  }
  for (const id of CINNABAR_OUT) {
    assert.equal(CINNABAR_FIRERED_IDS.includes(id), false, `id ${id} fora do FireRed`);
    assert.equal(CINNABAR_LEAFGREEN_IDS.includes(id), false, `id ${id} fora do LeafGreen`);
  }
  assert.deepEqual(allowlistFor(selectBattle("blaine", "firered")), CINNABAR_FIRERED_IDS);
  assert.deepEqual(allowlistFor(selectBattle("blaine", "leafgreen")), CINNABAR_LEAFGREEN_IDS);
});

test("Giovanni repete Rhyhorn e liga o ginásio de Viridian", () => {
  assert.deepEqual([...GIOVANNI_TEAM_IDS], [111, 51, 31, 34, 111]);
  assert.deepEqual(selectBattle("giovanni", "firered"), {
    gameId: "firered",
    checkpointId: "viridian-gym",
    battleId: "giovanni",
    starterId: null,
  });
  assert.deepEqual(teamIdsForBattle("giovanni"), GIOVANNI_TEAM_IDS);
});

const VIRIDIAN_GYM_IN = [77, 78, 102, 103, 111, 112, 113, 115, 128, 206];
const VIRIDIAN_GYM_OUT = [144, 218, 246];

test("o ginásio de Viridian abre a Safari e a Kindle Road", () => {
  for (const id of CINNABAR_FIRERED_IDS) {
    assert.equal(VIRIDIAN_GYM_FIRERED_IDS.includes(id), true, `id ${id} continua no FireRed`);
  }
  for (const id of CINNABAR_LEAFGREEN_IDS) {
    assert.equal(VIRIDIAN_GYM_LEAFGREEN_IDS.includes(id), true, `id ${id} continua no LeafGreen`);
  }
  for (const id of VIRIDIAN_GYM_IN) {
    assert.equal(VIRIDIAN_GYM_FIRERED_IDS.includes(id), true, `id ${id} entra no FireRed`);
    assert.equal(VIRIDIAN_GYM_LEAFGREEN_IDS.includes(id), true, `id ${id} entra no LeafGreen`);
  }
  assert.equal(VIRIDIAN_GYM_FIRERED_IDS.includes(123), true);
  assert.equal(VIRIDIAN_GYM_LEAFGREEN_IDS.includes(123), false);
  assert.equal(VIRIDIAN_GYM_LEAFGREEN_IDS.includes(126), true);
  assert.equal(VIRIDIAN_GYM_LEAFGREEN_IDS.includes(127), true);
  assert.equal(VIRIDIAN_GYM_FIRERED_IDS.includes(126), false);
  assert.equal(VIRIDIAN_GYM_FIRERED_IDS.includes(127), false);
  for (const id of VIRIDIAN_GYM_OUT) {
    assert.equal(VIRIDIAN_GYM_FIRERED_IDS.includes(id), false, `id ${id} fora do FireRed`);
    assert.equal(VIRIDIAN_GYM_LEAFGREEN_IDS.includes(id), false, `id ${id} fora do LeafGreen`);
  }
  assert.deepEqual(allowlistFor(selectBattle("giovanni", "firered")), VIRIDIAN_GYM_FIRERED_IDS);
  assert.deepEqual(allowlistFor(selectBattle("giovanni", "leafgreen")), VIRIDIAN_GYM_LEAFGREEN_IDS);
});

test("Lorelei é Dewgong, Cloyster, Slowbro, Jynx e Lapras e liga a Liga", () => {
  assert.deepEqual([...LORELEI_TEAM_IDS], [87, 91, 80, 124, 131]);
  assert.deepEqual(selectBattle("lorelei", "leafgreen"), {
    gameId: "leafgreen",
    checkpointId: "league",
    battleId: "lorelei",
    starterId: null,
  });
  assert.deepEqual(teamIdsForBattle("lorelei"), LORELEI_TEAM_IDS);
  assert.deepEqual(
    parseJourney(serializeJourney(selectBattle("lorelei", "firered"))),
    selectBattle("lorelei", "firered"),
  );
});

test("Bruno repete Onix e liga a Liga", () => {
  assert.deepEqual([...BRUNO_TEAM_IDS], [95, 107, 106, 95, 68]);
  assert.deepEqual(selectBattle("bruno", "firered"), {
    gameId: "firered",
    checkpointId: "league",
    battleId: "bruno",
    starterId: null,
  });
  assert.deepEqual(teamIdsForBattle("bruno"), BRUNO_TEAM_IDS);
});

test("Agatha repete Gengar e liga a Liga", () => {
  assert.deepEqual([...AGATHA_TEAM_IDS], [94, 42, 93, 24, 94]);
  assert.deepEqual(selectBattle("agatha", "leafgreen"), {
    gameId: "leafgreen",
    checkpointId: "league",
    battleId: "agatha",
    starterId: null,
  });
  assert.deepEqual(teamIdsForBattle("agatha"), AGATHA_TEAM_IDS);
});

test("Lance é Gyarados, dois Dragonair, Aerodactyl e Dragonite e liga a Liga", () => {
  assert.deepEqual([...LANCE_TEAM_IDS], [130, 148, 148, 142, 149]);
  assert.deepEqual(selectBattle("lance", "firered"), {
    gameId: "firered",
    checkpointId: "league",
    battleId: "lance",
    starterId: null,
  });
  assert.deepEqual(teamIdsForBattle("lance"), LANCE_TEAM_IDS);
});

const LEAGUE_OUT = [68, 76, 91, 94, 106, 107, 124, 130, 142, 146, 147, 148, 149];

test("a Liga conserva o marco de Viridian e deixa troca, pesca e fósseis de fora", () => {
  assert.deepEqual(LEAGUE_FIRERED_IDS, VIRIDIAN_GYM_FIRERED_IDS);
  assert.deepEqual(LEAGUE_LEAFGREEN_IDS, VIRIDIAN_GYM_LEAFGREEN_IDS);
  for (const id of LEAGUE_OUT) {
    assert.equal(LEAGUE_FIRERED_IDS.includes(id), false, `id ${id} fora do FireRed`);
    assert.equal(LEAGUE_LEAFGREEN_IDS.includes(id), false, `id ${id} fora do LeafGreen`);
  }
  assert.deepEqual(allowlistFor(selectBattle("lance", "firered")), LEAGUE_FIRERED_IDS);
  assert.deepEqual(allowlistFor(selectBattle("lorelei", "leafgreen")), LEAGUE_LEAFGREEN_IDS);
});

const MT_EMBER_IN = [218, 219];
const MT_EMBER_OUT = [146, 194, 220, 246];

test("o interior do Mt. Ember abre o Slugma e deixa o Moltres e as ilhas seguintes de fora", () => {
  for (const id of LEAGUE_FIRERED_IDS) {
    assert.equal(MT_EMBER_FIRERED_IDS.includes(id), true, `id ${id} continua no FireRed`);
  }
  for (const id of LEAGUE_LEAFGREEN_IDS) {
    assert.equal(MT_EMBER_LEAFGREEN_IDS.includes(id), true, `id ${id} continua no LeafGreen`);
  }
  for (const id of MT_EMBER_IN) {
    assert.equal(MT_EMBER_FIRERED_IDS.includes(id), true, `id ${id} entra no FireRed`);
    assert.equal(MT_EMBER_LEAFGREEN_IDS.includes(id), true, `id ${id} entra no LeafGreen`);
  }
  for (const id of [123]) {
    assert.equal(MT_EMBER_FIRERED_IDS.includes(id), true, `id ${id} continua no FireRed`);
    assert.equal(MT_EMBER_LEAFGREEN_IDS.includes(id), false, `id ${id} continua fora do LeafGreen`);
  }
  for (const id of MT_EMBER_OUT) {
    assert.equal(MT_EMBER_FIRERED_IDS.includes(id), false, `id ${id} fora do FireRed`);
    assert.equal(MT_EMBER_LEAFGREEN_IDS.includes(id), false, `id ${id} fora do LeafGreen`);
  }
  const firered = selectCheckpoint(selectGame("firered"), "mt-ember");
  const leafgreen = selectCheckpoint(selectGame("leafgreen"), "mt-ember");
  assert.equal(firered.battleId, null);
  assert.deepEqual(allowlistFor(firered), MT_EMBER_FIRERED_IDS);
  assert.deepEqual(allowlistFor(leafgreen), MT_EMBER_LEAFGREEN_IDS);
  assert.deepEqual(parseJourney(serializeJourney(firered)), firered);
});

test("o Blue no laboratório depende do inicial e não libera espécie", () => {
  assert.deepEqual(teamIdsForBattle("blue-lab", "bulbasaur"), [4]);
  assert.deepEqual(teamIdsForBattle("blue-lab", "charmander"), [7]);
  assert.deepEqual(teamIdsForBattle("blue-lab", "squirtle"), [1]);
  assert.equal(teamIdsForBattle("blue-lab", null), null);
  assert.deepEqual(allowlistFor(selectBattle("blue-lab", "firered")), []);
  assert.deepEqual(allowlistFor(selectBattle("blue-lab", "leafgreen")), []);
});

test("o Blue na primeira Rota 22 liga a floresta", () => {
  assert.deepEqual(teamIdsForBattle("blue-route-22", "bulbasaur"), [16, 4]);
  assert.deepEqual(teamIdsForBattle("blue-route-22", "charmander"), [16, 7]);
  assert.deepEqual(teamIdsForBattle("blue-route-22", "squirtle"), [16, 1]);
  assert.equal(selectBattle("blue-route-22").checkpointId, "viridian-forest");
});

test("o Blue em Cerulean depende do inicial e liga o marco de Cerulean", () => {
  assert.deepEqual(teamIdsForBattle("blue-cerulean", "bulbasaur"), [17, 63, 19, 4]);
  assert.deepEqual(teamIdsForBattle("blue-cerulean", "charmander"), [17, 63, 19, 7]);
  assert.deepEqual(teamIdsForBattle("blue-cerulean", "squirtle"), [17, 63, 19, 1]);
  assert.equal(teamIdsForBattle("blue-cerulean", null), null);
  assert.deepEqual(selectBattle("blue-cerulean", "firered"), {
    gameId: "firered",
    checkpointId: "cerulean",
    battleId: "blue-cerulean",
    starterId: null,
  });
});

test("o Blue no navio liga Vermilion", () => {
  assert.deepEqual(teamIdsForBattle("blue-anne", "bulbasaur"), [17, 20, 64, 5]);
  assert.deepEqual(teamIdsForBattle("blue-anne", "charmander"), [17, 20, 64, 8]);
  assert.deepEqual(teamIdsForBattle("blue-anne", "squirtle"), [17, 20, 64, 2]);
  assert.equal(selectBattle("blue-anne", "leafgreen").checkpointId, "vermilion");
});

test("o Blue na torre liga Fuchsia", () => {
  assert.deepEqual(teamIdsForBattle("blue-tower", "bulbasaur"), [17, 102, 130, 64, 5]);
  assert.deepEqual(teamIdsForBattle("blue-tower", "charmander"), [17, 58, 102, 64, 8]);
  assert.deepEqual(teamIdsForBattle("blue-tower", "squirtle"), [17, 130, 58, 64, 2]);
  assert.equal(selectBattle("blue-tower").checkpointId, "fuchsia");
});

test("o Blue na Silph Co. liga Saffron", () => {
  assert.deepEqual(teamIdsForBattle("blue-silph", "bulbasaur"), [18, 102, 130, 65, 6]);
  assert.deepEqual(teamIdsForBattle("blue-silph", "charmander"), [18, 58, 102, 65, 9]);
  assert.deepEqual(teamIdsForBattle("blue-silph", "squirtle"), [18, 130, 58, 65, 3]);
  assert.equal(selectBattle("blue-silph").checkpointId, "saffron");
});

test("o Blue na segunda Rota 22 liga a Liga", () => {
  assert.deepEqual(teamIdsForBattle("blue-route-22-league", "bulbasaur"), [18, 111, 102, 130, 65, 6]);
  assert.deepEqual(teamIdsForBattle("blue-route-22-league", "charmander"), [18, 111, 58, 102, 65, 9]);
  assert.deepEqual(teamIdsForBattle("blue-route-22-league", "squirtle"), [18, 111, 130, 58, 65, 3]);
  assert.equal(selectBattle("blue-route-22-league").checkpointId, "league");
});

test("a primeira final do Blue liga a Liga", () => {
  assert.deepEqual(teamIdsForBattle("blue-champion", "bulbasaur"), [18, 65, 112, 103, 130, 6]);
  assert.deepEqual(teamIdsForBattle("blue-champion", "charmander"), [18, 65, 112, 59, 103, 9]);
  assert.deepEqual(teamIdsForBattle("blue-champion", "squirtle"), [18, 65, 112, 130, 59, 3]);
  assert.equal(teamIdsForBattle("blue-champion", null), null);
  assert.equal(selectBattle("blue-champion", "leafgreen").checkpointId, "league");
});

test("cada luta mostra a foto do líder", () => {
  assert.deepEqual(
    JOURNEY_BATTLES.map((battle) => [battle.id, battle.sprite]),
    [
      ["brock", "/journey/brock.png"],
      ["misty", "/journey/misty.png"],
      ["surge", "/journey/surge.png"],
      ["erika", "/journey/erika.png"],
      ["koga", "/journey/koga.png"],
      ["sabrina", "/journey/sabrina.png"],
      ["blaine", "/journey/blaine.png"],
      ["giovanni", "/journey/giovanni.png"],
      ["lorelei", "/journey/lorelei.png"],
      ["bruno", "/journey/bruno.png"],
      ["agatha", "/journey/agatha.png"],
      ["lance", "/journey/lance.png"],
      ["blue-lab", "/journey/blue.png"],
      ["blue-route-22", "/journey/blue.png"],
      ["blue-cerulean", "/journey/blue.png"],
      ["blue-anne", "/journey/blue.png"],
      ["blue-tower", "/journey/blue.png"],
      ["blue-silph", "/journey/blue.png"],
      ["blue-route-22-league", "/journey/blue.png"],
      ["blue-champion", "/journey/blue.png"],
    ],
  );
  for (const battle of JOURNEY_BATTLES) {
    assert.equal(existsSync(`public${battle.sprite}`), true, battle.sprite);
  }
});

test("allowlist esgotado pelo time é verdadeiro só quando ninguém de fora resta", () => {
  assert.equal(journeyExhausted(null, [10]), false);
  assert.equal(journeyExhausted(VIRIDIAN_FOREST_IDS, [10, 16]), false);
  assert.equal(journeyExhausted(VIRIDIAN_FOREST_IDS, VIRIDIAN_FOREST_IDS), true);
  assert.equal(JOURNEY_EMPTY_MESSAGE.length > 0, true);
});
