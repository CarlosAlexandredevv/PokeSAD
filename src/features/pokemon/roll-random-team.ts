export function openRandomSlots(teamSize: number, replace: boolean, maxSlots: number) {
  return replace ? maxSlots : Math.max(0, maxSlots - teamSize);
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

  return [...kept, ...picked];
}
