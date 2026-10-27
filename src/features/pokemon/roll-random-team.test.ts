import assert from "node:assert/strict";
import test from "node:test";
import {
  drawableCount,
  openRandomSlots,
  randomDrawBlock,
  randomDrawMessage,
  randomSource,
  rollRandomTeam,
} from "./roll-random-team.ts";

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

test("fonte sem recorte é o próprio pool", () => {
  assert.equal(randomSource(pool, null), pool);
});

test("fonte da box fica na interseção com o pool", () => {
  assert.deepEqual(
    randomSource(pool, [4, 2, 2, 9]).map((pokemon) => pokemon.id),
    [2, 4],
  );
  assert.deepEqual(randomSource(pool, []), []);
});

test("sorteio da box só traz quem está nela", () => {
  const source = randomSource(pool, [1, 3]);
  const next = rollRandomTeam([], 6, true, 6, source);

  assert.equal(next.length, 2);
  assert.ok(next.every((pokemon) => pokemon.id === 1 || pokemon.id === 3));
});

test("complementar da box conserva quem já está, mesmo fora dela", () => {
  const current = [{ id: 5 }];
  const source = randomSource(pool, [1, 5]);
  const next = rollRandomTeam(current, 2, false, 6, source);

  assert.deepEqual(
    next.map((pokemon) => pokemon.id),
    [5, 1],
  );
});

test("box vazia ou já usada não entra no time", () => {
  const current = [{ id: 1 }, { id: 2 }];
  const source = randomSource(pool, [1, 2]);

  assert.equal(drawableCount(current, false, source), 0);
  assert.equal(drawableCount(current, true, source), 2);
  assert.equal(drawableCount(current, false, []), 0);
  assert.equal(rollRandomTeam(current, 3, true, 6, []), current);
  assert.equal(rollRandomTeam(current, 3, false, 6, source), current);
});

test("aviso distingue box vazia de box já usada no time", () => {
  assert.equal(randomDrawBlock(true, 0, 0), "empty-box");
  assert.equal(randomDrawBlock(true, 2, 0), "none-left");
  assert.equal(randomDrawBlock(false, 5, 3), null);
  assert.equal(randomDrawBlock(false, 5, 0), "none-left");
  assert.match(randomDrawMessage("empty-box", true), /box está vazia/i);
  assert.match(randomDrawMessage("none-left", true), /sua box/i);
  assert.doesNotMatch(randomDrawMessage("none-left", false), /sua box/i);
});
