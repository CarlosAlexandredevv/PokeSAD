import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getPokemonById } from "../pokemon/pool.ts";
import {
  createBattlePokemon,
  calculateDamage,
  executeTurn,
  isTeamWiped,
} from "./engine.ts";
import { getMovesForPokemon } from "./moves.ts";
import type { BattlePokemon, BattleSide, BattleState } from "./types.ts";

function battleMon(name: string, bst: number, hp: number, accuracy = 100): BattlePokemon {
  return {
    id: name.length,
    name,
    types: ["normal"],
    bst,
    sprite: "/sprites/test.png",
    currentHp: hp,
    maxHp: hp,
    fainted: false,
    moves: [
      {
        id: `move-${name}`,
        name: "Investida",
        type: "normal",
        power: 80,
        accuracy,
        category: "physical",
        description: "Investida de teste.",
      },
    ],
  };
}

function side(userId: string, trainerName: string, team: BattlePokemon[]): BattleSide {
  return {
    userId,
    trainerId: userId,
    trainerName,
    team,
    activeIndex: 0,
  };
}

describe("Battle Engine & Moves", () => {
  it("gera 4 movimentos consistentes com STABs e coberturas", () => {
    const charizard = getPokemonById(6)!; // Fogo / Voador
    const moves = getMovesForPokemon(charizard);

    assert.equal(moves.length, 4);
    const types = moves.map((m) => m.type);
    assert.ok(types.includes("fire"), "deve incluir golpe de fogo");
    assert.ok(types.includes("flying"), "deve incluir golpe voador");
  });

  it("calcula dano super efetivo 4x corretamente", () => {
    const golem = getPokemonById(76)!; // Pedra / Terra
    const charizard = getPokemonById(6)!; // Fogo / Voador

    const battleGolem = createBattlePokemon(golem);
    const battleCharizard = createBattlePokemon(charizard);

    const rockMove = battleGolem.moves.find((m) => m.type === "rock")!;
    assert.ok(rockMove, "Golem deve ter golpe de pedra");

    const result = calculateDamage(battleGolem, battleCharizard, rockMove, true);
    assert.equal(result.typeMult, 4, "Pedra vs Fogo/Voador deve ser 4x");
    assert.ok(result.damage > 80, "Dano 4x deve ser alto");
  });

  it("calcula imunidade 0x sem causar dano", () => {
    const gengar = getPokemonById(94)!; // Fantasma / Veneno
    const snorlax = getPokemonById(143)!; // Normal

    const battleGengar = createBattlePokemon(gengar);
    const battleSnorlax = createBattlePokemon(snorlax);

    const normalMove = battleSnorlax.moves.find((m) => m.type === "normal")!;
    const result = calculateDamage(battleSnorlax, battleGengar, normalMove, true);
    assert.equal(result.typeMult, 0, "Normal contra Fantasma deve ser 0x");
    assert.equal(result.damage, 0, "Dano deve ser 0");
  });

  it("executa turno de combate com dano e atualização de HP", () => {
    const charizard = createBattlePokemon(getPokemonById(6)!);
    const blastoise = createBattlePokemon(getPokemonById(9)!);

    const initialState: BattleState = {
      roomId: "test-room",
      status: "active",
      turn: 1,
      logs: [],
      host: {
        userId: "user-1",
        trainerId: "red",
        trainerName: "Red",
        team: [charizard],
        activeIndex: 0,
      },
      guest: {
        userId: "user-2",
        trainerId: "blue",
        trainerName: "Blue",
        team: [blastoise],
        activeIndex: 0,
      },
    };

    const nextState = executeTurn(
      initialState,
      { type: "attack", moveIndex: 0 },
      { type: "attack", moveIndex: 0 },
      { deterministic: true },
    );

    assert.equal(nextState.turn, 2);
    assert.ok(nextState.logs.length >= 2, "logs devem registrar as ações");
  });

  it("não deixa o Pokémon que entra após um nocaute atacar no mesmo turno", () => {
    const attacker = battleMon("Atacante", 400, 200);
    const victim = battleMon("Vitima", 100, 1);
    const reserve = battleMon("Reserva", 100, 180);

    const initialState: BattleState = {
      roomId: "ko-room",
      status: "active",
      turn: 1,
      logs: [],
      host: side("host", "Red", [attacker]),
      guest: side("guest", "Blue", [victim, reserve]),
    };

    const nextState = executeTurn(
      initialState,
      { type: "attack", moveIndex: 0 },
      { type: "attack", moveIndex: 0 },
      { deterministic: true },
    );

    assert.equal(nextState.host.team[0].currentHp, attacker.maxHp);
    assert.equal(nextState.guest.team[0].fainted, true);
    assert.equal(nextState.guest.activeIndex, 1);
    assert.equal(nextState.guest.team[1].currentHp, reserve.maxHp);
    assert.equal(
      nextState.logs.some((log) => log.text.includes("Reserva") && log.text.includes("usou")),
      false,
    );
  });

  it("aplica o golpe do oponente no Pokémon que entrou por troca", () => {
    const attacker = battleMon("Atacante", 100, 200);
    const outgoing = battleMon("Sai", 100, 200);
    const incoming = battleMon("Entra", 100, 200);

    const initialState: BattleState = {
      roomId: "switch-room",
      status: "active",
      turn: 1,
      logs: [],
      host: side("host", "Red", [attacker]),
      guest: side("guest", "Blue", [outgoing, incoming]),
    };

    const nextState = executeTurn(
      initialState,
      { type: "attack", moveIndex: 0 },
      { type: "switch", switchIndex: 1 },
      { deterministic: true },
    );

    assert.equal(nextState.guest.activeIndex, 1);
    assert.equal(nextState.guest.team[0].currentHp, outgoing.maxHp);
    assert.ok(nextState.guest.team[1].currentHp < incoming.maxHp);
  });

  it("não aplica dano quando o golpe erra a precisão", () => {
    const hostMon = battleMon("Atacante", 300, 150, 40);
    const guestMon = battleMon("Defensor", 300, 150, 40);

    const initialState: BattleState = {
      roomId: "miss-room",
      status: "active",
      turn: 1,
      logs: [],
      host: side("host", "Red", [hostMon]),
      guest: side("guest", "Blue", [guestMon]),
    };

    const nextState = executeTurn(
      initialState,
      { type: "attack", moveIndex: 0 },
      { type: "attack", moveIndex: 0 },
      { deterministic: false, rng: () => 0.99 },
    );

    assert.equal(nextState.host.team[0].currentHp, hostMon.maxHp);
    assert.equal(nextState.guest.team[0].currentHp, guestMon.maxHp);
    assert.equal(
      nextState.logs.filter((log) => log.text.includes("errou")).length,
      2,
    );
  });

  it("identifica time completamente derrotado", () => {
    const p1 = createBattlePokemon(getPokemonById(1)!);
    p1.currentHp = 0;
    p1.fainted = true;

    assert.equal(isTeamWiped({
      userId: "u1",
      trainerId: "red",
      trainerName: "Red",
      team: [p1],
      activeIndex: 0,
    }), true);
  });
});
