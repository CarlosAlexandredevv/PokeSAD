import { getPokemonById } from "../pokemon/pool.ts";
import type { TeamLibrarySource } from "../teams/library-source.ts";
import {
  createGuestTeam,
  deleteGuestTeam,
  readGuestState,
  renameGuestTeam,
  updateGuestTeam,
  writeGuestState,
  type GuestState,
} from "./state.ts";

type GuestStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const isKnown = (id: number) => getPokemonById(id) !== undefined;
const storageError = { ok: false as const, error: "Não foi possível guardar neste aparelho." as const };

function persist(state: GuestState, storage: GuestStorage) {
  return writeGuestState(state, storage);
}

export function guestTeamSource(storage: GuestStorage = localStorage): TeamLibrarySource {
  return {
    async list() {
      const state = readGuestState(storage);
      if (!state) return { ok: false, error: "Não autenticado." };
      return { ok: true, teams: state.teams };
    },
    async create(input) {
      const state = readGuestState(storage);
      if (!state) return { ok: false, error: "Não autenticado." };
      const created = createGuestTeam(state, input, isKnown, new Date().toISOString(), crypto.randomUUID());
      if (!created.ok) return created;
      if (!persist(created.state, storage).ok) return storageError;
      return { ok: true, team: created.team };
    },
    async update(id, pokemonIds) {
      const state = readGuestState(storage);
      if (!state) return { ok: false, error: "Não autenticado." };
      const updated = updateGuestTeam(state, id, pokemonIds, isKnown, new Date().toISOString());
      if (!updated.ok) return updated;
      if (!persist(updated.state, storage).ok) return storageError;
      return { ok: true, team: updated.team };
    },
    async rename(id, name) {
      const state = readGuestState(storage);
      if (!state) return { ok: false, error: "Não autenticado." };
      const renamed = renameGuestTeam(state, id, name, new Date().toISOString());
      if (!renamed.ok) return renamed;
      if (!persist(renamed.state, storage).ok) return storageError;
      return { ok: true, team: renamed.team };
    },
    async delete(id) {
      const state = readGuestState(storage);
      if (!state) return { ok: false, error: "Não autenticado." };
      const deleted = deleteGuestTeam(state, id);
      if (!deleted.ok) return deleted;
      if (!persist(deleted.state, storage).ok) return storageError;
      return { ok: true };
    },
  };
}