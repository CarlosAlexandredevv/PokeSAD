import { TEAM_NAME_MAX, TEAM_POKEMON_MAX } from "../teams/validate.ts";
import { takePartyIds } from "./link.ts";

export const TEAM_SHARE_ROUTE = "/time";

export type TeamShareDraft = {
  pokemonIds: readonly number[];
  name?: string | null;
};

export type ParsedTeamShare = {
  present: boolean;
  pokemonIds: number[];
  name: string | null;
  warnings: string[];
};

export const ABSENT_TEAM_SHARE: ParsedTeamShare = {
  present: false,
  pokemonIds: [],
  name: null,
  warnings: [],
};

function sanitizeTeamName(raw: string | null | undefined): string | null {
  const trimmed = raw?.trim() ?? "";
  if (!trimmed) return null;
  return trimmed.slice(0, TEAM_NAME_MAX);
}

function uniquePartyIds(ids: readonly number[]): number[] {
  const unique: number[] = [];
  for (const id of ids) {
    if (!Number.isInteger(id) || id <= 0) continue;
    if (unique.includes(id)) continue;
    unique.push(id);
    if (unique.length >= TEAM_POKEMON_MAX) break;
  }
  return unique;
}

/**
 * Serializa os IDs e o nome opcional de um time em query string compartilhável.
 */
export function serializeTeamShare(draft: TeamShareDraft): string {
  const ids = uniquePartyIds(draft.pokemonIds);
  if (ids.length === 0) return "";
  const parts = [`t=${ids.join(",")}`];
  const cleanName = sanitizeTeamName(draft.name);
  if (cleanName) parts.push(`n=${encodeURIComponent(cleanName)}`);
  return parts.join("&");
}

/**
 * Monta o caminho da página pública de visualização de um time compartilhado.
 */
export function buildTeamSharePath(draft: TeamShareDraft): string {
  const query = serializeTeamShare(draft);
  return query ? `${TEAM_SHARE_ROUTE}?${query}` : TEAM_SHARE_ROUTE;
}

/**
 * Monta o caminho da arena principal já preenchida com o time compartilhado.
 */
export function buildArenaImportPath(draft: TeamShareDraft): string {
  const query = serializeTeamShare(draft);
  return query ? `/?${query}` : "/";
}

/**
 * Interpreta uma query string de compartilhamento de time (ignorando links de análise `m=...`).
 */
export function parseTeamShare(search: string, isKnown: (id: number) => boolean): ParsedTeamShare {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  if (params.get("m") !== null) return ABSENT_TEAM_SHARE;

  const rawIds = params.get("t");
  if (rawIds === null) return ABSENT_TEAM_SHARE;

  const warnings: string[] = [];
  const pokemonIds = takePartyIds(rawIds, isKnown, "Time", warnings);
  if (pokemonIds.length === 0) {
    if (warnings.length === 0) {
      warnings.push("Nenhum Pokémon válido encontrado no link.");
    }
    return {
      present: false,
      pokemonIds: [],
      name: null,
      warnings,
    };
  }

  return {
    present: true,
    pokemonIds,
    name: sanitizeTeamName(params.get("n")),
    warnings,
  };
}
