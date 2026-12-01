import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createChallenge,
  getMatch,
  getOnlineTrainers,
  getOutgoingChallenge,
  getPendingChallengeForUser,
  initMatch,
  resetBattleStoreForTests,
  submitMatchAction,
  updatePresence,
} from "./store.ts";
import type { BattleAction } from "./types.ts";

const forfeit = { type: "forfeit" } as BattleAction;

function trainer(id: string, name: string, pokemonIds: number[]) {
  return { id, trainerId: id, trainerName: name, pokemonIds };
}

describe("sala de duelo", () => {
  beforeEach(() => {
    resetBattleStoreForTests();
  });

  it("não esconde um desafio novo atrás de uma recusa antiga", () => {
    updatePresence("ana", "red", "Ana", [1]);
    updatePresence("bia", "blue", "Bia", [4]);
    updatePresence("caio", "leaf", "Caio", [7]);

    const declined = createChallenge("ana", "bia", "red", "Ana", [1]);
    assert.ok(declined);
    declined.status = "declined";
    const pending = createChallenge("ana", "caio", "red", "Ana", [1]);
    assert.ok(pending);

    assert.equal(getOutgoingChallenge("ana")?.id, pending.id);
    assert.equal(getOutgoingChallenge("ana")?.status, "pending");
  });

  it("leva o desafiante para a partida aceita mesmo com um desafio mais novo", () => {
    updatePresence("ana", "red", "Ana", [1]);
    updatePresence("bia", "blue", "Bia", [4]);
    updatePresence("caio", "leaf", "Caio", [7]);

    const accepted = createChallenge("ana", "bia", "red", "Ana", [1]);
    assert.ok(accepted);
    accepted.status = "accepted";
    accepted.matchId = "match-aceito";
    const pending = createChallenge("ana", "caio", "red", "Ana", [1]);
    assert.ok(pending);

    assert.equal(getOutgoingChallenge("ana")?.matchId, "match-aceito");
  });

  it("cancela o desafio pendente anterior quando outro é enviado", () => {
    updatePresence("ana", "red", "Ana", [1]);
    updatePresence("bia", "blue", "Bia", [4]);
    updatePresence("caio", "leaf", "Caio", [7]);

    const first = createChallenge("ana", "bia", "red", "Ana", [1]);
    const second = createChallenge("ana", "caio", "red", "Ana", [1]);
    assert.ok(first);
    assert.ok(second);

    assert.equal(getPendingChallengeForUser("bia"), undefined);
    assert.equal(getPendingChallengeForUser("caio")?.id, second.id);
  });

  it("mostra o desafio mais recente quando há mais de um", () => {
    updatePresence("ana", "red", "Ana", [1]);
    updatePresence("bia", "blue", "Bia", [4]);
    updatePresence("caio", "leaf", "Caio", [7]);

    createChallenge("ana", "caio", "red", "Ana", [1]);
    const newest = createChallenge("bia", "caio", "blue", "Bia", [4]);
    assert.ok(newest);

    assert.equal(getPendingChallengeForUser("caio")?.id, newest.id);
  });

  it("recusa desafio sem time válido, contra si mesmo ou contra quem já luta", () => {
    updatePresence("ana", "red", "Ana", [1]);
    updatePresence("bia", "blue", "Bia", [4]);
    updatePresence("caio", "leaf", "Caio", [7]);
    const match = initMatch(trainer("ana", "Ana", [1]), trainer("bia", "Bia", [4]));
    assert.ok(match);

    assert.equal(createChallenge("caio", "caio", "leaf", "Caio", [7]), null);
    assert.equal(createChallenge("caio", "ana", "leaf", "Caio", [7]), null);
    assert.equal(createChallenge("caio", "bia", "leaf", "Caio", [999999]), null);
  });

  it("guarda só espécies válidas, sem repetir e no máximo seis", () => {
    updatePresence("ana", "red", "Ana", [1]);
    updatePresence("bia", "blue", "Bia", [4]);

    const challenge = createChallenge("ana", "bia", "red", "Ana", [1, 1, 999999, 2, 3, 4, 5, 6, 7]);
    assert.ok(challenge);
    assert.deepEqual(challenge.fromPokemonIds, [1, 2, 3, 4, 5, 6]);
  });

  it("não começa partida com um time inválido nem completa com outro Pokémon", () => {
    const match = initMatch(trainer("ana", "Ana", [999999]), trainer("bia", "Bia", [1]));
    assert.equal(match, undefined);
  });

  it("limita o time da partida a seis espécies únicas", () => {
    const match = initMatch(
      trainer("ana", "Ana", [1, 1, 2, 3, 4, 5, 6, 7]),
      trainer("bia", "Bia", [25]),
    );
    assert.ok(match);
    assert.deepEqual(
      match.state.host.team.map((pokemon) => pokemon.id),
      [1, 2, 3, 4, 5, 6],
    );
  });

  it("tira da sala quem já entrou em batalha", () => {
    updatePresence("ana", "red", "Ana", [1]);
    updatePresence("bia", "blue", "Bia", [4]);
    updatePresence("caio", "leaf", "Caio", [7]);
    const match = initMatch(trainer("ana", "Ana", [1]), trainer("bia", "Bia", [4]));
    assert.ok(match);

    const online = getOnlineTrainers().map((trainer) => trainer.userId);
    assert.deepEqual(online, ["caio"]);
  });

  it("encerra a partida na hora quando um treinador desiste", () => {
    const match = initMatch(trainer("ana", "Ana", [1, 4]), trainer("bia", "Bia", [7]));
    assert.ok(match);
    const hp = match.state.host.team[0].currentHp;

    submitMatchAction(match.id, "bia", { type: "attack", moveIndex: 0 });
    const result = submitMatchAction(match.id, "ana", forfeit);

    assert.equal(result?.turnExecuted, true);
    assert.equal(result?.match.state.status, "finished");
    assert.equal(result?.match.state.winnerUserId, "bia");
    assert.equal(result?.match.state.host.team[0].currentHp, hp);
    assert.equal(getMatch(match.id)?.hostAction, undefined);
  });

  it("não registra troca inválida nem ataque fora da lista", () => {
    const match = initMatch(trainer("ana", "Ana", [1, 4]), trainer("bia", "Bia", [7]));
    assert.ok(match);
    match.state.host.team[1].currentHp = 0;
    match.state.host.team[1].fainted = true;

    const switched = submitMatchAction(match.id, "ana", { type: "switch", switchIndex: 1 });
    assert.equal(switched, undefined);
    assert.equal(getMatch(match.id)?.hostAction, undefined);
    assert.equal(getMatch(match.id)?.state.host.activeIndex, 0);

    const attacked = submitMatchAction(match.id, "ana", { type: "attack", moveIndex: 9 });
    assert.equal(attacked, undefined);
    assert.equal(getMatch(match.id)?.hostAction, undefined);
  });

  it("não deixa o bot agir como se fosse o jogador no treino", () => {
    const match = initMatch(trainer("ana", "Ana", [1]), trainer("bot-red", "Red", [6]), true);
    assert.ok(match);
    const hp = match.state.guest.team[0].currentHp;

    const result = submitMatchAction(match.id, "bot-red", { type: "attack", moveIndex: 0 });

    assert.equal(result, undefined);
    assert.equal(getMatch(match.id)?.state.turn, 1);
    assert.equal(getMatch(match.id)?.state.guest.team[0].currentHp, hp);
  });
});
