import assert from "node:assert/strict";
import test from "node:test";
import { guestTeamSource } from "./source.ts";

test("a fonte local lista o time que acabou de criar", async () => {
  const memory = {
    value: null as string | null,
    getItem() {
      return this.value;
    },
    setItem(_key: string, value: string) {
      this.value = value;
    },
    removeItem() {
      this.value = null;
    },
  };
  memory.setItem("pokesad-guest", JSON.stringify({ trainer: null, boxIds: [], teams: [] }));
  const source = guestTeamSource(memory);
  const created = await source.create({ name: "Azul", pokemonIds: [25] });
  assert.equal(created.ok, true);
  const listed = await source.list();
  assert.equal(listed.ok, true);
  if (listed.ok && created.ok) assert.equal(listed.teams[0]?.name, created.team.name);
});