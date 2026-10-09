export const TEAM_NAME_MAX = 24;
export const TEAM_POKEMON_MAX = 6;
export const TEAM_CAPACITY = 12;

export type SavedTeam = {
  id: string;
  name: string;
  pokemonIds: number[];
  updatedAt: string;
};

export type OpenTeam = {
  id: string;
  name: string;
  savedIds: number[];
};

export type TeamErrorMessage =
  | "Não autenticado."
  | "Time não encontrado."
  | "Nome inválido."
  | "Já existe um time com esse nome."
  | "Time inválido."
  | "Limite de 12 times.";

export type TeamResult<T> = ({ ok: true } & T) | { ok: false; error: TeamErrorMessage };
