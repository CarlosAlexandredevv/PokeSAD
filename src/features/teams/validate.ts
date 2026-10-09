import { TEAM_CAPACITY, TEAM_NAME_MAX, TEAM_POKEMON_MAX, type TeamResult } from "./types.ts";

export function validateTeamName(raw: string): TeamResult<{ name: string }> {
  const name = raw.trim();
  if (name.length < 1 || name.length > TEAM_NAME_MAX) {
    return { ok: false, error: "Nome inválido." };
  }
  return { ok: true, name };
}

export function validatePokemonIds(
  ids: number[],
  isKnown: (id: number) => boolean,
): TeamResult<{ ids: number[] }> {
  if (ids.length < 1 || ids.length > TEAM_POKEMON_MAX) {
    return { ok: false, error: "Time inválido." };
  }
  if (ids.some((id) => !Number.isInteger(id))) {
    return { ok: false, error: "Time inválido." };
  }
  if (new Set(ids).size !== ids.length) {
    return { ok: false, error: "Time inválido." };
  }
  if (ids.some((id) => !isKnown(id))) {
    return { ok: false, error: "Time inválido." };
  }
  return { ok: true, ids: [...ids] };
}

export function validateTeamCapacity(
  existingCount: number,
): { ok: true } | { ok: false; error: "Limite de 12 times." } {
  if (!Number.isInteger(existingCount) || existingCount >= TEAM_CAPACITY) {
    return { ok: false, error: "Limite de 12 times." };
  }
  return { ok: true };
}

export function samePokemonIds(left: readonly number[], right: readonly number[]): boolean {
  return left.length === right.length && left.every((id, index) => id === right[index]);
}
