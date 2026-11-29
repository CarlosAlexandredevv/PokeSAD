import { getAttackMultiplier } from "../engine/typeChart.ts";
import type { Pokemon } from "../pokemon/pool.ts";
import { getMovesForPokemon } from "./moves.ts";
import type {
  BattleAction,
  BattleLogEntry,
  BattleMove,
  BattlePokemon,
  BattleSide,
  BattleState,
} from "./types.ts";

export function createBattlePokemon(pokemon: Pokemon): BattlePokemon {
  const maxHp = Math.floor((pokemon.bst / 600) * 130 + 120);
  return {
    id: pokemon.id,
    name: pokemon.name,
    types: [...pokemon.types],
    bst: pokemon.bst,
    sprite: pokemon.sprite,
    spriteArtwork: pokemon.spriteArtwork,
    currentHp: maxHp,
    maxHp,
    fainted: false,
    moves: getMovesForPokemon(pokemon),
  };
}

export type DamageResult = {
  damage: number;
  typeMult: number;
  isStab: boolean;
  isCritical: boolean;
};

export function calculateDamage(
  attacker: BattlePokemon,
  defender: BattlePokemon,
  move: BattleMove,
  deterministic = false,
): DamageResult {
  const typeMult = getAttackMultiplier(move.type, defender.types);
  if (typeMult === 0) {
    return { damage: 0, typeMult: 0, isStab: false, isCritical: false };
  }

  const isStab = attacker.types.some((t) => t.toLowerCase() === move.type.toLowerCase());
  const stabMult = isStab ? 1.5 : 1.0;

  const level = 50;
  const attackRatio = attacker.bst / defender.bst;
  const baseDamage = ((2 * level) / 5 + 2) * move.power * attackRatio / 50 + 2;

  const isCritical = !deterministic && Math.random() < 0.0625;
  const critMult = isCritical ? 1.5 : 1.0;

  const randomFactor = deterministic ? 0.95 : 0.88 + Math.random() * 0.12;

  const damage = Math.max(
    1,
    Math.floor(baseDamage * stabMult * typeMult * critMult * randomFactor),
  );

  return { damage, typeMult, isStab, isCritical };
}

export function isTeamWiped(side: BattleSide): boolean {
  return side.team.every((p) => p.fainted || p.currentHp <= 0);
}

export function capitalize(str: string): string {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function executeTurn(
  state: BattleState,
  hostAction: BattleAction,
  guestAction: BattleAction,
  options?: { deterministic?: boolean },
): BattleState {
  if (state.status === "finished") return state;

  const nextTurn = state.turn + 1;
  const logs: BattleLogEntry[] = [...state.logs];

  function addLog(text: string, tone?: BattleLogEntry["tone"]) {
    logs.push({
      id: `${nextTurn}-${logs.length + 1}-${Math.random().toString(36).substring(2, 7)}`,
      turn: nextTurn,
      text,
      tone: tone || "normal",
    });
  }

  const host: BattleSide = {
    ...state.host,
    team: state.host.team.map((p) => ({ ...p })),
  };
  const guest: BattleSide = {
    ...state.guest,
    team: state.guest.team.map((p) => ({ ...p })),
  };

  // 1. Process Switches
  if (hostAction.type === "switch") {
    const targetIdx = hostAction.switchIndex;
    const target = host.team[targetIdx];
    if (target && !target.fainted && target.currentHp > 0 && targetIdx !== host.activeIndex) {
      host.activeIndex = targetIdx;
      addLog(`${host.trainerName} chamou ${capitalize(target.name)} para a batalha!`, "switch");
    }
  }

  if (guestAction.type === "switch") {
    const targetIdx = guestAction.switchIndex;
    const target = guest.team[targetIdx];
    if (target && !target.fainted && target.currentHp > 0 && targetIdx !== guest.activeIndex) {
      guest.activeIndex = targetIdx;
      addLog(`${guest.trainerName} chamou ${capitalize(target.name)} para a batalha!`, "switch");
    }
  }

  // 2. Process Attacks
  type AttackerOrder = {
    actor: "host" | "guest";
    side: BattleSide;
    enemySide: BattleSide;
    action: Extract<BattleAction, { type: "attack" }>;
  };

  const attackers: AttackerOrder[] = [];
  if (hostAction.type === "attack") {
    attackers.push({ actor: "host", side: host, enemySide: guest, action: hostAction });
  }
  if (guestAction.type === "attack") {
    attackers.push({ actor: "guest", side: guest, enemySide: host, action: guestAction });
  }

  attackers.sort((a, b) => {
    const pokeA = a.side.team[a.side.activeIndex];
    const pokeB = b.side.team[b.side.activeIndex];
    const moveA = pokeA.moves[a.action.moveIndex] || pokeA.moves[0];
    const moveB = pokeB.moves[b.action.moveIndex] || pokeB.moves[0];

    const prioA = moveA.priority || 0;
    const prioB = moveB.priority || 0;
    if (prioA !== prioB) return prioB - prioA;

    return pokeB.bst - pokeA.bst;
  });

  for (const { actor, side, enemySide, action } of attackers) {
    const attackerPoke = side.team[side.activeIndex];
    const defenderPoke = enemySide.team[enemySide.activeIndex];

    if (attackerPoke.fainted || attackerPoke.currentHp <= 0) continue;
    if (defenderPoke.fainted || defenderPoke.currentHp <= 0) continue;

    const move = attackerPoke.moves[action.moveIndex] || attackerPoke.moves[0];
    addLog(
      `${capitalize(attackerPoke.name)} de ${side.trainerName} usou ${move.name}!`,
      "normal",
    );

    const result = calculateDamage(attackerPoke, defenderPoke, move, options?.deterministic);

    if (result.typeMult === 0) {
      addLog(`Não teve nenhum efeito contra ${capitalize(defenderPoke.name)}...`, "immune");
      continue;
    }

    defenderPoke.currentHp = Math.max(0, defenderPoke.currentHp - result.damage);

    if (result.isCritical) {
      addLog("Acerto Crítico!", "critical");
    }

    if (result.typeMult >= 2) {
      addLog("É super efetivo!", "super");
    } else if (result.typeMult < 1) {
      addLog("Não é muito efetivo...", "resisted");
    }

    addLog(
      `${capitalize(defenderPoke.name)} sofreu ${result.damage} de dano! (${defenderPoke.currentHp}/${defenderPoke.maxHp} HP)`,
      "normal",
    );

    if (defenderPoke.currentHp <= 0) {
      defenderPoke.fainted = true;
      addLog(`${capitalize(defenderPoke.name)} desmaiou!`, "faint");

      const nextAliveIdx = enemySide.team.findIndex((p) => !p.fainted && p.currentHp > 0);
      if (nextAliveIdx !== -1) {
        enemySide.activeIndex = nextAliveIdx;
        addLog(
          `${enemySide.trainerName} enviou ${capitalize(enemySide.team[nextAliveIdx].name)}!`,
          "switch",
        );
      }
    }
  }

  // 3. Check Match Finish
  let status: BattleState["status"] = "active";
  let winnerUserId: string | undefined = undefined;

  const hostWiped = isTeamWiped(host);
  const guestWiped = isTeamWiped(guest);

  if (hostWiped || guestWiped) {
    status = "finished";
    if (hostWiped && !guestWiped) {
      winnerUserId = guest.userId;
      addLog(`🏆 ${guest.trainerName} venceu a batalha!`, "super");
    } else if (guestWiped && !hostWiped) {
      winnerUserId = host.userId;
      addLog(`🏆 ${host.trainerName} venceu a batalha!`, "super");
    } else {
      addLog("A batalha terminou em empate!", "normal");
    }
  }

  return {
    ...state,
    status,
    host,
    guest,
    winnerUserId,
    turn: nextTurn,
    logs,
  };
}

export function getBotAction(
  botSide: BattleSide,
  playerSide: BattleSide,
): BattleAction {
  const currentBotPoke = botSide.team[botSide.activeIndex];
  const playerPoke = playerSide.team[playerSide.activeIndex];

  if (!currentBotPoke.fainted && currentBotPoke.currentHp > 0) {
    let bestMoveIdx = 0;
    let maxExpectedDamage = -1;

    currentBotPoke.moves.forEach((move, idx) => {
      const mult = getAttackMultiplier(move.type, playerPoke.types);
      const isStab = currentBotPoke.types.some((t) => t.toLowerCase() === move.type.toLowerCase());
      const score = move.power * mult * (isStab ? 1.5 : 1.0);
      if (score > maxExpectedDamage) {
        maxExpectedDamage = score;
        bestMoveIdx = idx;
      }
    });

    return { type: "attack", moveIndex: bestMoveIdx };
  }

  const nextAliveIdx = botSide.team.findIndex((p) => !p.fainted && p.currentHp > 0);
  return { type: "switch", switchIndex: Math.max(0, nextAliveIdx) };
}
