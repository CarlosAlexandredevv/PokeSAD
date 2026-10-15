import assert from "node:assert/strict";
import test from "node:test";
import { isReplaceableTrainer, isTrainerId } from "./trainers.ts";

test("qualquer treinador pode ser substituído", () => {
  assert.equal(isReplaceableTrainer(null), true);
  assert.equal(isReplaceableTrainer(undefined), true);
  assert.equal(isReplaceableTrainer(""), true);
  assert.equal(isReplaceableTrainer("leaf-gen3"), true);
  assert.equal(isReplaceableTrainer("cynthia-gen4"), true);
});

test("isTrainerId valida ids do catálogo e rejeita inválidos", () => {
  assert.equal(isTrainerId("red-gen3"), true);
  assert.equal(isTrainerId("cynthia-gen4"), true);
  assert.equal(isTrainerId("leaf"), false);
  assert.equal(isTrainerId("invalido"), false);
  assert.equal(isTrainerId(""), false);
});
