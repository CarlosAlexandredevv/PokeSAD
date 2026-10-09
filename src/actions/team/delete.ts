"use server";

import { prisma } from "@/lib/prisma";
import type { TeamErrorMessage } from "@/features/teams/types";
import { requireUserId } from "./session";

export async function deleteTeam(
  id: string,
): Promise<{ ok: true } | { ok: false; error: TeamErrorMessage }> {
  const session = await requireUserId();
  if (!session.ok) return session;
  const deleted = await prisma.team.deleteMany({
    where: { id, userId: session.userId },
  });
  if (deleted.count === 0) return { ok: false, error: "Time não encontrado." };
  return { ok: true };
}
