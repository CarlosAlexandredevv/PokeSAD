"use server";

import { requireUserId } from "@/actions/team/session";
import {
  createChallenge,
  getMatch,
  getOnlineTrainers,
  getPendingChallengeForUser,
  getOutgoingChallenge,
  initMatch,
  submitMatchAction,
  updatePresence,
} from "@/features/battle/store";
import type { BattleAction, BattleState } from "@/features/battle/types";
import { getTrainer, type TrainerId } from "@/features/trainers/trainers";

export async function heartbeatAction(params: {
  trainerId: string;
  trainerName: string;
  pokemonIds: number[];
  status?: "idle" | "looking" | "in_battle";
}) {
  const session = await requireUserId();
  const userId = session.ok ? session.userId : "guest-user";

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
    onlineTrainers: onlineTrainers.filter((t) => t.userId !== userId),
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
  const session = await requireUserId();
  const userId = session.ok ? session.userId : "guest-user";

  const challenge = createChallenge(
    userId,
    params.targetUserId,
    params.trainerId,
    params.trainerName,
    params.pokemonIds,
  );

  return { ok: true as const, challenge };
}

export async function respondChallengeAction(params: {
  challengeId: string;
  accept: boolean;
  trainerId: string;
  trainerName: string;
  pokemonIds: number[];
}) {
  const session = await requireUserId();
  const userId = session.ok ? session.userId : "guest-user";

  const incoming = getPendingChallengeForUser(userId);
  if (!incoming || incoming.id !== params.challengeId) {
    return { ok: false as const, error: "Desafio expirado ou não encontrado." };
  }

  if (!params.accept) {
    incoming.status = "declined";
    return { ok: true as const, accepted: false, matchId: null };
  }

  incoming.status = "accepted";
  const match = initMatch(
    {
      id: incoming.fromUserId,
      trainerId: incoming.fromTrainerId,
      trainerName: incoming.fromTrainerName,
      pokemonIds: incoming.fromPokemonIds,
    },
    {
      id: userId,
      trainerId: params.trainerId,
      trainerName: params.trainerName,
      pokemonIds: params.pokemonIds,
    },
    false,
  );

  incoming.matchId = match.id;

  return { ok: true as const, accepted: true, matchId: match.id };
}

export async function startSoloBattleAction(params: {
  botTrainerId: string;
  playerTrainerId: string;
  playerTrainerName: string;
  playerPokemonIds: number[];
}) {
  const session = await requireUserId();
  const userId = session.ok ? session.userId : `player-${Date.now()}`;

  const botCatalog = getTrainer(params.botTrainerId as TrainerId);
  const botTrainerName = botCatalog ? botCatalog.name : "Treinador Rival";

  // Time padrão do bot caso não especificado
  const botPokemonIds = [6, 9, 3, 143, 149, 130]; // Charizard, Blastoise, Venusaur, Snorlax, Dragonite, Gyarados

  const match = initMatch(
    {
      id: userId,
      trainerId: params.playerTrainerId,
      trainerName: params.playerTrainerName,
      pokemonIds: params.playerPokemonIds.length > 0 ? params.playerPokemonIds : [25, 6, 9],
    },
    {
      id: `bot-${params.botTrainerId}`,
      trainerId: params.botTrainerId,
      trainerName: botTrainerName,
      pokemonIds: botPokemonIds,
    },
    true, // isSolo
  );

  return { ok: true as const, matchId: match.id, state: match.state };
}

export async function getBattleStateAction(matchId: string) {
  const session = await requireUserId();
  const userId = session.ok ? session.userId : "guest-user";

  const match = getMatch(matchId);
  if (!match) {
    return { ok: false as const, error: "Partida não encontrada." };
  }

  const isHost = match.state.host.userId === userId;
  const isGuest = match.state.guest.userId === userId;
  const myAction = isHost ? match.hostAction : isGuest ? match.guestAction : undefined;

  return {
    ok: true as const,
    state: match.state,
    isSolo: match.isSolo,
    isWaitingForOpponent: Boolean(myAction && !match.isSolo),
  };
}

export async function submitBattleActionAction(params: {
  matchId: string;
  action: BattleAction;
}) {
  const session = await requireUserId();
  const match = getMatch(params.matchId);
  if (!match) {
    return { ok: false as const, error: "Partida não encontrada." };
  }

  // Detect user side
  let actingUserId = session.ok ? session.userId : "";
  if (!actingUserId || (match.state.host.userId !== actingUserId && match.state.guest.userId !== actingUserId)) {
    // Fallback: se é solo, assume host
    actingUserId = match.state.host.userId;
  }

  const result = submitMatchAction(params.matchId, actingUserId, params.action);
  if (!result) {
    return { ok: false as const, error: "Não foi possível registrar o turno." };
  }

  return {
    ok: true as const,
    state: result.match.state,
    turnExecuted: result.turnExecuted,
  };
}
