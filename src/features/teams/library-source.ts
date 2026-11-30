import type { SavedTeam, TeamErrorMessage } from "@/features/teams/types";

export type TeamLibrarySource = {
  list: () => Promise<{ ok: true; teams: SavedTeam[] } | { ok: false; error: TeamErrorMessage }>;
  create: (input: { name: string; pokemonIds: number[] }) => Promise<
    { ok: true; team: SavedTeam } | { ok: false; error: TeamErrorMessage }
  >;
  update: (id: string, pokemonIds: number[]) => Promise<
    { ok: true; team: SavedTeam } | { ok: false; error: TeamErrorMessage }
  >;
  rename: (id: string, name: string) => Promise<
    { ok: true; team: SavedTeam } | { ok: false; error: TeamErrorMessage }
  >;
  delete: (id: string) => Promise<{ ok: true } | { ok: false; error: TeamErrorMessage }>;
};