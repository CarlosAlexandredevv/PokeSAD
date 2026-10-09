import assert from "node:assert/strict";
import test from "node:test";
import {
  samePokemonIds,
  validatePokemonIds,
  validateTeamCapacity,
  validateTeamName,
} from "./validate.ts";

const known = new Set([1, 4, 7, 25]);
const isKnown = (id: number) => known.has(id);

test("nome vazio ou só com espaços é inválido", () => {
  assert.deepEqual(validateTeamName(""), { ok: false, error: "Nome inválido." });
  assert.deepEqual(validateTeamName("   "), { ok: false, error: "Nome inválido." });
});

test("nome longo demais é inválido", () => {
  assert.deepEqual(validateTeamName("a".repeat(25)), { ok: false, error: "Nome inválido." });
});

test("nome aparado conserva o miolo", () => {
  assert.deepEqual(validateTeamName("  Time  Azul  "), { ok: true, name: "Time  Azul" });
});

test("lista vazia ou com 7 ids é inválida", () => {
  assert.deepEqual(validatePokemonIds([], isKnown), { ok: false, error: "Time inválido." });
  assert.deepEqual(validatePokemonIds([1, 4, 7, 25, 1, 4, 7], isKnown), {
    ok: false,
    error: "Time inválido.",
  });
});

test("id repetido ou fora do pool é inválido", () => {
  assert.deepEqual(validatePokemonIds([25, 25], isKnown), { ok: false, error: "Time inválido." });
  assert.deepEqual(validatePokemonIds([25, 9999], isKnown), { ok: false, error: "Time inválido." });
});

test("ids válidos preservam a ordem", () => {
  assert.deepEqual(validatePokemonIds([25, 1, 7], isKnown), { ok: true, ids: [25, 1, 7] });
});

test("capacidade aceita 11 e recusa 12", () => {
  assert.deepEqual(validateTeamCapacity(11), { ok: true });
  assert.deepEqual(validateTeamCapacity(12), { ok: false, error: "Limite de 12 times." });
});

test("mesma sequência de ids", () => {
  assert.equal(samePokemonIds([25, 1], [25, 1]), true);
  assert.equal(samePokemonIds([25, 1], [1, 25]), false);
});
