import assert from "node:assert/strict";
import test from "node:test";
import { teamCoverage, teamWeaknesses } from "./coverage.ts";
import { ALL_TYPES } from "./typeChart.ts";
import type { Pokemon } from "../pokemon/pool.ts";

const charizard: Pokemon = {
  id: 6,
  name: "Charizard",
  types: ["fire", "flying"],
  bst: 534,
  sprite: "",
};

const blastoise: Pokemon = {
  id: 9,
  name: "Blastoise",
  types: ["water"],
  bst: 530,
  sprite: "",
};

test("teamCoverage vazio não cobre nenhum tipo e deixa 18 descobertos", () => {
  const result = teamCoverage([]);
  assert.equal(result.covered.size, 0);
  assert.equal(result.uncovered.length, 18);
  assert.deepEqual(result.uncovered, ALL_TYPES);
});

test("teamCoverage com Charizard cobre os tipos atingidos com super efetivo por fogo ou voador", () => {
  const result = teamCoverage([charizard]);
  // Fogo bate em grama, gelo, inseto, aço
  // Voador bate em grama, lutador, inseto
  assert.equal(result.covered.has("grass"), true);
  assert.equal(result.covered.has("ice"), true);
  assert.equal(result.covered.has("bug"), true);
  assert.equal(result.covered.has("steel"), true);
  assert.equal(result.covered.has("fighting"), true);

  // Não cobre água, fogo, elétrico etc.
  assert.equal(result.covered.has("water"), false);
  assert.equal(result.covered.has("electric"), false);
  assert.equal(result.uncovered.includes("water"), true);
});

test("teamWeaknesses vazio não tem fraquezas críticas", () => {
  const weaknesses = teamWeaknesses([]);
  assert.deepEqual(weaknesses, []);
});

test("teamWeaknesses com Charizard identifica pedra, água e elétrico como fraquezas", () => {
  const weaknesses = teamWeaknesses([charizard]);
  assert.equal(weaknesses.includes("rock"), true);
  assert.equal(weaknesses.includes("water"), true);
  assert.equal(weaknesses.includes("electric"), true);
  // Grama e terra não são fraquezas (Charizard resiste ou é imune)
  assert.equal(weaknesses.includes("grass"), false);
  assert.equal(weaknesses.includes("ground"), false);
});

test("teamWeaknesses com Charizard e Blastoise balanceia resistências", () => {
  const weaknesses = teamWeaknesses([charizard, blastoise]);
  // Elétrico bate super efetivo nos dois -> fraqueza crítica
  assert.equal(weaknesses.includes("electric"), true);
  // Pedra bate super efetivo em Charizard e neutro em Blastoise -> 1 fraco > 0 resist -> fraqueza crítica
  assert.equal(weaknesses.includes("rock"), true);
  // Água bate super efetivo em Charizard mas Blastoise resiste -> 1 fraco = 1 resist -> NÃO é fraqueza crítica
  assert.equal(weaknesses.includes("water"), false);
  // Grama bate super efetivo em Blastoise mas Charizard resiste fortemente -> 1 fraco = 1 resist -> NÃO é fraqueza crítica
  assert.equal(weaknesses.includes("grass"), false);
});
