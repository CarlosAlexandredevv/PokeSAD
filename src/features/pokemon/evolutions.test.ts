import assert from "node:assert/strict";
import test from "node:test";
import { isEvolution } from "./evolutions.ts";

test("Charmander é a primeira forma e Charmeleon e Charizard são evoluções", () => {
  assert.equal(isEvolution(4), false);
  assert.equal(isEvolution(5), true);
  assert.equal(isEvolution(6), true);
});

test("estágio único não é evolução", () => {
  assert.equal(isEvolution(128), false);
  assert.equal(isEvolution(132), false);
});

test("Eevee é a primeira forma e Vaporeon é evolução", () => {
  assert.equal(isEvolution(133), false);
  assert.equal(isEvolution(134), true);
});

test("Pichu é a primeira forma e Pikachu já é evolução", () => {
  assert.equal(isEvolution(172), false);
  assert.equal(isEvolution(25), true);
});
