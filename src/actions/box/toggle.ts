"use server";

import { requireUserId } from "@/actions/team/session";
import { BOX_CAPACITY_MAX, toggleBoxId } from "@/features/box/validate";
import { getPokemonById } from "@/features/pokemon/pool";
import { prisma } from "@/lib/prisma";

const isKnown = (id: number) => getPokemonById(id) !== undefined;

export async function toggleBoxPokemon(id: number): Promise<
  | { ok: true; pokemonIds: number[] }
  | {
      ok: false;
      error:
        | "Não autenticado."
        | "Pokémon inválido."
        | "Capacidade máxima da box atingida."
        | "Não foi possível atualizar a box.";
    }
> {
  const session = await requireUserId();
  if (!session.ok) return session;

  if (!Number.isInteger(id) || !isKnown(id)) {
    return { ok: false, error: "Pokémon inválido." };
  }

  try {
    return await prisma.$transaction(async (tx) => {
      // Bloqueio atômico de linha no Postgres via FOR UPDATE para evitar corrida
      const users = await tx.$queryRaw<{ boxIds: number[] }[]>`
        SELECT "boxIds" FROM "user" WHERE id = ${session.userId} FOR UPDATE
      `;
      const currentBox = users[0]?.boxIds ?? [];
      const result = toggleBoxId(currentBox, id, BOX_CAPACITY_MAX);
      if (!result.ok) {
        return result;
      }

      await tx.user.update({
        where: { id: session.userId },
        data: { boxIds: result.ids },
      });

      return { ok: true, pokemonIds: result.ids };
    });
  } catch {
    return { ok: false, error: "Não foi possível atualizar a box." };
  }
}
