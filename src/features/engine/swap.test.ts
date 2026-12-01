import assert from "node:assert/strict";
import test from "node:test";
import { VIRIDIAN_FOREST_IDS } from "../journey/journey.ts";
import { isEvolution } from "../pokemon/evolutions.ts";
import { getPokemonById, type Pokemon } from "../pokemon/pool.ts";
import { evaluateTeamMembers, getSwapRecommendations } from "./swap.ts";

function must(id: number): Pokemon {
  const pokemon = getPokemonById(id);
  if (!pokemon) throw new Error(`Pokémon ${id} fora do pool`);
  return pokemon;
}

function round2(value: number): number {
  const rounded = Math.round(value * 100) / 100;
  return rounded === 0 ? 0 : rounded;
}

function leaveOneOutSum(
  team: Pokemon[],
  opponent: Pokemon[],
  mode: "complement" | "opponent",
): number {
  return round2(
    evaluateTeamMembers(team, opponent, mode).members.reduce((sum, member) => sum + member.score, 0),
  );
}

const charizard = must(6);
const blastoise = must(9);
const caterpie = must(10);
const pikachu = must(25);
const alakazam = must(65);
const machamp = must(68);
const golem = must(76);
const gengar = must(94);
const snorlax = must(143);
const dragonite = must(149);
const tyranitar = must(248);

test("evaluateTeamMembers identifica o membro mais fraco no modo complementar preservando a ordem dos slots", () => {
  const team = [charizard, blastoise, caterpie, pikachu, golem, dragonite];
  const result = evaluateTeamMembers(team, [], "complement");

  assert.equal(result.weakestMemberId, caterpie.id);
  assert.equal(result.members.length, 6);
  assert.deepEqual(
    result.members.map((member) => member.pokemon.id),
    team.map((pokemon) => pokemon.id),
  );
  assert.deepEqual(
    result.members.map((member) => member.slotIndex),
    [0, 1, 2, 3, 4, 5],
  );
  assert.deepEqual(
    result.members.map((member) => member.isWeakest),
    [false, false, true, false, false, false],
  );
});

test("evaluateTeamMembers identifica o membro mais fraco no modo oponente", () => {
  const team = [blastoise, golem, pikachu, caterpie, snorlax, dragonite];
  const result = evaluateTeamMembers(team, [charizard], "opponent");

  assert.equal(result.weakestMemberId, caterpie.id);
  assert.deepEqual(
    result.members.map((member) => member.isWeakest),
    [false, false, false, true, false, false],
  );
});

test("getSwapRecommendations exclui os 6 membros atuais (RN02), calcula scoreDelta exato, retorna 15 linhas e >= 3 razões (RN10)", () => {
  const team = [charizard, blastoise, caterpie, pikachu, golem, dragonite];
  const teamIds = new Set(team.map((pokemon) => pokemon.id));

  const result = getSwapRecommendations(team, [], "complement");

  assert.equal(result.mode, "complement");
  assert.equal(result.weakestMemberId, caterpie.id);
  assert.ok(result.outgoing);
  const outgoing = result.outgoing;
  assert.equal(outgoing.pokemon.id, caterpie.id);
  assert.equal(result.ranking.length, 15);
  assert.equal(result.hasUpgrade, true);

  for (const row of result.ranking) {
    assert.equal(teamIds.has(row.pokemon.id), false, `${row.pokemon.name} já pertence ao time`);
    const swapped = team.map((pokemon) =>
      pokemon.id === outgoing.pokemon.id ? row.pokemon : pokemon,
    );
    const expectedDelta = round2(leaveOneOutSum(swapped, [], "complement") - leaveOneOutSum(team, [], "complement"));
    assert.equal(row.scoreDelta, expectedDelta);
    assert.equal(row.improvesTeam, expectedDelta > 0);
    assert.ok(row.reasons.length >= 3, `${row.pokemon.name} ficou com ${row.reasons.length} justificativas`);
    assert.match(row.reasons[0], /^Substituir CATERPIE/i);
  }
});

test("getSwapRecommendations respeita outgoingId manual mantendo weakestMemberId e faz fallback quando ID está fora do time", () => {
  const team = [charizard, blastoise, caterpie, pikachu, golem, dragonite];

  const manual = getSwapRecommendations(team, [], "complement", undefined, {
    outgoingId: pikachu.id,
  });
  assert.equal(manual.weakestMemberId, caterpie.id);
  assert.equal(manual.outgoing?.pokemon.id, pikachu.id);
  assert.match(manual.ranking[0].reasons[0], /^Substituir PIKACHU/i);

  const fallback = getSwapRecommendations(team, [], "complement", undefined, {
    outgoingId: 999999,
  });
  assert.equal(fallback.weakestMemberId, caterpie.id);
  assert.equal(fallback.outgoing?.pokemon.id, caterpie.id);
  assert.match(fallback.ranking[0].reasons[0], /^Substituir CATERPIE/i);
});

test("getSwapRecommendations respeita o allowlist da jornada", () => {
  const team = [charizard, blastoise, alakazam, golem, snorlax, dragonite];
  const result = getSwapRecommendations(team, [must(74), must(95)], "opponent", undefined, {
    allowIds: VIRIDIAN_FOREST_IDS,
    limit: 30,
  });
  assert.ok(result.ranking.length > 0);
  for (const row of result.ranking) {
    assert.ok(VIRIDIAN_FOREST_IDS.includes(row.pokemon.id), `id ${row.pokemon.id} fora do marco`);
  }
  assert.equal(
    result.ranking.some((row) => row.pokemon.id === 26),
    false,
  );
});

test("getSwapRecommendations sem evoluções fica na primeira forma", () => {
  const team = [charizard, blastoise, alakazam, golem, snorlax, dragonite];
  const result = getSwapRecommendations(team, [charizard], "opponent", undefined, {
    withoutEvolutions: true,
    limit: 1025,
  });
  assert.equal(result.ranking.some((row) => row.pokemon.id === 1), true);
  assert.equal(result.ranking.some((row) => row.pokemon.id === 5), false);
  assert.equal(result.ranking.some((row) => row.pokemon.id === caterpie.id), true);
  for (const row of result.ranking) {
    assert.equal(isEvolution(row.pokemon.id), false, row.pokemon.name);
  }
});

test("getSwapRecommendations aplica filtros de regions e boxIds em conjunto", () => {
  const team = [charizard, blastoise, caterpie, pikachu, golem, dragonite];
  const result = getSwapRecommendations(team, [], "complement", undefined, {
    regions: ["johto"],
    boxIds: [tyranitar.id, caterpie.id, snorlax.id],
  });

  assert.deepEqual(
    result.ranking.map((row) => row.pokemon.id),
    [tyranitar.id],
  );
});

test("getSwapRecommendations marca hasUpgrade=false quando nenhum candidato supera outgoing", () => {
  const team = [blastoise, golem, pikachu, snorlax, dragonite, tyranitar];
  const result = getSwapRecommendations(team, [charizard], "opponent", undefined, {
    outgoingId: golem.id,
    boxIds: [caterpie.id],
  });

  assert.equal(result.outgoing?.pokemon.id, golem.id);
  assert.equal(result.hasUpgrade, false);
  assert.equal(result.ranking.length, 1);
  assert.equal(result.ranking[0].pokemon.id, caterpie.id);
  assert.ok(result.ranking[0].scoreDelta < 0);
  assert.equal(result.ranking[0].improvesTeam, false);
  assert.match(result.ranking[0].reasons[0], /reduz o score do time/i);
});

test("getSwapRecommendations é determinístico (RN12)", () => {
  const team = [charizard, blastoise, caterpie, pikachu, golem, dragonite];
  const first = getSwapRecommendations(team, [snorlax, tyranitar], "opponent");
  const second = getSwapRecommendations(team, [snorlax, tyranitar], "opponent");

  assert.deepEqual(first, second);
});

test("modo complementar: alerta explicitamente perda de cobertura quando troca ganha e perde tipos simultaneamente", () => {
  const team = [charizard, blastoise, pikachu, snorlax, alakazam, machamp];
  const result = getSwapRecommendations(team, [], "complement", undefined, {
    outgoingId: pikachu.id,
    boxIds: [gengar.id],
  });

  assert.equal(result.ranking.length, 1);
  const candidate = result.ranking[0];
  assert.equal(candidate.impact.mode, "complement");
  assert.ok(candidate.impact.newlyCovered.length > 0);
  assert.ok(candidate.impact.lostCoverage.length > 0);
  assert.ok(
    candidate.reasons.some((reason) =>
      /Atenção: ao tirar PIKACHU, o time perde cobertura ofensiva contra/i.test(reason),
    ),
  );
});

test("getSwapRecommendations com time aliado vazio retorna estrutura segura vazia", () => {
  const result = getSwapRecommendations([], [charizard], "opponent");

  assert.deepEqual(result, {
    mode: "opponent",
    members: [],
    weakestMemberId: null,
    outgoing: null,
    ranking: [],
    hasUpgrade: false,
  });
});

test("evaluateTeamMembers desempata elo mais fraco por menor BST e depois maior ID", () => {
  const noStatsWeights = { attack: 0.5, defense: 0.5, stats: 0, redundancy: 0 };

  const lowBstLowId: Pokemon = { ...pikachu, id: 101, name: "clone-a", bst: 300 };
  const highBstHighId: Pokemon = { ...pikachu, id: 202, name: "clone-b", bst: 500 };
  const byBst = evaluateTeamMembers(
    [highBstHighId, lowBstLowId],
    [charizard],
    "opponent",
    noStatsWeights,
  );
  assert.equal(byBst.members[0].score, byBst.members[1].score);
  assert.equal(byBst.weakestMemberId, lowBstLowId.id);

  const sameBstLowId: Pokemon = { ...pikachu, id: 101, name: "clone-c", bst: 400 };
  const sameBstHighId: Pokemon = { ...pikachu, id: 202, name: "clone-d", bst: 400 };
  const byId = evaluateTeamMembers(
    [sameBstLowId, sameBstHighId],
    [charizard],
    "opponent",
    noStatsWeights,
  );
  assert.equal(byId.members[0].score, byId.members[1].score);
  assert.equal(byId.weakestMemberId, sameBstHighId.id);
});

test("subida só da vaga que derruba o time não é opção melhor", () => {
  const greatTusk = must(984);
  const virizion = must(640);
  const team = [charizard, blastoise, pikachu, greatTusk, must(635), must(791)];
  const result = getSwapRecommendations(team, [], "complement", undefined, {
    outgoingId: greatTusk.id,
    boxIds: [virizion.id],
  });

  const row = result.ranking[0];
  assert.equal(row.pokemon.id, virizion.id);
  assert.ok(row.score > result.outgoing!.score);
  assert.ok(row.scoreDelta < 0);
  assert.equal(row.improvesTeam, false);
  assert.equal(result.hasUpgrade, false);
  assert.match(row.reasons[0], /reduz o score do time/i);
});

test("aceitar o melhor substituto aumenta a soma do time e a decisão para", () => {
  let team = [charizard, blastoise, caterpie, pikachu, golem, dragonite];
  const seen = new Set<string>();

  for (let step = 0; step < 8; step++) {
    const signature = team
      .map((pokemon) => pokemon.id)
      .sort((a, b) => a - b)
      .join(",");
    assert.equal(seen.has(signature), false, `ciclo no passo ${step}`);
    seen.add(signature);

    const result = getSwapRecommendations(team, [], "complement");
    if (!result.hasUpgrade || !result.outgoing) return;

    const top = result.ranking[0];
    assert.equal(top.improvesTeam, true);
    assert.ok(top.scoreDelta > 0);
    const before = leaveOneOutSum(team, [], "complement");
    team = team.map((pokemon) =>
      pokemon.id === result.outgoing!.pokemon.id ? top.pokemon : pokemon,
    );
    const after = leaveOneOutSum(team, [], "complement");
    assert.ok(after > before, `passo ${step}: ${before} -> ${after}`);
  }

  assert.fail("a decisão não parou em 8 trocas");
});

test("getSwapRecommendations formata pontuação da headline com vírgula pt-BR", () => {
  const team = [charizard, blastoise, caterpie, pikachu, golem, dragonite];
  const result = getSwapRecommendations(team, [], "complement", undefined, {
    limit: 1,
  });
  assert.match(result.ranking[0].reasons[0], /\+\d+,\d pts \(de \d+,\d para \d+,\d\)\./);
});
