import type { SavedTeam } from "@/features/teams/types";

export function toSavedTeam(team: {
  id: string;
  name: string;
  pokemonIds: number[];
  updatedAt: Date;
}): SavedTeam {
  return {
    id: team.id,
    name: team.name,
    pokemonIds: team.pokemonIds,
    updatedAt: team.updatedAt.toISOString(),
  };
}
