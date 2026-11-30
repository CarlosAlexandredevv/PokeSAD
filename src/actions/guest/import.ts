"use server";

import { requireUserId } from "@/actions/team/session";
import { guestImportNotice, mergeGuestIntoAccount, type GuestImport } from "@/features/guest/merge";
import { getPokemonById } from "@/features/pokemon/pool";
import { isTrainerId } from "@/features/trainers/trainers";
import { prisma } from "@/lib/prisma";

export async function importGuest(input: GuestImport): Promise<
  { ok: true; notice: string | null } | { ok: false; error: "Não autenticado." | "Não foi possível guardar na conta." }
> {
  const session = await requireUserId();
  if (!session.ok) return session;

  try {
    const outcome = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${session.userId} FOR UPDATE`;
      const account = await tx.user.findUnique({
        where: { id: session.userId },
        select: {
          trainer: true,
          boxIds: true,
          teams: { select: { name: true, pokemonIds: true } },
        },
      });
      if (!account) return { missing: true as const };
      const merged = mergeGuestIntoAccount(
        { trainer: account.trainer, boxIds: account.boxIds, teams: account.teams },
        input,
        (id) => getPokemonById(id) !== undefined,
        isTrainerId,
      );
      await tx.user.update({
        where: { id: session.userId },
        data: { trainer: merged.trainer, boxIds: merged.boxIds },
      });
      if (merged.teamsToCreate.length > 0) {
        await tx.team.createMany({
          data: merged.teamsToCreate.map((team) => ({
            userId: session.userId,
            name: team.name,
            pokemonIds: team.pokemonIds,
          })),
        });
      }
      return { missing: false as const, notice: guestImportNotice(merged) };
    });
    if (outcome.missing) return { ok: false, error: "Não autenticado." };
    return { ok: true, notice: outcome.notice };
  } catch {
    return { ok: false, error: "Não foi possível guardar na conta." };
  }
}