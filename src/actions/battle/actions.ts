"use server";

import { requireUserId } from "@/actions/team/session";
import {
  battleTeamIds,
  createChallenge,
  getMatch,
  getPendingChallengeById,
  getPendingChallengeForUser,
  getOutgoingChallenge,
  initMatch,
  isTrainerInBattle,
  submitMatchAction,
  updatePresence,
} from "@/features/battle/store";
import { resolveBattleActor } from "@/features/battle/view-state";
import type { BattleAction, BattleState } from "@/features/battle/types";
import { getTrainer, type TrainerId } from "@/features/trainers/trainers";

async function battleUserId() {
  const session = await requireUserId();
  if (!session.ok) return { ok: false as const, error: "Não autenticado." };
  return { ok: true as const, userId: session.userId };
}

export async function heartbeatAction(params: {
  trainerId: string;
  trainerName: string;
  pokemonIds: number[];
  status?: "idle" | "looking" | "in_battle";
}) {
  const session = await battleUserId();
  if (!session.ok) return session;
  const userId = session.userId;

  const onlineTrainers = updatePresence(
    userId,
    params.trainerId,
    params.trainerName,
    params.pokemonIds,
    params.status || "looking",
  );

  const pendingIncoming = getPendingChallengeForUser(userId);
  const outgoing = getOutgoingChallenge(userId);

  return {
    ok: true as const,
    userId,
    onlineTrainers: onlineTrainers.filter((trainer) => trainer.userId !== userId),
    pendingIncoming: pendingIncoming || null,
    outgoing: outgoing || null,
  };
}

export async function sendChallengeAction(params: {
  targetUserId: string;
  trainerId: string;
  trainerName: string;
  pokemonIds: number[];
}) {
  const session = await battleUserId();
  if (!session.ok) return session;

  const challenge = createChallenge(
    session.userId,
    params.targetUserId,
    params.trainerId,
    params.trainerName,
    params.pokemonIds,
  );

  if (!challenge) {
    return {
      ok: false as const,
      error: "Não foi possível enviar o desafio. Confira o time e se o treinador ainda está na sala.",
    };
  }

  return { ok: true as const, challenge };
}

export async function respondChallengeAction(params: {
  challengeId: string;
  accept: boolean;
  trainerId: string;
  trainerName: string;
  pokemonIds: number[];
}) {
  const session = await battleUserId();
  if (!session.ok) return { ...session, accepted: false, matchId: null };

  const incoming = getPendingChallengeById(session.userId, params.challengeId);
  if (!incoming) {
    return { ok: false as const, error: "Desafio expirado ou não encontrado.", accepted: false, matchId: null };
  }

  if (!params.accept) {
    incoming.status = "declined";
    return { ok: true as const, accepted: false, matchId: null };
  }

  const pokemonIds = battleTeamIds(params.pokemonIds);
  if (!pokemonIds) {
    return {
      ok: false as const,
      error: "Monte um time de 1 a 6 Pokémon para batalhar.",
      accepted: false,
      matchId: null,
    };
  }

  if (isTrainerInBattle(incoming.fromUserId)) {
    incoming.status = "declined";
    return {
      ok: false as const,
      error: "O desafiante já entrou em outra batalha.",
      accepted: false,
      matchId: null,
    };
  }

  const match = initMatch(
    {
      id: incoming.fromUserId,
      trainerId: incoming.fromTrainerId,
      trainerName: incoming.fromTrainerName,
      pokemonIds: incoming.fromPokemonIds,
    },
    {
      id: session.userId,
      trainerId: params.trainerId,
      trainerName: params.trainerName,
      pokemonIds,
    },
    false,
  );

  if (!match) {
    return {
      ok: false as const,
      error: "Não foi possível iniciar a batalha.",
      accepted: false,
      matchId: null,
    };
  }

  incoming.status = "accepted";
  incoming.matchId = match.id;

  return { ok: true as const, accepted: true, matchId: match.id };
}

export async function startSoloBattleAction(params: {
  botTrainerId: string;
  playerTrainerId: string;
  playerTrainerName: string;
  playerPokemonIds: number[];
}) {
  const session = await battleUserId();
  if (!session.ok) return { ...session, matchId: null, state: null };

  const pokemonIds = battleTeamIds(params.playerPokemonIds);
  if (!pokemonIds) {
    return {
      ok: false as const,
      error: "Monte um time de 1 a 6 Pokémon para batalhar.",
      matchId: null,
      state: null,
    };
  }

  const botCatalog = getTrainer(params.botTrainerId as TrainerId);
  const botTrainerName = botCatalog ? botCatalog.name : "Treinador Rival";
  const botPokemonIds = [6, 9, 3, 143, 149, 130];

  const match = initMatch(
    {
      id: session.userId,
      trainerId: params.playerTrainerId,
      trainerName: params.playerTrainerName,
      pokemonIds,
    },
    {
      id: `bot-${params.botTrainerId}`,
      trainerId: params.botTrainerId,
      trainerName: botTrainerName,
      pokemonIds: botPokemonIds,
    },
    true,
  );

  if (!match) {
    return { ok: false as const, error: "Não foi possível iniciar a batalha.", matchId: null, state: null };
  }

  return { ok: true as const, matchId: match.id, state: match.state };
}

export async function getBattleStateAction(matchId: string) {
  const session = await battleUserId();
  if (!session.ok) return session;

  const match = getMatch(matchId);
  const actor = match
    ? resolveBattleActor(session.userId, match.state.host.userId, match.state.guest.userId)
    : null;
  if (!match || !actor) {
    return { ok: false as const, error: "Partida não encontrada." };
  }

  const isHost = match.state.host.userId === actor;
  const myAction = isHost ? match.hostAction : match.guestAction;

  return {
    ok: true as const,
    state: match.state satisfies BattleState,
    isSolo: match.isSolo,
    isWaitingForOpponent: Boolean(myAction && !match.isSolo),
  };
}

export async function submitBattleActionAction(params: {
  matchId: string;
  action: BattleAction;
}) {
  const session = await battleUserId();
  if (!session.ok) return session;

  const match = getMatch(params.matchId);
  const actor = match
    ? resolveBattleActor(session.userId, match.state.host.userId, match.state.guest.userId)
    : null;
  if (!match || !actor) {
    return { ok: false as const, error: "Partida não encontrada." };
  }

  const result = submitMatchAction(params.matchId, actor, params.action);
  if (!result) {
    return { ok: false as const, error: "Ação inválida." };
  }

  return {
    ok: true as const,
    state: result.match.state,
    turnExecuted: result.turnExecuted,
  };
}
