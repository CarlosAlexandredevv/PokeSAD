"use server";

import { requireUserId } from "@/actions/team/session";
import { validateBoxIds } from "@/features/box/validate";
import { getPokemonById } from "@/features/pokemon/pool";
import { prisma } from "@/lib/prisma";

const isKnown = (id: number) => getPokemonById(id) !== undefined;

export async function toggleBoxPokemon(id: number): Promise<
  { ok: true; pokemonIds: number[] } | { ok: false; error: "Não autenticado." | "Pokémon inválido." }
> {
  const session = await requireUserId();
  if (!session.ok) return session;

  const incoming = validateBoxIds([id], isKnown);
  if (!incoming.ok) return incoming;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { boxIds: true },
  });
  if (!user) return { ok: false, error: "Não autenticado." };

  const has = user.boxIds.includes(id);
  const pokemonIds = has ? user.boxIds.filter((owned) => owned !== id) : [...user.boxIds, id];
  await prisma.user.update({
    where: { id: session.userId },
    data: { boxIds: pokemonIds },
  });
  return { ok: true, pokemonIds };
}
