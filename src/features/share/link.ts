import { REGIONS, type RegionId } from "../pokemon/generations.ts";

const PARTY_LIMIT = 6;

export type ShareSliders = {
  attack: number;
  defense: number;
  stats: number;
  redundancy: number;
};

export const DEFAULT_SLIDERS: ShareSliders = {
  attack: 5,
  defense: 5,
  stats: 4,
  redundancy: 20,
};

export type ShareDraft = {
  mode: "complement" | "opponent";
  teamIds: readonly number[];
  opponentIds: readonly number[];
  sliders: ShareSliders;
  regions: readonly RegionId[];
};

export type ParsedShare = ShareDraft & {
  present: boolean;
  warnings: string[];
};

const ABSENT: ParsedShare = {
  present: false,
  mode: "opponent",
  teamIds: [],
  opponentIds: [],
  sliders: DEFAULT_SLIDERS,
  regions: [],
  warnings: [],
};

function isRegionId(value: string): value is RegionId {
  return REGIONS.some((region) => region.id === value);
}

export function searchParamsToQuery(params: {
  [key: string]: string | string[] | undefined;
}): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") search.append(key, value);
    else if (value) for (const item of value) search.append(key, item);
  }
  return search.toString();
}

export function takePartyIds(
  raw: string | null,
  isKnown: (id: number) => boolean,
  label: string,
  warnings: string[],
  allowDuplicates = false,
): number[] {
  if (!raw) return [];
  const ids: number[] = [];
  let invalid = 0;
  let overflow = 0;
  for (const part of raw.split(",")) {
    if (part === "") continue;
    const id = Number(part);
    if (!Number.isInteger(id) || !isKnown(id)) {
      invalid += 1;
      continue;
    }
    if (!allowDuplicates && ids.includes(id)) continue;
    if (ids.length >= PARTY_LIMIT) {
      overflow += 1;
      continue;
    }
    ids.push(id);
  }
  if (invalid > 0 && overflow > 0) {
    warnings.push(`${label}: ids inválidos foram ignorados e só os 6 primeiros entram.`);
  } else if (overflow > 0) {
    warnings.push(`${label}: só os 6 primeiros Pokémon entram.`);
  } else if (invalid > 0) {
    warnings.push(`${label}: ids inválidos foram ignorados.`);
  }
  return ids;
}

function takeSliders(raw: string | null, warnings: string[]): ShareSliders {
  if (raw === null) return DEFAULT_SLIDERS;
  const parts = raw.split("-").map((part) => Number(part));
  const [attack, defense, stats, redundancy] = parts;
  const valid =
    parts.length === 4 &&
    [attack, defense, stats].every((value) => Number.isInteger(value) && value >= 0 && value <= 10) &&
    Number.isInteger(redundancy) &&
    redundancy >= 0 &&
    redundancy <= 30;
  if (!valid) {
    warnings.push("Pesos inválidos foram ignorados.");
    return DEFAULT_SLIDERS;
  }
  return { attack, defense, stats, redundancy };
}

function takeRegions(raw: string | null, warnings: string[]): RegionId[] {
  if (!raw) return [];
  const regions: RegionId[] = [];
  let invalid = 0;
  for (const part of raw.split(",")) {
    if (part === "") continue;
    if (!isRegionId(part) || regions.includes(part)) {
      if (!isRegionId(part)) invalid += 1;
      continue;
    }
    regions.push(part);
  }
  if (invalid > 0) warnings.push("Regiões inválidas foram ignoradas.");
  return regions;
}

export function parseShare(search: string, isKnown: (id: number) => boolean): ParsedShare {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const mode = params.get("m");
  if (mode !== "complement" && mode !== "opponent") {
    if (mode === null) return ABSENT;
    return { ...ABSENT, warnings: ["Modo inválido foi ignorado."] };
  }
  const warnings: string[] = [];
  return {
    present: true,
    mode,
    teamIds: takePartyIds(params.get("t"), isKnown, "Seu time", warnings),
    opponentIds: takePartyIds(params.get("o"), isKnown, "Oponente", warnings, true),
    sliders: takeSliders(params.get("w"), warnings),
    regions: takeRegions(params.get("r"), warnings),
    warnings,
  };
}

export function serializeShare(draft: ShareDraft): string {
  const { attack, defense, stats, redundancy } = draft.sliders;
  const parts = [`m=${draft.mode}`, `t=${draft.teamIds.join(",")}`];
  if (draft.opponentIds.length > 0) parts.push(`o=${draft.opponentIds.join(",")}`);
  parts.push(`w=${attack}-${defense}-${stats}-${redundancy}`);
  if (draft.regions.length > 0) parts.push(`r=${draft.regions.join(",")}`);
  return parts.join("&");
}
