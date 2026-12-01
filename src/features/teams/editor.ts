import { samePokemonIds } from "./validate.ts";

export type TeamEditorStatus = "empty" | "unsaved" | "saved" | "dirty";

export type LeaveChoice =
  | "save-and-continue"
  | "discard-and-continue"
  | "restore"
  | "cancel";

export type LeaveIntent = "new" | "open";

export const STATUS_LABEL: Record<TeamEditorStatus, string> = {
  empty: "VAZIO",
  unsaved: "NÃO GRAVADO",
  saved: "SALVO",
  dirty: "ALTERADO",
};

export function teamStatus(
  savedIds: readonly number[] | null,
  allyIds: readonly number[],
): TeamEditorStatus {
  if (savedIds === null) return allyIds.length === 0 ? "empty" : "unsaved";
  return samePokemonIds(savedIds, allyIds) ? "saved" : "dirty";
}

export function canSave(count: number): boolean {
  return count >= 1 && count <= 6;
}

export function saveTeamEnabled(status: TeamEditorStatus, count: number): boolean {
  return (status === "unsaved" || status === "dirty") && canSave(count);
}

export function saveTeamTitle(
  status: TeamEditorStatus,
  count: number,
  openName?: string | null,
): string {
  if (!canSave(count)) return "O time precisa ter entre 1 e 6 Pokémon para salvar.";
  if (status === "saved") {
    return openName ? `Time "${openName}" já está salvo.` : "Time já salvo.";
  }
  if (openName) return `Salvar alterações em "${openName}".`;
  return "Salvar o time atual.";
}

export function leaveChoices(status: TeamEditorStatus, allyCount: number): LeaveChoice[] {
  if (status === "saved" || status === "empty") return [];
  if (canSave(allyCount)) {
    return ["save-and-continue", "discard-and-continue", "cancel"];
  }
  if (status === "dirty") return ["restore", "cancel"];
  return ["discard-and-continue", "cancel"];
}

export function leaveActionLabel(choice: LeaveChoice, intent: LeaveIntent): string {
  if (choice === "save-and-continue") {
    return intent === "new" ? "SALVAR E COMEÇAR" : "SALVAR E ABRIR";
  }
  if (choice === "discard-and-continue") return "DESCARTAR E SEGUIR";
  if (choice === "restore") return "RESTAURAR";
  return "CANCELAR";
}

export function swapNeighbor(
  ids: readonly number[],
  index: number,
  direction: "previous" | "next",
): number[] {
  const target = direction === "previous" ? index - 1 : index + 1;
  const copy = [...ids];
  const current = copy[index];
  const neighbor = copy[target];
  if (current === undefined || neighbor === undefined) return copy;
  copy[index] = neighbor;
  copy[target] = current;
  return copy;
}
