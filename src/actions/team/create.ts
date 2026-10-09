"use server";

import { prisma } from "@/lib/prisma";
import { getPokemonById } from "@/features/pokemon/pool";
import type { SavedTeam, TeamErrorMessage } from "@/features/teams/types";
import { validatePokemonIds, validateTeamCapacity, validateTeamName } from "@/features/teams/validate";
import { toSavedTeam } from "./map";
import { teamNameTaken } from "./names";
import { requireUserId } from "./session";

export async function createTeam(input: {
  name: string;
  pokemonIds: number[];
}): Promise<{ ok: true; team: SavedTeam } | { ok: false; error: TeamErrorMessage }> {
  const session = await requireUserId();
  if (!session.ok) return session;

  const name = validateTeamName(input.name);
  if (!name.ok) return name;
  const ids = validatePokemonIds(input.pokemonIds, (id) => getPokemonById(id) !== undefined);
  if (!ids.ok) return ids;

  const existingCount = await prisma.team.count({ where: { userId: session.userId } });
  const capacity = validateTeamCapacity(existingCount);
  if (!capacity.ok) return capacity;
  if (await teamNameTaken(session.userId, name.name)) {
    return { ok: false, error: "Já existe um time com esse nome." };
  }

  const team = await prisma.team.create({
    data: { userId: session.userId, name: name.name, pokemonIds: ids.ids },
    select: { id: true, name: true, pokemonIds: true, updatedAt: true },
  });
  return { ok: true, team: toSavedTeam(team) };
}
