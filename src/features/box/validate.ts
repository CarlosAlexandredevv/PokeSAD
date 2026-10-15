export const BOX_CAPACITY_MAX = 300;

export function toggleBoxId(
  current: readonly number[],
  id: number,
  maxCapacity: number = BOX_CAPACITY_MAX,
): { ok: true; ids: number[] } | { ok: false; error: "Capacidade máxima da box atingida." } {
  if (current.includes(id)) {
    return { ok: true, ids: current.filter((item) => item !== id) };
  }
  if (current.length >= maxCapacity) {
    return { ok: false, error: "Capacidade máxima da box atingida." };
  }
  return { ok: true, ids: [...current, id] };
}

export function validateBoxIds(
  ids: number[],
  isKnown: (id: number) => boolean,
  maxCapacity: number = BOX_CAPACITY_MAX,
): { ok: true; ids: number[] } | { ok: false; error: "Pokémon inválido." | "Capacidade máxima da box atingida." } {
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
  if (next.length > maxCapacity) {
    return { ok: false, error: "Capacidade máxima da box atingida." };
  }
  return { ok: true, ids: next };
}
