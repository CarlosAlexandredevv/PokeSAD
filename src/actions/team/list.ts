"use server";

import { prisma } from "@/lib/prisma";
import type { SavedTeam, TeamErrorMessage } from "@/features/teams/types";
import { toSavedTeam } from "./map";
import { requireUserId } from "./session";

export async function listTeams(): Promise<
  { ok: true; teams: SavedTeam[] } | { ok: false; error: TeamErrorMessage }
> {
  const session = await requireUserId();
  if (!session.ok) return session;
  const rows = await prisma.team.findMany({
    where: { userId: session.userId },
    orderBy: { updatedAt: "desc" },
    select: { id: true, name: true, pokemonIds: true, updatedAt: true },
  });
  return { ok: true, teams: rows.map(toSavedTeam) };
}
