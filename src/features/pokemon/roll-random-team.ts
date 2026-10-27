export function openRandomSlots(teamSize: number, replace: boolean, maxSlots: number) {
  return replace ? maxSlots : Math.max(0, maxSlots - teamSize);
}

/** `null` usa o pool inteiro. Uma lista restringe aos ids que existem nele. */
export function randomSource<T extends { id: number }>(
  pool: readonly T[],
  allowedIds: readonly number[] | null,
): readonly T[] {
  if (allowedIds === null) return pool;
  const allowed = new Set(allowedIds);
  return pool.filter((pokemon) => allowed.has(pokemon.id));
}

/** Quantos Pokémon dessa fonte ainda podem entrar no sorteio. */
export function drawableCount<T extends { id: number }>(
  current: readonly T[],
  replace: boolean,
  source: readonly T[],
): number {
  if (replace) return source.length;
  const taken = new Set(current.map((pokemon) => pokemon.id));
  let count = 0;
  for (const pokemon of source) {
    if (!taken.has(pokemon.id)) count += 1;
  }
  return count;
}

export type RandomDrawBlock = "empty-box" | "none-left";

export function randomDrawBlock(
  fromBox: boolean,
  sourceCount: number,
  drawable: number,
): RandomDrawBlock | null {
  if (fromBox && sourceCount === 0) return "empty-box";
  if (drawable === 0) return "none-left";
  return null;
}

export function randomDrawMessage(block: RandomDrawBlock, fromBox: boolean): string {
  if (block === "empty-box") {
    return "Sua box está vazia. Marque os Pokémon no PC de Bill.";
  }
  if (fromBox) return "Não há Pokémon da sua box fora do time.";
  return "Não há Pokémon disponível para o sorteio.";
}

export function rollRandomTeam<T extends { id: number }>(
  current: T[],
  count: number,
  replace: boolean,
  maxSlots: number,
  pool: readonly T[],
): T[] {
  const kept = replace ? [] : current;
  const open = replace ? Math.min(count, maxSlots) : Math.min(count, maxSlots - kept.length);
  if (open <= 0) return current;

  const taken = new Set(kept.map((pokemon) => pokemon.id));
  const picked = pool
    .filter((pokemon) => !taken.has(pokemon.id))
    .sort(() => Math.random() - 0.5)
    .slice(0, open);

  if (picked.length === 0) return current;
  return [...kept, ...picked];
}
