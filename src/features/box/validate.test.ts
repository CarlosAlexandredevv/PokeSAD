import assert from "node:assert/strict";
import test from "node:test";
import { BOX_CAPACITY_MAX, toggleBoxId, validateBoxIds } from "./validate.ts";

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

test("box respeita a capacidade máxima ao validar", () => {
  const ids = Array.from({ length: 10 }, (_, i) => 1); // deduplicado vira 1
  assert.deepEqual(validateBoxIds(ids, isKnown, 5), { ok: true, ids: [1] });

  const four = [1, 6, 25, 76];
  assert.deepEqual(validateBoxIds(four, isKnown, 3), {
    ok: false,
    error: "Capacidade máxima da box atingida.",
  });
});

test("toggleBoxId adiciona e remove corretamente", () => {
  const step1 = toggleBoxId([], 25);
  assert.deepEqual(step1, { ok: true, ids: [25] });

  const step2 = toggleBoxId([25], 6);
  assert.deepEqual(step2, { ok: true, ids: [25, 6] });

  const step3 = toggleBoxId([25, 6], 25);
  assert.deepEqual(step3, { ok: true, ids: [6] });
});

test("toggleBoxId recusa ultrapassar a capacidade máxima", () => {
  const full = [1, 6, 25];
  const result = toggleBoxId(full, 76, 3);
  assert.deepEqual(result, {
    ok: false,
    error: "Capacidade máxima da box atingida.",
  });
});

test("toggles concorrentes sequencializados preservam ambas adições", () => {
  // Simula duas requisições concorrentes processadas atomicamente no banco
  let state = [1];
  const op1 = toggleBoxId(state, 6);
  assert.equal(op1.ok, true);
  if (op1.ok) state = op1.ids;

  const op2 = toggleBoxId(state, 25);
  assert.equal(op2.ok, true);
  if (op2.ok) state = op2.ids;

  assert.deepEqual(state, [1, 6, 25]);
});
