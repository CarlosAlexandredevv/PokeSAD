"use server";

import { prisma } from "@/lib/prisma";
import { getPokemonById } from "@/features/pokemon/pool";
import type { SavedTeam, TeamErrorMessage } from "@/features/teams/types";
import { validatePokemonIds } from "@/features/teams/validate";
import { toSavedTeam } from "./map";
import { requireUserId } from "./session";

export async function updateTeam(
  id: string,
  pokemonIds: number[],
): Promise<{ ok: true; team: SavedTeam } | { ok: false; error: TeamErrorMessage }> {
  const session = await requireUserId();
  if (!session.ok) return session;
  const ids = validatePokemonIds(pokemonIds, (pokeId) => getPokemonById(pokeId) !== undefined);
  if (!ids.ok) return ids;

  const updated = await prisma.team.updateMany({
    where: { id, userId: session.userId },
    data: { pokemonIds: ids.ids },
  });
  if (updated.count === 0) return { ok: false, error: "Time não encontrado." };

  const team = await prisma.team.findFirst({
    where: { id, userId: session.userId },
    select: { id: true, name: true, pokemonIds: true, updatedAt: true },
  });
  if (!team) return { ok: false, error: "Time não encontrado." };
  return { ok: true, team: toSavedTeam(team) };
}
