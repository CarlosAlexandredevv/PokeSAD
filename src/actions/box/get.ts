"use server";

import { requireUserId } from "@/actions/team/session";
import { prisma } from "@/lib/prisma";

export async function getBox(): Promise<
  { ok: true; pokemonIds: number[] } | { ok: false; error: "Não autenticado." }
> {
  const session = await requireUserId();
  if (!session.ok) return session;
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { boxIds: true },
  });
  if (!user) return { ok: false, error: "Não autenticado." };
  return { ok: true, pokemonIds: user.boxIds };
}
