import assert from "node:assert/strict";
import test from "node:test";
import { teamCoverage, teamImpact, teamSwapImpact, teamWeaknesses } from "./coverage.ts";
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

const golem: Pokemon = {
  id: 76,
  name: "Golem",
  types: ["rock", "ground"],
  bst: 495,
  sprite: "",
};

const gyarados: Pokemon = {
  id: 130,
  name: "Gyarados",
  types: ["water", "flying"],
  bst: 540,
  sprite: "",
};

test("teamImpact calcula apenas novos tipos cobertos e fraquezas resolvidas", () => {
  const impact = teamImpact([charizard], blastoise);
  assert.equal(impact.coveredBefore, 5);
  // Blastoise (água) adiciona cobertura contra fogo, terra e pedra
  assert.deepEqual(impact.newlyCovered, ["fire", "ground", "rock"]);
  assert.equal(impact.coveredAfter, 8);
  // Água era fraqueza crítica de Charizard e é resolvida por Blastoise
  assert.deepEqual(impact.resolvedWeaknesses, ["water"]);
  assert.deepEqual(impact.resistedWeaknesses, ["water"]);
  assert.deepEqual(impact.addedWeaknesses, []);
});

test("teamImpact distingue fraqueza atenuada (resisted) de resolvida e detecta novas fraquezas", () => {
  // Charizard + Gyarados: 2 fracos a elétrico e 2 fracos a pedra
  const impact = teamImpact([charizard, gyarados], golem);
  // Golem é imune a elétrico e resiste a pedra, mas 2 > 1 mantém ambas críticas
  assert.deepEqual(impact.resolvedWeaknesses, []);
  assert.equal(impact.resistedWeaknesses.includes("electric"), true);
  assert.equal(impact.resistedWeaknesses.includes("rock"), true);
  // Golem introduz fraqueza crítica a água/grama? Vamos verificar que addedWeaknesses reflete a diferença exata
  const before = new Set(teamWeaknesses([charizard, gyarados]));
  const after = teamWeaknesses([charizard, gyarados, golem]);
  assert.deepEqual(
    impact.addedWeaknesses,
    after.filter((type) => !before.has(type)),
  );
  assert.equal(impact.weaknessesBefore, before.size);
  assert.equal(impact.weaknessesAfter, after.length);
});

const pikachu: Pokemon = {
  id: 25,
  name: "Pikachu",
  types: ["electric"],
  bst: 320,
  sprite: "",
};

const snorlax: Pokemon = {
  id: 143,
  name: "Snorlax",
  types: ["normal"],
  bst: 540,
  sprite: "",
};

const alakazam: Pokemon = {
  id: 65,
  name: "Alakazam",
  types: ["psychic"],
  bst: 500,
  sprite: "",
};

const machamp: Pokemon = {
  id: 68,
  name: "Machamp",
  types: ["fighting"],
  bst: 505,
  sprite: "",
};

const gengar: Pokemon = {
  id: 94,
  name: "Gengar",
  types: ["ghost", "poison"],
  bst: 500,
  sprite: "",
};

test("teamImpact sempre retorna lostCoverage vazio", () => {
  const impact = teamImpact([charizard], blastoise);
  assert.deepEqual(impact.lostCoverage, []);
});

test("teamSwapImpact calcula cobertura ganha, cobertura perdida e fraquezas em troca 6 vs 6", () => {
  const allyTeam = [charizard, blastoise, pikachu, snorlax, alakazam, machamp];
  const nextTeam = [charizard, blastoise, gengar, snorlax, alakazam, machamp];

  const impact = teamSwapImpact(allyTeam, pikachu, gengar);

  assert.equal(impact.coveredBefore, 13);
  assert.equal(impact.coveredAfter, 14);
  assert.deepEqual(impact.lostCoverage, ["water", "flying"]);
  assert.deepEqual(impact.newlyCovered, ["psychic", "ghost", "fairy"]);

  const beforeWeaknesses = teamWeaknesses(allyTeam);
  const afterWeaknesses = teamWeaknesses(nextTeam);
  const beforeWeaknessSet = new Set(beforeWeaknesses);
  const afterWeaknessSet = new Set(afterWeaknesses);

  assert.equal(impact.weaknessesBefore, beforeWeaknesses.length);
  assert.equal(impact.weaknessesAfter, afterWeaknesses.length);
  assert.deepEqual(
    impact.resolvedWeaknesses,
    beforeWeaknesses.filter((atkType) => !afterWeaknessSet.has(atkType)),
  );
  assert.deepEqual(
    impact.addedWeaknesses,
    afterWeaknesses.filter((atkType) => !beforeWeaknessSet.has(atkType)),
  );
  assert.deepEqual(
    impact.resistedWeaknesses,
    beforeWeaknesses.filter((atkType) =>
      atkType === "fighting" ||
      atkType === "bug" ||
      atkType === "grass" ||
      atkType === "poison" ||
      atkType === "fairy" ||
      atkType === "normal",
    ),
  );
});
