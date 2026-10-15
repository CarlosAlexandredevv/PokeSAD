import poolData from "../../../data/pool.json" with { type: "json" };

export type Pokemon = {
  id: number;
  name: string;
  types: string[];
  bst: number;
  sprite: string;
  spriteArtwork?: string;
};

export const POKEMON_POOL: Pokemon[] = poolData as Pokemon[];

export function getPokemonById(id: number): Pokemon | undefined {
  return POKEMON_POOL.find((p) => p.id === id);
}

export function searchPokemon(query: string, limit = 20): Pokemon[] {
  const clean = query.trim().toLowerCase();
  if (!clean) return POKEMON_POOL.slice(0, limit);

  // Search by ID number or name
  if (/^\d+$/.test(clean)) {
    const id = parseInt(clean, 10);
    return POKEMON_POOL.filter((p) => p.id === id);
  }

  return POKEMON_POOL.filter((p) =>
    p.name.toLowerCase().includes(clean) ||
    p.types.some((t) => t.toLowerCase().includes(clean))
  ).slice(0, limit);
}
