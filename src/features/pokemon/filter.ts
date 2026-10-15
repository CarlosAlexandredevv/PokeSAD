import type { Pokemon } from "./pool.ts";
import { filterByRegions, type RegionId } from "./generations.ts";

export type FilterPokemonOptions = {
  query?: string;
  selectedType?: string | null;
  regions?: readonly RegionId[];
};

/**
 * Filtra uma lista de Pokémon por termo de busca (id numérico, nome ou tipo),
 * tipo específico selecionado e regiões/gerações.
 */
export function filterPokemon(
  pool: readonly Pokemon[],
  options: FilterPokemonOptions = {},
): Pokemon[] {
  let list = pool as Pokemon[];
  const clean = options.query?.trim().toLowerCase() ?? "";

  if (clean) {
    if (/^\d+$/.test(clean)) {
      const id = parseInt(clean, 10);
      list = list.filter((p) => p.id === id);
    } else {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(clean) ||
          p.types.some((t) => t.toLowerCase().includes(clean)),
      );
    }
  }

  if (options.selectedType) {
    list = list.filter((p) => p.types.includes(options.selectedType!));
  }

  if (options.regions && options.regions.length > 0) {
    list = filterByRegions(list, options.regions);
  }

  return list;
}
