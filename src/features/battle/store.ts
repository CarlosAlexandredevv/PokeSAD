import { getPokemonById } from "../pokemon/pool.ts";
import { createBattlePokemon, executeTurn, getBotAction, isLegalBattleAction } from "./engine.ts";
import type { BattleAction, BattleSide, BattleState } from "./types.ts";

export type OnlineTrainer = {
  userId: string;
  trainerId: string;
  trainerName: string;
  pokemonIds: number[];
  status: "idle" | "looking" | "in_battle";
  lastSeen: number;
};

export type StoredChallenge = {
  id: string;
  fromUserId: string;
  toUserId: string;
  fromTrainerId: string;
  fromTrainerName: string;
  fromPokemonIds: number[];
  matchId?: string;
  status: "pending" | "accepted" | "declined";
  createdAt: number;
};

export type StoredMatch = {
  id: string;
  isSolo: boolean;
  state: BattleState;
  hostAction?: BattleAction;
  guestAction?: BattleAction;
  updatedAt: number;
};

// Global in-memory storage for active sessions, presence and fast turn resolution
const globalStore = globalThis as unknown as {
  __pokeSadTrainers?: Map<string, OnlineTrainer>;
  __pokeSadChallenges?: Map<string, StoredChallenge>;
  __pokeSadMatches?: Map<string, StoredMatch>;
};

if (!globalStore.__pokeSadTrainers) globalStore.__pokeSadTrainers = new Map();
if (!globalStore.__pokeSadChallenges) globalStore.__pokeSadChallenges = new Map();
if (!globalStore.__pokeSadMatches) globalStore.__pokeSadMatches = new Map();

const trainers = globalStore.__pokeSadTrainers;
const challenges = globalStore.__pokeSadChallenges;
const matches = globalStore.__pokeSadMatches;

export function resetBattleStoreForTests() {
  trainers.clear();
  challenges.clear();
  matches.clear();
}

const PRESENCE_TTL_MS = 25000;
const CHALLENGE_TTL_MS = 40000;
const MAX_BATTLE_TEAM = 6;

export function battleTeamIds(ids: number[]): number[] | null {
  const unique: number[] = [];
  for (const id of ids) {
    if (!Number.isInteger(id) || id <= 0 || unique.includes(id)) continue;
    if (!getPokemonById(id)) continue;
    unique.push(id);
    if (unique.length === MAX_BATTLE_TEAM) break;
  }
  return unique.length > 0 ? unique : null;
}

function pruneTrainers() {
  const cutoff = Date.now() - PRESENCE_TTL_MS;
  for (const [id, trainer] of trainers.entries()) {
    if (trainer.lastSeen < cutoff) trainers.delete(id);
  }
}

function pruneChallenges() {
  const cutoff = Date.now() - CHALLENGE_TTL_MS;
  for (const [id, challenge] of challenges.entries()) {
    if (challenge.createdAt < cutoff) challenges.delete(id);
  }
}

function markInBattle(userId: string) {
  const trainer = trainers.get(userId);
  if (!trainer) return;
  trainers.set(userId, { ...trainer, status: "in_battle", lastSeen: Date.now() });
}

export function isTrainerInBattle(userId: string): boolean {
  pruneTrainers();
  return trainers.get(userId)?.status === "in_battle";
}

export function updatePresence(
  userId: string,
  trainerId: string,
  trainerName: string,
  pokemonIds: number[],
  status: "idle" | "looking" | "in_battle" = "looking",
): OnlineTrainer[] {
  trainers.set(userId, {
    userId,
    trainerId,
    trainerName,
    pokemonIds,
    status,
    lastSeen: Date.now(),
  });

  return getOnlineTrainers();
}

export function getOnlineTrainers(excludeUserId?: string): OnlineTrainer[] {
  pruneTrainers();
  const list: OnlineTrainer[] = [];
  for (const [id, trainer] of trainers.entries()) {
    if (trainer.status === "in_battle") continue;
    if (!excludeUserId || id !== excludeUserId) list.push(trainer);
  }
  return list;
}

export function createChallenge(
  fromUserId: string,
  toUserId: string,
  fromTrainerId: string,
  fromTrainerName: string,
  fromPokemonIds: number[],
): StoredChallenge | null {
  if (fromUserId === toUserId) return null;
  const pokemonIds = battleTeamIds(fromPokemonIds);
  if (!pokemonIds) return null;

  pruneTrainers();
  const sender = trainers.get(fromUserId);
  const target = trainers.get(toUserId);
  if (!target || target.status !== "looking") return null;
  if (sender?.status === "in_battle") return null;

  pruneChallenges();
  for (const [id, challenge] of challenges.entries()) {
    if (challenge.fromUserId === fromUserId && challenge.status === "pending") {
      challenges.delete(id);
    }
  }

  const id = `ch-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const challenge: StoredChallenge = {
    id,
    fromUserId,
    toUserId,
    fromTrainerId,
    fromTrainerName,
    fromPokemonIds: pokemonIds,
    status: "pending",
    createdAt: Date.now(),
  };
  challenges.set(id, challenge);
  return challenge;
}

export function getPendingChallengeForUser(userId: string): StoredChallenge | undefined {
  pruneChallenges();
  let newest: StoredChallenge | undefined;
  for (const challenge of challenges.values()) {
    if (challenge.toUserId !== userId || challenge.status !== "pending") continue;
    if (!newest || challenge.createdAt >= newest.createdAt) newest = challenge;
  }
  return newest;
}

export function getPendingChallengeById(
  userId: string,
  challengeId: string,
): StoredChallenge | undefined {
  pruneChallenges();
  const challenge = challenges.get(challengeId);
  if (!challenge || challenge.toUserId !== userId || challenge.status !== "pending") return undefined;
  return challenge;
}

export function getOutgoingChallenge(userId: string): StoredChallenge | undefined {
  pruneChallenges();
  let accepted: StoredChallenge | undefined;
  let pending: StoredChallenge | undefined;
  let declined: StoredChallenge | undefined;

  for (const challenge of challenges.values()) {
    if (challenge.fromUserId !== userId) continue;
    if (challenge.status === "accepted" && challenge.matchId) {
      if (!accepted || challenge.createdAt >= accepted.createdAt) accepted = challenge;
    } else if (challenge.status === "pending") {
      if (!pending || challenge.createdAt >= pending.createdAt) pending = challenge;
    } else if (challenge.status === "declined") {
      if (!declined || challenge.createdAt >= declined.createdAt) declined = challenge;
    }
  }

  return accepted ?? pending ?? declined;
}

function teamFromIds(ids: number[]): BattleSide["team"] | null {
  const pokemonIds = battleTeamIds(ids);
  if (!pokemonIds) return null;
  return pokemonIds.map((id) => createBattlePokemon(getPokemonById(id)!));
}

export function initMatch(
  hostUser: { id: string; trainerId: string; trainerName: string; pokemonIds: number[] },
  guestUser: { id: string; trainerId: string; trainerName: string; pokemonIds: number[] },
  isSolo = false,
): StoredMatch | undefined {
  const hostTeam = teamFromIds(hostUser.pokemonIds);
  const guestTeam = teamFromIds(guestUser.pokemonIds);
  if (!hostTeam || !guestTeam) return undefined;

  const matchId = `match-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

  const hostSide: BattleSide = {
    userId: hostUser.id,
    trainerId: hostUser.trainerId,
    trainerName: hostUser.trainerName,
    team: hostTeam,
    activeIndex: 0,
  };

  const guestSide: BattleSide = {
    userId: guestUser.id,
    trainerId: guestUser.trainerId,
    trainerName: guestUser.trainerName,
    team: guestTeam,
    activeIndex: 0,
  };

  const state: BattleState = {
    roomId: matchId,
    status: "active",
    host: hostSide,
    guest: guestSide,
    turn: 1,
    logs: [
      {
        id: `init-1`,
        turn: 1,
        text: `Batalha iniciada entre ${hostUser.trainerName} e ${guestUser.trainerName}!`,
        tone: "normal",
      },
      {
        id: `init-2`,
        turn: 1,
        text: `${hostUser.trainerName} enviou ${hostSide.team[0].name.toUpperCase()}!`,
        tone: "switch",
      },
      {
        id: `init-3`,
        turn: 1,
        text: `${guestUser.trainerName} enviou ${guestSide.team[0].name.toUpperCase()}!`,
        tone: "switch",
      },
    ],
  };

  const match: StoredMatch = {
    id: matchId,
    isSolo,
    state,
    updatedAt: Date.now(),
  };

  matches.set(matchId, match);
  markInBattle(hostUser.id);
  markInBattle(guestUser.id);
  return match;
}

export function getMatch(matchId: string): StoredMatch | undefined {
  return matches.get(matchId);
}

export function submitMatchAction(
  matchId: string,
  userId: string,
  action: BattleAction,
): { match: StoredMatch; turnExecuted: boolean } | undefined {
  const match = matches.get(matchId);
  if (!match || match.state.status === "finished") return undefined;

  const isHost = match.state.host.userId === userId;
  const isGuest = match.state.guest.userId === userId;

  if (!isHost && !isGuest) return undefined;
  if (match.isSolo && !isHost) return undefined;

  const actorSide = isHost ? match.state.host : match.state.guest;
  if (!isLegalBattleAction(actorSide, action)) return undefined;

  if (action.type === "forfeit") {
    const winner = isHost ? match.state.guest : match.state.host;
    const loser = isHost ? match.state.host : match.state.guest;
    match.state = {
      ...match.state,
      status: "finished",
      winnerUserId: winner.userId,
      logs: [
        ...match.state.logs,
        {
          id: `forfeit-${match.state.turn}-${loser.userId}`,
          turn: match.state.turn,
          text: `${loser.trainerName} desistiu da batalha. ${winner.trainerName} venceu!`,
          tone: "faint",
        },
      ],
    };
    match.hostAction = undefined;
    match.guestAction = undefined;
    match.updatedAt = Date.now();
    return { match, turnExecuted: true };
  }

  if (match.isSolo) {
    const botAction = getBotAction(match.state.guest, match.state.host);
    match.state = executeTurn(match.state, action, botAction);
    match.hostAction = undefined;
    match.guestAction = undefined;
    match.updatedAt = Date.now();
    return { match, turnExecuted: true };
  }

  // PvP: wait for both players
  if (isHost) {
    match.hostAction = action;
  } else {
    match.guestAction = action;
  }

  if (match.hostAction && match.guestAction) {
    const nextState = executeTurn(match.state, match.hostAction, match.guestAction);
    match.state = nextState;
    match.hostAction = undefined;
    match.guestAction = undefined;
    match.updatedAt = Date.now();
    return { match, turnExecuted: true };
  }

  match.updatedAt = Date.now();
  return { match, turnExecuted: false };
}
