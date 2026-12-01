export type OutgoingSnapshot = {
  id: string;
  status: "pending" | "accepted" | "declined";
  matchId?: string;
} | null;

export type OutgoingSeen = {
  enteredMatchId: string | null;
  declinedId: string | null;
  hadOutgoing: boolean;
};

export function noticeForOutgoing(
  outgoing: OutgoingSnapshot,
  seen: OutgoingSeen,
): {
  notice: "enter" | "declined" | "none";
  matchId?: string;
  clearSent: boolean;
  seen: OutgoingSeen;
} {
  if (outgoing?.status === "accepted" && outgoing.matchId) {
    const already = seen.enteredMatchId === outgoing.matchId;
    return {
      notice: already ? "none" : "enter",
      matchId: outgoing.matchId,
      clearSent: false,
      seen: { ...seen, enteredMatchId: outgoing.matchId, hadOutgoing: true },
    };
  }

  if (outgoing?.status === "declined") {
    const already = seen.declinedId === outgoing.id;
    return {
      notice: already ? "none" : "declined",
      clearSent: !already,
      seen: { ...seen, declinedId: outgoing.id, hadOutgoing: false },
    };
  }

  return {
    notice: "none",
    clearSent: outgoing === null && seen.hadOutgoing,
    seen: { ...seen, hadOutgoing: outgoing !== null },
  };
}
