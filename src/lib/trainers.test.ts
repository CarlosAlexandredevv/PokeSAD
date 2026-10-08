import assert from "node:assert/strict";
import test from "node:test";
import { isReplaceableTrainer } from "./trainers.ts";

test("id fora do catálogo pode ser substituído", () => {
  assert.equal(isReplaceableTrainer(null), true);
  assert.equal(isReplaceableTrainer(undefined), true);
  assert.equal(isReplaceableTrainer(""), true);
  assert.equal(isReplaceableTrainer("leaf"), true);
});

test("id do catálogo fica travado", () => {
  assert.equal(isReplaceableTrainer("leaf-gen3"), false);
  assert.equal(isReplaceableTrainer("cynthia-gen4"), false);
});
