import assert from "node:assert/strict";
import test from "node:test";
import { validateBoxIds } from "./validate.ts";

const known = new Set([1, 6, 25, 76]);
const isKnown = (id: number) => known.has(id);

test("lista vazia é uma box válida", () => {
  assert.deepEqual(validateBoxIds([], isKnown), { ok: true, ids: [] });
});

test("id repetido entra uma vez, na primeira ocorrência", () => {
  assert.deepEqual(validateBoxIds([25, 6, 25, 1], isKnown), { ok: true, ids: [25, 6, 1] });
});

test("id desconhecido ou não inteiro rejeita a lista", () => {
  assert.deepEqual(validateBoxIds([25, 9999], isKnown), { ok: false, error: "Pokémon inválido." });
  assert.deepEqual(validateBoxIds([1.5], isKnown), { ok: false, error: "Pokémon inválido." });
});
