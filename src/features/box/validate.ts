export function validateBoxIds(
  ids: number[],
  isKnown: (id: number) => boolean,
): { ok: true; ids: number[] } | { ok: false; error: "Pokémon inválido." } {
  const seen = new Set<number>();
  const next: number[] = [];
  for (const id of ids) {
    if (!Number.isInteger(id) || !isKnown(id)) {
      return { ok: false, error: "Pokémon inválido." };
    }
    if (seen.has(id)) continue;
    seen.add(id);
    next.push(id);
  }
  return { ok: true, ids: next };
}
