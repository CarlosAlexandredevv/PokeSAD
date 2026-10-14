export const REGIONS = [
  { id: "kanto", gen: 1, label: "Kanto", from: 1, to: 151 },
  { id: "johto", gen: 2, label: "Johto", from: 152, to: 251 },
  { id: "hoenn", gen: 3, label: "Hoenn", from: 252, to: 386 },
  { id: "sinnoh", gen: 4, label: "Sinnoh", from: 387, to: 493 },
  { id: "unova", gen: 5, label: "Unova", from: 494, to: 649 },
  { id: "kalos", gen: 6, label: "Kalos", from: 650, to: 721 },
  { id: "alola", gen: 7, label: "Alola", from: 722, to: 809 },
  { id: "galar", gen: 8, label: "Galar", from: 810, to: 898 },
  { id: "hisui", gen: 8, label: "Hisui", from: 899, to: 905 },
  { id: "paldea", gen: 9, label: "Paldea", from: 906, to: 1025 },
] as const;

export type RegionId = (typeof REGIONS)[number]["id"];

export function regionOf(pokemonId: number): RegionId | undefined {
  return REGIONS.find((region) => pokemonId >= region.from && pokemonId <= region.to)?.id;
}

export function filterByRegions<T extends { id: number }>(
  list: readonly T[],
  regions: readonly RegionId[],
): T[] {
  if (regions.length === 0) return list as T[];
  const allowed = new Set(regions);
  return list.filter((item) => {
    const region = regionOf(item.id);
    return region !== undefined && allowed.has(region);
  });
}
