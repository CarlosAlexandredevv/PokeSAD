import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { noticeForOutgoing, type OutgoingSeen } from "./lobby-sync.ts";

const emptySeen: OutgoingSeen = {
  enteredMatchId: null,
  declinedId: null,
  hadOutgoing: false,
};

describe("aviso do desafio enviado", () => {
  it("entra na partida aceita uma única vez", () => {
    const accepted = { id: "c1", status: "accepted" as const, matchId: "match-1" };
    const first = noticeForOutgoing(accepted, emptySeen);
    assert.equal(first.notice, "enter");
    assert.equal(first.matchId, "match-1");

    const second = noticeForOutgoing(accepted, first.seen);
    assert.equal(second.notice, "none");
  });

  it("avisa a recusa uma única vez e libera o botão", () => {
    const declined = { id: "c2", status: "declined" as const };
    const first = noticeForOutgoing(declined, emptySeen);
    assert.equal(first.notice, "declined");
    assert.equal(first.clearSent, true);

    const second = noticeForOutgoing(declined, first.seen);
    assert.equal(second.notice, "none");
    assert.equal(second.clearSent, false);
  });

  it("libera o botão só depois que o desafio existiu e expirou", () => {
    const pending = { id: "c3", status: "pending" as const };
    const waiting = noticeForOutgoing(null, emptySeen);
    assert.equal(waiting.clearSent, false);

    const sent = noticeForOutgoing(pending, waiting.seen);
    assert.equal(sent.clearSent, false);
    assert.equal(sent.notice, "none");

    const expired = noticeForOutgoing(null, sent.seen);
    assert.equal(expired.clearSent, true);
    assert.equal(expired.notice, "none");
  });
});
