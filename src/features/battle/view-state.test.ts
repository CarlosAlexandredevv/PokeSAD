import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { battlePerspective, preferNewerBattleState, resolveBattleActor } from "./view-state.ts";
import type { BattleState } from "./types.ts";

function state(turn: number, status: BattleState["status"]): BattleState {
  return {
    roomId: "sala",
    status,
    turn,
    logs: [{ id: `log-${turn}`, turn, text: `turno ${turn}` }],
    host: {
      userId: "host",
      trainerId: "red",
      trainerName: "Red",
      team: [],
      activeIndex: 0,
    },
    guest: {
      userId: "guest",
      trainerId: "blue",
      trainerName: "Blue",
      team: [],
      activeIndex: 0,
    },
  };
}

describe("perspectiva e sincronização da batalha", () => {
  it("não trata quem não está na partida como o anfitrião", () => {
    assert.equal(resolveBattleActor(undefined, "host", "guest"), null);
    assert.equal(resolveBattleActor(null, "host", "guest"), null);
    assert.equal(resolveBattleActor("intruso", "host", "guest"), null);
    assert.equal(resolveBattleActor("host", "host", "guest"), "host");
    assert.equal(resolveBattleActor("guest", "host", "guest"), "guest");
  });

  it("não mostra o lado do anfitrião quando o id do jogador não chegou", () => {
    const battle = state(1, "active");
    assert.equal(battlePerspective(battle, undefined), null);
    assert.equal(battlePerspective(battle, "guest"), "guest");
    assert.equal(battlePerspective(battle, "host"), "host");
    assert.equal(battlePerspective(battle, "intruso"), null);
  });

  it("ignora uma resposta atrasada que voltaria o turno ou a vitória", () => {
    const current = state(2, "finished");
    const stale = state(1, "active");
    const sameTurn = state(2, "active");

    assert.equal(preferNewerBattleState(current, stale), current);
    assert.equal(preferNewerBattleState(current, sameTurn), current);
    assert.equal(preferNewerBattleState(stale, current), current);
    assert.equal(preferNewerBattleState(null, stale), stale);
  });
});
