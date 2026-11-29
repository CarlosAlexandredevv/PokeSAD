import assert from "node:assert/strict";
import test from "node:test";
import { parseShare, serializeShare } from "./link.ts";

const isKnown = (id: number) => id >= 1 && id <= 20;

test("o link de exemplo volta com os mesmos times, modo e pesos", () => {
  const raw = serializeShare({
    mode: "opponent",
    teamIds: [25, 6],
    opponentIds: [6],
    sliders: { attack: 5, defense: 5, stats: 4, redundancy: 20 },
    regions: ["kanto"],
  });
  assert.equal(raw, "m=opponent&t=25,6&o=6&w=5-5-4-20&r=kanto");
  const parsed = parseShare(raw, (id) => id === 25 || id === 6);
  assert.equal(parsed.present, true);
  assert.equal(parsed.mode, "opponent");
  assert.deepEqual(parsed.teamIds, [25, 6]);
  assert.deepEqual(parsed.opponentIds, [6]);
  assert.deepEqual(parsed.sliders, { attack: 5, defense: 5, stats: 4, redundancy: 20 });
  assert.deepEqual(parsed.regions, ["kanto"]);
  assert.deepEqual(parsed.warnings, []);
});

test("id inválido e o que passa de 6 são ignorados com aviso", () => {
  const parsed = parseShare("?m=opponent&t=1,9999,2,3,4,5,6,7&o=99,8", isKnown);
  assert.deepEqual(parsed.teamIds, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(parsed.opponentIds, [8]);
  assert.deepEqual(parsed.warnings, [
    "Seu time: ids inválidos foram ignorados e só os 6 primeiros entram.",
    "Oponente: ids inválidos foram ignorados.",
  ]);
});

test("id repetido no seu time entra uma vez e no oponente permanece", () => {
  const parsed = parseShare("m=opponent&t=1,1,2&o=3,4,3", isKnown);
  assert.deepEqual(parsed.teamIds, [1, 2]);
  assert.deepEqual(parsed.opponentIds, [3, 4, 3]);
  assert.deepEqual(parsed.warnings, []);
});

test("pesos e regiões inválidos voltam ao que o motor aceita", () => {
  const parsed = parseShare("m=opponent&t=1&w=11-0-0-0&r=kanto,narnia", isKnown);
  assert.deepEqual(parsed.sliders, { attack: 5, defense: 5, stats: 4, redundancy: 20 });
  assert.deepEqual(parsed.regions, ["kanto"]);
  assert.deepEqual(parsed.warnings, [
    "Pesos inválidos foram ignorados.",
    "Regiões inválidas foram ignoradas.",
  ]);
});

test("sem modo não é um link de análise", () => {
  const parsed = parseShare("", isKnown);
  assert.equal(parsed.present, false);
  assert.deepEqual(parsed.warnings, []);
});
