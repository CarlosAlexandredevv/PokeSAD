import assert from "node:assert/strict";
import test from "node:test";
import { openRandomSlots, rollRandomTeam } from "./roll-random-team.ts";

const pool = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }];

test("sem substituir, o máximo é o que ainda cabe", () => {
  assert.equal(openRandomSlots(2, false, 6), 4);
  assert.equal(openRandomSlots(6, false, 6), 0);
  assert.equal(openRandomSlots(2, true, 6), 6);
});

test("complementa sem trocar quem já está", () => {
  const current = [{ id: 1 }, { id: 2 }];
  const next = rollRandomTeam(current, 2, false, 6, pool);

  assert.deepEqual(next.slice(0, 2), current);
  assert.equal(next.length, 4);
  assert.equal(new Set(next.map((pokemon) => pokemon.id)).size, 4);
});

test("substitui o time pelo sorteio", () => {
  const next = rollRandomTeam([{ id: 1 }, { id: 2 }], 3, true, 6, pool);

  assert.equal(next.length, 3);
  assert.equal(new Set(next.map((pokemon) => pokemon.id)).size, 3);
});

test("time cheio não ganha ninguém", () => {
  const current = [{ id: 1 }, { id: 2 }];
  const next = rollRandomTeam(current, 3, false, 2, pool);

  assert.equal(next, current);
});
