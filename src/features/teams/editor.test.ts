import assert from "node:assert/strict";
import test from "node:test";
import {
  STATUS_LABEL,
  canSave,
  leaveActionLabel,
  saveTeamEnabled,
  saveTeamTitle,
  leaveChoices,
  swapNeighbor,
  teamStatus,
} from "./editor.ts";

test("sem time aberto a arena vazia é empty e com ids é unsaved", () => {
  assert.equal(teamStatus(null, []), "empty");
  assert.equal(teamStatus(null, [25]), "unsaved");
  assert.equal(teamStatus(null, [25, 6, 9, 3, 1, 4, 7]), "unsaved");
});

test("time aberto salvo confere a ordem e ordem diferente é dirty", () => {
  assert.equal(teamStatus([25, 1], [25, 1]), "saved");
  assert.equal(teamStatus([25, 1], [1, 25]), "dirty");
  assert.equal(teamStatus([25, 1], []), "dirty");
});

test("canSave aceita 1 e 6 e recusa 0 e 7", () => {
  assert.equal(canSave(0), false);
  assert.equal(canSave(1), true);
  assert.equal(canSave(6), true);
  assert.equal(canSave(7), false);
});

test("salvar o time só fica disponível com elenco válido ainda não gravado", () => {
  assert.equal(saveTeamEnabled("unsaved", 3), true);
  assert.equal(saveTeamEnabled("dirty", 6), true);
  assert.equal(saveTeamEnabled("saved", 3), false);
  assert.equal(saveTeamEnabled("empty", 0), false);
  assert.equal(saveTeamEnabled("unsaved", 0), false);
  assert.equal(saveTeamEnabled("dirty", 7), false);
  assert.equal(saveTeamTitle("unsaved", 3, null), "Salvar o time atual.");
  assert.equal(saveTeamTitle("dirty", 4, "Azul"), 'Salvar alterações em "Azul".');
  assert.equal(saveTeamTitle("saved", 4, "Azul"), 'Time "Azul" já está salvo.');
  assert.equal(saveTeamTitle("saved", 4, null), "Time já salvo.");
  assert.equal(saveTeamTitle("empty", 0, null), "O time precisa ter entre 1 e 6 Pokémon para salvar.");
});

test("saved e empty não pedem aviso", () => {
  assert.deepEqual(leaveChoices("saved", 3), []);
  assert.deepEqual(leaveChoices("empty", 0), []);
});

test("elenco de 1 a 6 pede salvar, descartar e cancelar", () => {
  assert.deepEqual(leaveChoices("unsaved", 3), [
    "save-and-continue",
    "discard-and-continue",
    "cancel",
  ]);
  assert.deepEqual(leaveChoices("dirty", 6), [
    "save-and-continue",
    "discard-and-continue",
    "cancel",
  ]);
});

test("dirty com 0 pokémon restaura", () => {
  assert.deepEqual(leaveChoices("dirty", 0), ["restore", "cancel"]);
});

test("unsaved fora de 1 a 6 descarta e cancela", () => {
  assert.deepEqual(leaveChoices("unsaved", 7), ["discard-and-continue", "cancel"]);
});

test("rótulos da barra e do aviso", () => {
  assert.equal(STATUS_LABEL.empty, "VAZIO");
  assert.equal(STATUS_LABEL.unsaved, "NÃO GRAVADO");
  assert.equal(STATUS_LABEL.saved, "SALVO");
  assert.equal(STATUS_LABEL.dirty, "ALTERADO");
  assert.equal(leaveActionLabel("save-and-continue", "new"), "SALVAR E COMEÇAR");
  assert.equal(leaveActionLabel("save-and-continue", "open"), "SALVAR E ABRIR");
  assert.equal(leaveActionLabel("discard-and-continue", "new"), "DESCARTAR E SEGUIR");
  assert.equal(leaveActionLabel("restore", "open"), "RESTAURAR");
  assert.equal(leaveActionLabel("cancel", "new"), "CANCELAR");
});

test("troca com o vizinho e as pontas devolvem cópia com a mesma ordem", () => {
  assert.deepEqual(swapNeighbor([1, 4, 7], 1, "previous"), [4, 1, 7]);
  assert.deepEqual(swapNeighbor([1, 4, 7], 1, "next"), [1, 7, 4]);
  assert.deepEqual(swapNeighbor([1, 4, 7], 0, "previous"), [1, 4, 7]);
  assert.deepEqual(swapNeighbor([1, 4, 7], 2, "next"), [1, 4, 7]);
  assert.deepEqual(swapNeighbor([1, 4], 5, "next"), [1, 4]);
  const original = [1, 4];
  const copy = swapNeighbor(original, 0, "previous");
  assert.notEqual(copy, original);
  assert.deepEqual(copy, original);
});
