import { toggleBoxId } from "../box/validate.ts";
import type { GuestImport } from "./merge.ts";
import type { SavedTeam, TeamErrorMessage } from "../teams/types.ts";
import { validatePokemonIds, validateTeamCapacity, validateTeamName } from "../teams/validate.ts";

export const GUEST_STORAGE_KEY = "pokesad-guest";
export const GUEST_CHANGE_EVENT = "pokesad-guest-change";

export type GuestState = {
  trainer: string | null;
  boxIds: number[];
  teams: SavedTeam[];
};

type GuestStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function emptyGuestState(): GuestState {
  return { trainer: null, boxIds: [], teams: [] };
}

function isGuestState(value: unknown): value is GuestState {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  if (record.trainer !== null && typeof record.trainer !== "string") return false;
  if (!Array.isArray(record.boxIds) || record.boxIds.some((id) => !Number.isInteger(id))) return false;
  if (!Array.isArray(record.teams)) return false;
  return record.teams.every((team) => {
    if (typeof team !== "object" || team === null) return false;
    const row = team as Record<string, unknown>;
    return typeof row.id === "string"
      && typeof row.name === "string"
      && typeof row.updatedAt === "string"
      && Array.isArray(row.pokemonIds)
      && row.pokemonIds.every((id) => Number.isInteger(id));
  });
}

export function parseGuestRaw(raw: string | null):
  | { status: "absent" }
  | { status: "corrupt" }
  | { status: "ok"; state: GuestState } {
  if (raw === null) return { status: "absent" };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isGuestState(parsed)) return { status: "corrupt" };
    return { status: "ok", state: parsed };
  } catch {
    return { status: "corrupt" };
  }
}

function notifyGuestChange(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(GUEST_CHANGE_EVENT));
}

export function readGuestState(storage: GuestStorage = localStorage): GuestState | null {
  const parsed = parseGuestRaw(storage.getItem(GUEST_STORAGE_KEY));
  if (parsed.status === "corrupt") {
    storage.removeItem(GUEST_STORAGE_KEY);
    notifyGuestChange();
    return null;
  }
  return parsed.status === "ok" ? parsed.state : null;
}

export function writeGuestState(
  state: GuestState,
  storage: GuestStorage = localStorage,
): { ok: true } | { ok: false; error: "Não foi possível guardar neste aparelho." } {
  try {
    storage.setItem(GUEST_STORAGE_KEY, JSON.stringify(state));
  } catch {
    return { ok: false, error: "Não foi possível guardar neste aparelho." };
  }
  notifyGuestChange();
  return { ok: true };
}

export function clearGuestState(storage: GuestStorage = localStorage): void {
  storage.removeItem(GUEST_STORAGE_KEY);
  notifyGuestChange();
}

export function toGuestImport(state: GuestState): GuestImport {
  return {
    trainer: state.trainer,
    boxIds: state.boxIds,
    teams: state.teams.map((team) => ({ name: team.name, pokemonIds: team.pokemonIds })),
  };
}

export function toggleGuestBox(
  state: GuestState,
  id: number,
  isKnown: (pokemonId: number) => boolean,
): { ok: true; state: GuestState } | { ok: false; error: "Pokémon inválido." | "Capacidade máxima da box atingida." } {
  if (!Number.isInteger(id) || !isKnown(id)) return { ok: false, error: "Pokémon inválido." };
  const toggled = toggleBoxId(state.boxIds, id);
  if (!toggled.ok) return toggled;
  return { ok: true, state: { ...state, boxIds: toggled.ids } };
}

function nameTaken(teams: readonly SavedTeam[], name: string, ignoreId?: string): boolean {
  return teams.some((team) => team.name === name && team.id !== ignoreId);
}

export function createGuestTeam(
  state: GuestState,
  input: { name: string; pokemonIds: number[] },
  isKnown: (id: number) => boolean,
  updatedAt: string,
  id: string,
): { ok: true; state: GuestState; team: SavedTeam } | { ok: false; error: TeamErrorMessage } {
  const name = validateTeamName(input.name);
  if (!name.ok) return name;
  const ids = validatePokemonIds(input.pokemonIds, isKnown);
  if (!ids.ok) return ids;
  const capacity = validateTeamCapacity(state.teams.length);
  if (!capacity.ok) return capacity;
  if (nameTaken(state.teams, name.name)) return { ok: false, error: "Já existe um time com esse nome." };
  const team: SavedTeam = { id, name: name.name, pokemonIds: ids.ids, updatedAt };
  return { ok: true, state: { ...state, teams: [team, ...state.teams] }, team };
}

export function updateGuestTeam(
  state: GuestState,
  id: string,
  pokemonIds: number[],
  isKnown: (pokemonId: number) => boolean,
  updatedAt: string,
): { ok: true; state: GuestState; team: SavedTeam } | { ok: false; error: TeamErrorMessage } {
  const ids = validatePokemonIds(pokemonIds, isKnown);
  if (!ids.ok) return ids;
  const current = state.teams.find((team) => team.id === id);
  if (!current) return { ok: false, error: "Time não encontrado." };
  const team: SavedTeam = { ...current, pokemonIds: ids.ids, updatedAt };
  return {
    ok: true,
    team,
    state: { ...state, teams: state.teams.map((item) => (item.id === id ? team : item)) },
  };
}

export function renameGuestTeam(
  state: GuestState,
  id: string,
  rawName: string,
  updatedAt: string,
): { ok: true; state: GuestState; team: SavedTeam } | { ok: false; error: TeamErrorMessage } {
  const name = validateTeamName(rawName);
  if (!name.ok) return name;
  if (!state.teams.some((team) => team.id === id)) return { ok: false, error: "Time não encontrado." };
  if (nameTaken(state.teams, name.name, id)) return { ok: false, error: "Já existe um time com esse nome." };
  const team = state.teams.find((item) => item.id === id);
  if (!team) return { ok: false, error: "Time não encontrado." };
  const next: SavedTeam = { ...team, name: name.name, updatedAt };
  return {
    ok: true,
    team: next,
    state: { ...state, teams: state.teams.map((item) => (item.id === id ? next : item)) },
  };
}

export function deleteGuestTeam(
  state: GuestState,
  id: string,
): { ok: true; state: GuestState } | { ok: false; error: TeamErrorMessage } {
  if (!state.teams.some((team) => team.id === id)) return { ok: false, error: "Time não encontrado." };
  return { ok: true, state: { ...state, teams: state.teams.filter((team) => team.id !== id) } };
}