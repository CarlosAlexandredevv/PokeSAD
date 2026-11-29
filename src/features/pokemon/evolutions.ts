import evolvedIds from "../../../data/evolved.json" with { type: "json" };

const EVOLVED = new Set<number>(evolvedIds);

/** A espécie já é evolução de outra. A primeira forma da linha fica de fora. */
export function isEvolution(id: number): boolean {
  return EVOLVED.has(id);
}
