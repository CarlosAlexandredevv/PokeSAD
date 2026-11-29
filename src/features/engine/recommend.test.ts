import assert from "node:assert/strict";
import test from "node:test";
import { VIRIDIAN_FOREST_IDS } from "../journey/journey.ts";
import { isEvolution } from "../pokemon/evolutions.ts";
import { getPokemonById } from "../pokemon/pool.ts";
import { getRecommendations } from "./recommend.ts";

function must(id: number) {
  const pokemon = getPokemonById(id);
  if (!pokemon) throw new Error(`Pokémon ${id} fora do pool`);
  return pokemon;
}

const charizard = must(6);
const pikachu = must(25);
const golem = must(76);
const gyarados = must(130);
const chikorita = must(152);

test("box restringe candidatos e deixa de fora quem já está no time", () => {
  const result = getRecommendations([golem], [charizard], "opponent", undefined, 5, [], [76, 130]);
  assert.deepEqual(
    result.ranking.map((item) => item.pokemon.id),
    [130],
  );
});

test("box e região se cruzam", () => {
  const result = getRecommendations(
    [],
    [charizard],
    "opponent",
    undefined,
    5,
    ["johto"],
    [76, chikorita.id],
  );
  assert.deepEqual(
    result.ranking.map((item) => item.pokemon.id),
    [chikorita.id],
  );
});

test("box vazia não completa o time com o dex", () => {
  const result = getRecommendations([pikachu], [charizard], "opponent", undefined, 5, [], []);
  assert.deepEqual(result.ranking, []);
  assert.deepEqual(
    result.fullTeamPreview?.map((pokemon) => pokemon.id),
    [pikachu.id],
  );
});

test("cada linha do ranking padrão (15) traz pelo menos três justificativas", () => {
  const result = getRecommendations([], [charizard], "opponent");
  assert.equal(result.ranking.length, 15);
  for (const row of result.ranking) {
    assert.ok(row.reasons.length >= 3, `${row.pokemon.name} ficou com ${row.reasons.length} justificativas`);
  }
});

test("marco da Floresta de Viridian restringe o ranking contra o Brock", () => {
  const geodude = must(74);
  const onix = must(95);
  const restricted = getRecommendations(
    [],
    [geodude, onix],
    "opponent",
    undefined,
    30,
    [],
    null,
    VIRIDIAN_FOREST_IDS,
  );
  const ids = restricted.ranking.map((item) => item.pokemon.id);
  assert.ok(ids.includes(56), "Mankey entra no ranking");
  for (const id of ids) {
    assert.ok(VIRIDIAN_FOREST_IDS.includes(id), `id ${id} fora do marco`);
  }
  assert.equal(ids.includes(76), false);
  assert.equal(ids.includes(26), false);
  assert.equal(ids.includes(29), false);
  assert.equal(ids.includes(32), false);
  assert.ok(
    restricted.fullTeamPreview?.every((pokemon) => VIRIDIAN_FOREST_IDS.includes(pokemon.id)),
  );

  const open = getRecommendations([], [geodude, onix], "opponent", undefined, 1025);
  assert.ok(open.ranking.some((item) => item.pokemon.id === 76));
  const again = getRecommendations(
    [],
    [geodude, onix],
    "opponent",
    undefined,
    30,
    [],
    null,
    VIRIDIAN_FOREST_IDS,
  );
  assert.deepEqual(
    again.ranking.map((item) => item.pokemon.id),
    ids,
  );
});

test("jornada sem espécie não completa o time com a Pokédex", () => {
  const result = getRecommendations([pikachu], [charizard], "opponent", undefined, 5, [], null, []);
  assert.deepEqual(result.ranking, []);
  assert.deepEqual(
    result.fullTeamPreview?.map((pokemon) => pokemon.id),
    [pikachu.id],
  );
});

test("sem evoluções recomenda a primeira forma e tira quem já é evolução", () => {
  const result = getRecommendations(
    [],
    [charizard],
    "opponent",
    undefined,
    1025,
    [],
    null,
    null,
    true,
  );
  assert.equal(result.ranking.some((row) => row.pokemon.id === 4), true);
  assert.equal(result.ranking.some((row) => row.pokemon.id === 5), false);
  assert.equal(result.ranking.some((row) => row.pokemon.id === 6), false);
  assert.equal(result.ranking.some((row) => row.pokemon.id === golem.id), false);
  assert.equal(result.ranking.some((row) => row.pokemon.id === 74), true);
  for (const row of result.ranking) {
    assert.equal(isEvolution(row.pokemon.id), false, row.pokemon.name);
  }
  assert.ok(result.fullTeamPreview?.every((pokemon) => !isEvolution(pokemon.id)));
});

test("sem box, Golem e Gyarados contra Charizard mantêm o score obrigatório", () => {
  const result = getRecommendations([], [charizard], "opponent", undefined, 1025);
  const byId = new Map(result.ranking.map((item) => [item.pokemon.id, item]));
  const golemRow = byId.get(golem.id);
  const gyaradosRow = byId.get(gyarados.id);
  assert.equal(golemRow?.components.attack, 1);
  assert.equal(golemRow?.components.defense, 0.75);
  assert.equal(golemRow?.components.stats, 0.825);
  assert.equal(golemRow?.score, 86);
  assert.equal(gyaradosRow?.components.attack, 0.75);
  assert.equal(gyaradosRow?.components.defense, 0.5);
  assert.equal(gyaradosRow?.components.stats, 0.9);
  assert.equal(gyaradosRow?.score, 70.75);
  assert.equal(result.fullTeamPreview?.length, 6);
});
