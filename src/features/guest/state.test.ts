import assert from "node:assert/strict";
import test from "node:test";
import {
  clearGuestState,
  createGuestTeam,
  emptyGuestState,
  parseGuestRaw,
  readGuestState,
  toggleGuestBox,
  writeGuestState,
} from "./state.ts";

const isKnown = (id: number) => id === 25 || id === 1;

test("json ilegível é corrompido e objeto vazio é convidado", () => {
  assert.equal(parseGuestRaw(null).status, "absent");
  assert.equal(parseGuestRaw("{").status, "corrupt");
  assert.deepEqual(parseGuestRaw(JSON.stringify(emptyGuestState())), {
    status: "ok",
    state: emptyGuestState(),
  });
});

test("falha ao gravar devolve o aviso e não troca o valor anterior", () => {
  const storage = {
    value: "{\"trainer\":null,\"boxIds\":[],\"teams\":[]}" as string | null,
    setItem() {
      throw new Error("quota");
    },
    getItem() {
      return this.value;
    },
    removeItem() {
      this.value = null;
    },
  };
  const result = writeGuestState(emptyGuestState(), storage);
  assert.deepEqual(result, { ok: false, error: "Não foi possível guardar neste aparelho." });
  assert.equal(storage.value, "{\"trainer\":null,\"boxIds\":[],\"teams\":[]}");
});

test("liga um Pokémon na box e recusa id desconhecido", () => {
  const added = toggleGuestBox(emptyGuestState(), 25, isKnown);
  assert.equal(added.ok, true);
  if (added.ok) assert.deepEqual(added.state.boxIds, [25]);
  const rejected = toggleGuestBox(emptyGuestState(), 99, isKnown);
  assert.deepEqual(rejected, { ok: false, error: "Pokémon inválido." });
});

test("criar time respeita nome repetido e o limite de 12", () => {
  const first = createGuestTeam(emptyGuestState(), { name: "Azul", pokemonIds: [25] }, isKnown, "2026-11-30T00:00:00.000Z", "t1");
  assert.equal(first.ok, true);
  if (!first.ok) return;
  const duplicate = createGuestTeam(first.state, { name: "Azul", pokemonIds: [1] }, isKnown, "2026-11-30T00:00:00.000Z", "t2");
  assert.deepEqual(duplicate, { ok: false, error: "Já existe um time com esse nome." });
  let state = emptyGuestState();
  for (let index = 0; index < 12; index += 1) {
    const created = createGuestTeam(state, { name: `Time ${index}`, pokemonIds: [25] }, isKnown, "2026-11-30T00:00:00.000Z", `id-${index}`);
    assert.equal(created.ok, true);
    if (created.ok) state = created.state;
  }
  const overflow = createGuestTeam(state, { name: "Extra", pokemonIds: [1] }, isKnown, "2026-11-30T00:00:00.000Z", "extra");
  assert.deepEqual(overflow, { ok: false, error: "Limite de 12 times." });
});

test("leitura de json ilegível apaga a chave", () => {
  const storage = {
    value: "{" as string | null,
    setItem(_key: string, value: string) {
      this.value = value;
    },
    getItem() {
      return this.value;
    },
    removeItem() {
      this.value = null;
    },
  };
  assert.equal(readGuestState(storage), null);
  assert.equal(storage.value, null);
});

test("clearGuestState apaga a chave", () => {
  const storage = {
    value: "{\"trainer\":null,\"boxIds\":[],\"teams\":[]}" as string | null,
    setItem(_key: string, value: string) {
      this.value = value;
    },
    getItem() {
      return this.value;
    },
    removeItem() {
      this.value = null;
    },
  };
  clearGuestState(storage);
  assert.equal(storage.value, null);
});