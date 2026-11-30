import assert from "node:assert/strict";
import test from "node:test";
import { guestImportNotice, mergeGuestIntoAccount } from "./merge.ts";

const isKnown = (id: number) => Number.isInteger(id) && id >= 1 && id <= 151;
const isTrainer = (id: string) => id === "red-gen3" || id === "blue-gen3";

const empty = { trainer: null, boxIds: [] as number[], teams: [] as { name: string; pokemonIds: number[] }[] };

test("une a box até 300 e não remove id da conta", () => {
  const account = { ...empty, boxIds: [1, 4] };
  const guest = { ...empty, boxIds: [4, 7, 0, 7] };
  const result = mergeGuestIntoAccount(account, guest, isKnown, isTrainer);
  assert.deepEqual(result.boxIds, [1, 4, 7]);
  assert.equal(result.boxAdded, 1);
  assert.deepEqual(result.skipped, [{ kind: "box-unknown" }]);
});

test("não acrescenta na box quando a conta já tem 300", () => {
  const account = { ...empty, boxIds: Array.from({ length: 300 }, (_, index) => index + 1) };
  const guest = { ...empty, boxIds: [301] };
  const result = mergeGuestIntoAccount(account, guest, () => true, isTrainer);
  assert.equal(result.boxIds.length, 300);
  assert.equal(result.boxIds.includes(301), false);
  assert.equal(result.boxAdded, 0);
  assert.deepEqual(result.skipped, [{ kind: "box-capacity" }]);
});

test("preserva o treinador da conta e aplica o local só quando a conta não tem", () => {
  const kept = mergeGuestIntoAccount(
    { ...empty, trainer: "red-gen3" },
    { ...empty, trainer: "blue-gen3" },
    isKnown,
    isTrainer,
  );
  assert.equal(kept.trainer, "red-gen3");
  assert.equal(kept.trainerApplied, false);

  const applied = mergeGuestIntoAccount(empty, { ...empty, trainer: "blue-gen3" }, isKnown, isTrainer);
  assert.equal(applied.trainer, "blue-gen3");
  assert.equal(applied.trainerApplied, true);

  const invalid = mergeGuestIntoAccount(empty, { ...empty, trainer: "nope" }, isKnown, isTrainer);
  assert.equal(invalid.trainer, null);
  assert.equal(invalid.trainerApplied, false);
});

test("ignora time idêntico e time já salvo com sufixo", () => {
  const account = {
    ...empty,
    teams: [
      { name: "Azul", pokemonIds: [1, 4] },
      { name: "Verde (2)", pokemonIds: [7, 25] },
    ],
  };
  const guest = {
    ...empty,
    teams: [
      { name: "Azul", pokemonIds: [1, 4] },
      { name: "Verde", pokemonIds: [7, 25] },
    ],
  };
  const result = mergeGuestIntoAccount(account, guest, isKnown, isTrainer);
  assert.deepEqual(result.teamsToCreate, []);
  assert.deepEqual(result.skipped, []);
});

test("renomeia nome repetido com outro elenco e recusa nome sem sufixo", () => {
  const renamed = mergeGuestIntoAccount(
    { ...empty, teams: [{ name: "Azul", pokemonIds: [1] }] },
    { ...empty, teams: [{ name: "Azul", pokemonIds: [4, 7] }] },
    isKnown,
    isTrainer,
  );
  assert.deepEqual(renamed.teamsToCreate, [{ name: "Azul (2)", pokemonIds: [4, 7] }]);

  const longName = "a".repeat(24);
  const blocked = mergeGuestIntoAccount(
    { ...empty, teams: [{ name: longName, pokemonIds: [1] }] },
    { ...empty, teams: [{ name: longName, pokemonIds: [4] }] },
    isKnown,
    isTrainer,
  );
  assert.deepEqual(blocked.teamsToCreate, []);
  assert.deepEqual(blocked.skipped, [{ kind: "team-name" }]);
});

test("deixa de fora o time que passaria de 12", () => {
  const teams = Array.from({ length: 12 }, (_, index) => ({
    name: `Time ${index + 1}`,
    pokemonIds: [1],
  }));
  const result = mergeGuestIntoAccount(
    { ...empty, teams },
    { ...empty, teams: [{ name: "Extra", pokemonIds: [4] }] },
    isKnown,
    isTrainer,
  );
  assert.deepEqual(result.teamsToCreate, []);
  assert.deepEqual(result.skipped, [{ kind: "team-capacity" }]);
});

test("aviso vazio não gera texto e a sobra só entra quando existe", () => {
  assert.equal(guestImportNotice(mergeGuestIntoAccount(empty, empty, isKnown, isTrainer)), null);
  const notice = guestImportNotice(
    mergeGuestIntoAccount(
      empty,
      { trainer: "blue-gen3", boxIds: [25, 0], teams: [{ name: "Azul", pokemonIds: [1, 4] }] },
      isKnown,
      isTrainer,
    ),
  );
  assert.equal(
    notice,
    "Entrou na sua conta: 1 Pokémon na box, 1 time e o treinador. Ficaram de fora: Pokémon inválido.",
  );
});