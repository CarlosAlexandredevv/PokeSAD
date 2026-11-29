import type { Pokemon } from "../pokemon/pool.ts";
import { getPokemonById } from "../pokemon/pool.ts";
import { createBattlePokemon, executeTurn, getBotAction } from "./engine.ts";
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

  // Prune trainers inactive for > 25 seconds
  const cutoff = Date.now() - 25000;
  for (const [id, t] of trainers.entries()) {
    if (t.lastSeen < cutoff) trainers.delete(id);
  }

  return Array.from(trainers.values());
}

export function getOnlineTrainers(excludeUserId?: string): OnlineTrainer[] {
  const cutoff = Date.now() - 25000;
  const list: OnlineTrainer[] = [];
  for (const [id, t] of trainers.entries()) {
    if (t.lastSeen >= cutoff) {
      if (!excludeUserId || id !== excludeUserId) {
        list.push(t);
      }
    } else {
      trainers.delete(id);
    }
  }
  return list;
}

export function createChallenge(
  fromUserId: string,
  toUserId: string,
  fromTrainerId: string,
  fromTrainerName: string,
  fromPokemonIds: number[],
): StoredChallenge {
  const id = `ch-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const challenge: StoredChallenge = {
    id,
    fromUserId,
    toUserId,
    fromTrainerId,
    fromTrainerName,
    fromPokemonIds,
    status: "pending",
    createdAt: Date.now(),
  };
  challenges.set(id, challenge);
  return challenge;
}

export function getPendingChallengeForUser(userId: string): StoredChallenge | undefined {
  const cutoff = Date.now() - 40000; // 40s expiration
  for (const [id, ch] of challenges.entries()) {
    if (ch.createdAt < cutoff) {
      challenges.delete(id);
      continue;
    }
    if (ch.toUserId === userId && ch.status === "pending") {
      return ch;
    }
  }
  return undefined;
}

export function getOutgoingChallenge(userId: string): StoredChallenge | undefined {
  const cutoff = Date.now() - 40000;
  for (const [id, ch] of challenges.entries()) {
    if (ch.createdAt < cutoff) {
      challenges.delete(id);
      continue;
    }
    if (ch.fromUserId === userId) {
      return ch;
    }
  }
  return undefined;
}

function resolvePokemonList(ids: number[]): Pokemon[] {
  return ids
    .map((id) => getPokemonById(id))
    .filter((p): p is Pokemon => p !== undefined);
}

export function initMatch(
  hostUser: { id: string; trainerId: string; trainerName: string; pokemonIds: number[] },
  guestUser: { id: string; trainerId: string; trainerName: string; pokemonIds: number[] },
  isSolo = false,
): StoredMatch {
  const matchId = `match-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

  const hostTeam = resolvePokemonList(hostUser.pokemonIds).map(createBattlePokemon);
  const guestTeam = resolvePokemonList(guestUser.pokemonIds).map(createBattlePokemon);

  const hostSide: BattleSide = {
    userId: hostUser.id,
    trainerId: hostUser.trainerId,
    trainerName: hostUser.trainerName,
    team: hostTeam.length > 0 ? hostTeam : [createBattlePokemon(getPokemonById(6)!)],
    activeIndex: 0,
  };

  const guestSide: BattleSide = {
    userId: guestUser.id,
    trainerId: guestUser.trainerId,
    trainerName: guestUser.trainerName,
    team: guestTeam.length > 0 ? guestTeam : [createBattlePokemon(getPokemonById(9)!)],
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

  if (match.isSolo) {
    // Solo vs Bot: Bot immediately decides action!
    const botAction = getBotAction(match.state.guest, match.state.host);
    const nextState = executeTurn(match.state, action, botAction);
    match.state = nextState;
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
