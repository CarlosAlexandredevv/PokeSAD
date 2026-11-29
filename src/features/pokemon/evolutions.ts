import evolvesIds from "../../../data/evolves.json" with { type: "json" };

const EVOLVES = new Set<number>(evolvesIds);

/** A espécie evolui quando a cadeia nacional tem pelo menos um próximo estágio. */
export function speciesEvolves(id: number): boolean {
  return EVOLVES.has(id);
}
