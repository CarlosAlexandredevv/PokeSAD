import assert from "node:assert/strict";
import test from "node:test";
import { filterPokemon } from "./filter.ts";
import type { Pokemon } from "./pool.ts";

const pool: Pokemon[] = [
  { id: 1, name: "bulbasaur", types: ["grass", "poison"], bst: 318, sprite: "" },
  { id: 4, name: "charmander", types: ["fire"], bst: 309, sprite: "" },
  { id: 6, name: "charizard", types: ["fire", "flying"], bst: 534, sprite: "" },
  { id: 7, name: "squirtle", types: ["water"], bst: 314, sprite: "" },
  { id: 25, name: "pikachu", types: ["electric"], bst: 320, sprite: "" },
  { id: 152, name: "chikorita", types: ["grass"], bst: 318, sprite: "" },
];

test("sem filtros retorna o pool completo", () => {
  const result = filterPokemon(pool);
  assert.equal(result.length, 6);
});

test("filtra por ID numérico exato", () => {
  const result = filterPokemon(pool, { query: "25" });
  assert.equal(result.length, 1);
  assert.equal(result[0].name, "pikachu");
});

test("filtra por nome parcial", () => {
  const result = filterPokemon(pool, { query: "char" });
  assert.equal(result.length, 2);
  assert.deepEqual(result.map((p) => p.name), ["charmander", "charizard"]);
});

test("filtra por tipo no texto de busca", () => {
  const result = filterPokemon(pool, { query: "fire" });
  assert.equal(result.length, 2);
  assert.deepEqual(result.map((p) => p.name), ["charmander", "charizard"]);
});

test("filtra por selectedType específico", () => {
  const result = filterPokemon(pool, { selectedType: "grass" });
  assert.equal(result.length, 2);
  assert.deepEqual(result.map((p) => p.name), ["bulbasaur", "chikorita"]);
});

test("filtra por região", () => {
  // Johto (id 152..251)
  const result = filterPokemon(pool, { regions: ["johto"] });
  assert.equal(result.length, 1);
  assert.equal(result[0].name, "chikorita");
});

test("ids vazios não restringem o pool", () => {
  const result = filterPokemon(pool, { ids: [] });
  assert.equal(result.length, 6);
});

test("restringe aos ids informados", () => {
  const result = filterPokemon(pool, { ids: [25, 7], query: "s" });
  assert.deepEqual(result.map((pokemon) => pokemon.name), ["squirtle"]);
});

test("combina busca, tipo e região", () => {
  const result = filterPokemon(pool, {
    query: "char",
    selectedType: "flying",
    regions: ["kanto"],
  });
  assert.equal(result.length, 1);
  assert.equal(result[0].name, "charizard");
});

test("sem evoluções deixa a primeira forma e tira quem já é evolução", () => {
  const result = filterPokemon(pool, { withoutEvolutions: true });
  assert.deepEqual(result.map((pokemon) => pokemon.name), [
    "bulbasaur",
    "charmander",
    "squirtle",
    "chikorita",
  ]);
});

test("sem evoluções desligado mantém quem ainda evolui", () => {
  const result = filterPokemon(pool, { withoutEvolutions: false });
  assert.equal(result.some((pokemon) => pokemon.name === "charmander"), true);
});
