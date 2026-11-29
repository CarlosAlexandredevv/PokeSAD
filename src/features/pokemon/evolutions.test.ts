import assert from "node:assert/strict";
import test from "node:test";
import { speciesEvolves } from "./evolutions.ts";

test("Charmander evolui e Charizard não", () => {
  assert.equal(speciesEvolves(4), true);
  assert.equal(speciesEvolves(5), true);
  assert.equal(speciesEvolves(6), false);
});

test("estágio único não evolui", () => {
  assert.equal(speciesEvolves(128), false);
  assert.equal(speciesEvolves(132), false);
});

test("Eevee evolui e Vaporeon não", () => {
  assert.equal(speciesEvolves(133), true);
  assert.equal(speciesEvolves(134), false);
});
