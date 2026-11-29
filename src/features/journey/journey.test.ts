import assert from "node:assert/strict";
import test from "node:test";
import {
  BROCK_TEAM_IDS,
  JOURNEY_EMPTY_MESSAGE,
  JOURNEY_NONE,
  VIRIDIAN_FOREST_IDS,
  allowlistFor,
  clearBattle,
  journeyExhausted,
  parseJourney,
  selectBattle,
  selectCheckpoint,
  selectGame,
  serializeJourney,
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
    gameId: "firered-leafgreen",
    checkpointId: "viridian-forest",
    battleId: "brock",
  });
  assert.deepEqual(allowlistFor(selectBattle("brock")), VIRIDIAN_FOREST_IDS);
});

test("sem jogo o allowlist fica desligado", () => {
  assert.equal(allowlistFor(JOURNEY_NONE), null);
  assert.equal(allowlistFor(selectGame("firered-leafgreen")), null);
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
    gameId: "firered-leafgreen",
    checkpointId: "viridian-forest",
    battleId: null,
  });
});

test("localStorage inválido volta para Nenhum e a escolha válida faz a volta", () => {
  assert.deepEqual(parseJourney(null), JOURNEY_NONE);
  assert.deepEqual(parseJourney("off"), JOURNEY_NONE);
  assert.deepEqual(parseJourney("{"), JOURNEY_NONE);
  assert.deepEqual(parseJourney(JSON.stringify({ gameId: "emerald" })), JOURNEY_NONE);

  const chosen = selectCheckpoint(selectGame("firered-leafgreen"), "viridian-forest");
  assert.deepEqual(parseJourney(serializeJourney(chosen)), chosen);
  assert.equal(serializeJourney(JOURNEY_NONE), "off");
});

test("allowlist esgotado pelo time é verdadeiro só quando ninguém de fora resta", () => {
  assert.equal(journeyExhausted(null, [10]), false);
  assert.equal(journeyExhausted(VIRIDIAN_FOREST_IDS, [10, 16]), false);
  assert.equal(journeyExhausted(VIRIDIAN_FOREST_IDS, VIRIDIAN_FOREST_IDS), true);
  assert.equal(JOURNEY_EMPTY_MESSAGE.length > 0, true);
});
