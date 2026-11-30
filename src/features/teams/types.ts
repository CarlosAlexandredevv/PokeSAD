export { TEAM_CAPACITY, TEAM_NAME_MAX, TEAM_POKEMON_MAX } from "./validate";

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
  | "Limite de 12 times."
  | "Não foi possível guardar neste aparelho.";

export type TeamResult<T> = ({ ok: true } & T) | { ok: false; error: TeamErrorMessage };
