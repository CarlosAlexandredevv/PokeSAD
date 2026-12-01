import type { BattleState } from "./types.ts";

export function resolveBattleActor(
  userId: string | null | undefined,
  hostUserId: string,
  guestUserId: string,
): string | null {
  if (!userId) return null;
  if (userId === hostUserId || userId === guestUserId) return userId;
  return null;
}

export function battlePerspective(
  state: BattleState,
  myUserId: string | undefined,
): "host" | "guest" | null {
  if (!myUserId) return null;
  if (state.host.userId === myUserId) return "host";
  if (state.guest.userId === myUserId) return "guest";
  return null;
}

export function preferNewerBattleState(
  current: BattleState | null,
  incoming: BattleState,
): BattleState {
  if (!current) return incoming;
  if (incoming.turn < current.turn) return current;
  if (current.status === "finished" && incoming.status !== "finished") return current;
  if (incoming.turn === current.turn && incoming.logs.length < current.logs.length) return current;
  return incoming;
}
