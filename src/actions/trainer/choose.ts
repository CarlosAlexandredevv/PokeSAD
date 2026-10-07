"use server";

import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isTrainerId, type TrainerId } from "@/lib/trainers";

export type ChooseTrainerResult =
  | { ok: true; trainer: TrainerId }
  | { ok: false; error: string };

export async function chooseTrainer(id: string): Promise<ChooseTrainerResult> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return { ok: false, error: "Não autenticado." };
  }

  if (!isTrainerId(id)) {
    return { ok: false, error: "Treinador inválido." };
  }

  const updated = await prisma.user.updateMany({
    where: { id: session.user.id, trainer: null },
    data: { trainer: id },
  });

  if (updated.count === 0) {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { trainer: true },
    });
    if (user?.trainer) {
      return { ok: false, error: "Treinador já escolhido." };
    }
    return { ok: false, error: "Usuário não encontrado." };
  }

  return { ok: true, trainer: id };
}
