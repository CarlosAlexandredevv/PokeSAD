import { BOX_CAPACITY_MAX } from "../box/validate.ts";
import {
  samePokemonIds,
  TEAM_CAPACITY,
  TEAM_NAME_MAX,
  validatePokemonIds,
  validateTeamName,
} from "../teams/validate.ts";

export type GuestImport = {
  trainer: string | null;
  boxIds: number[];
  teams: { name: string; pokemonIds: number[] }[];
};

export type AccountSnapshot = GuestImport;

export type MergeSkip =
  | { kind: "box-unknown" }
  | { kind: "box-capacity" }
  | { kind: "team-invalid" }
  | { kind: "team-name" }
  | { kind: "team-capacity" };

export type MergeResult = {
  trainer: string | null;
  trainerApplied: boolean;
  boxIds: number[];
  boxAdded: number;
  teamsToCreate: { name: string; pokemonIds: number[] }[];
  skipped: MergeSkip[];
};

function alreadyImported(
  teams: readonly { name: string; pokemonIds: number[] }[],
  name: string,
  ids: readonly number[],
): boolean {
  return teams.some((team) => {
    if (!samePokemonIds(team.pokemonIds, ids)) return false;
    if (team.name === name) return true;
    const suffix = team.name.slice(name.length);
    return team.name.startsWith(name) && /^ \(\d+\)$/.test(suffix);
  });
}

function suffixedName(base: string, taken: ReadonlySet<string>): string | null {
  for (let n = 2; n < 100; n += 1) {
    const candidate = `${base} (${n})`;
    if (candidate.length > TEAM_NAME_MAX) return null;
    if (!taken.has(candidate)) return candidate;
  }
  return null;
}

export function mergeGuestIntoAccount(
  account: AccountSnapshot,
  guest: GuestImport,
  isKnown: (id: number) => boolean,
  isTrainer: (id: string) => boolean,
): MergeResult {
  const boxIds = [...account.boxIds];
  const seen = new Set(boxIds);
  const skipped: MergeSkip[] = [];
  let boxAdded = 0;
  let unknown = false;
  let capacity = false;
  for (const id of guest.boxIds) {
    if (!Number.isInteger(id) || !isKnown(id)) {
      unknown = true;
      continue;
    }
    if (seen.has(id)) continue;
    if (boxIds.length >= BOX_CAPACITY_MAX) {
      capacity = true;
      continue;
    }
    seen.add(id);
    boxIds.push(id);
    boxAdded += 1;
  }
  if (unknown) skipped.push({ kind: "box-unknown" });
  if (capacity) skipped.push({ kind: "box-capacity" });

  const existing = account.teams.map((team) => ({ name: team.name, pokemonIds: [...team.pokemonIds] }));
  const taken = new Set(existing.map((team) => team.name));
  const teamsToCreate: { name: string; pokemonIds: number[] }[] = [];
  for (const team of guest.teams) {
    const name = validateTeamName(team.name);
    const ids = validatePokemonIds(team.pokemonIds, isKnown);
    if (!name.ok || !ids.ok) {
      skipped.push({ kind: "team-invalid" });
      continue;
    }
    if (alreadyImported([...existing, ...teamsToCreate], name.name, ids.ids)) continue;
    if (existing.length + teamsToCreate.length >= TEAM_CAPACITY) {
      skipped.push({ kind: "team-capacity" });
      continue;
    }
    let nextName = name.name;
    if (taken.has(nextName)) {
      const suffixed = suffixedName(nextName, taken);
      if (!suffixed) {
        skipped.push({ kind: "team-name" });
        continue;
      }
      nextName = suffixed;
    }
    taken.add(nextName);
    teamsToCreate.push({ name: nextName, pokemonIds: ids.ids });
  }

  const trainerApplied = account.trainer === null && guest.trainer !== null && isTrainer(guest.trainer);
  return {
    trainer: trainerApplied ? guest.trainer : account.trainer,
    trainerApplied,
    boxIds,
    boxAdded,
    teamsToCreate,
    skipped,
  };
}

function joinAnd(parts: string[]): string {
  if (parts.length <= 1) return parts[0] ?? "";
  return `${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}`;
}

export function guestImportNotice(result: MergeResult): string | null {
  const entered: string[] = [];
  if (result.boxAdded > 0) {
    entered.push(`${result.boxAdded} Pokémon na box`);
  }
  if (result.teamsToCreate.length === 1) entered.push("1 time");
  if (result.teamsToCreate.length > 1) entered.push(`${result.teamsToCreate.length} times`);
  if (result.trainerApplied) entered.push("o treinador");

  const kinds = new Set(result.skipped.map((skip) => skip.kind));
  const left: string[] = [];
  if (kinds.has("box-unknown")) left.push("Pokémon inválido");
  if (kinds.has("box-capacity")) left.push("box cheia");
  if (kinds.has("team-invalid")) left.push("time inválido");
  if (kinds.has("team-name")) left.push("nome sem sufixo");
  if (kinds.has("team-capacity")) left.push("limite de 12 times");

  const sentences: string[] = [];
  if (entered.length > 0) sentences.push(`Entrou na sua conta: ${joinAnd(entered)}.`);
  if (left.length > 0) sentences.push(`Ficaram de fora: ${joinAnd(left)}.`);
  return sentences.length > 0 ? sentences.join(" ") : null;
}