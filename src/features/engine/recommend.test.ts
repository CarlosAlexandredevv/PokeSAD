import assert from "node:assert/strict";
import test from "node:test";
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

test("cada linha do ranking pedido traz pelo menos três justificativas", () => {
  const result = getRecommendations([], [charizard], "opponent", undefined, 5);
  assert.equal(result.ranking.length, 5);
  for (const row of result.ranking) {
    assert.ok(row.reasons.length >= 3, `${row.pokemon.name} ficou com ${row.reasons.length} justificativas`);
  }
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
