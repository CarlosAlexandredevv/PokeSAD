"use server";

import { prisma } from "@/lib/prisma";
import type { SavedTeam, TeamErrorMessage } from "@/features/teams/types";
import { validateTeamName } from "@/features/teams/validate";
import { toSavedTeam } from "./map";
import { teamNameTaken } from "./names";
import { requireUserId } from "./session";

export async function renameTeam(
  id: string,
  rawName: string,
): Promise<{ ok: true; team: SavedTeam } | { ok: false; error: TeamErrorMessage }> {
  const session = await requireUserId();
  if (!session.ok) return session;
  const name = validateTeamName(rawName);
  if (!name.ok) return name;
  if (await teamNameTaken(session.userId, name.name, id)) {
    return { ok: false, error: "Já existe um time com esse nome." };
  }

  const updated = await prisma.team.updateMany({
    where: { id, userId: session.userId },
    data: { name: name.name },
  });
  if (updated.count === 0) return { ok: false, error: "Time não encontrado." };

  const team = await prisma.team.findFirst({
    where: { id, userId: session.userId },
    select: { id: true, name: true, pokemonIds: true, updatedAt: true },
  });
  if (!team) return { ok: false, error: "Time não encontrado." };
  return { ok: true, team: toSavedTeam(team) };
}
