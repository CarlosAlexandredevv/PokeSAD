import assert from "node:assert/strict";
import test from "node:test";
import { getPokemonById, type Pokemon } from "../pokemon/pool.ts";
import { teamSwapImpact } from "./coverage.ts";
import { analyzeCandidateImpact, generateExplanations } from "./explain.ts";
import { getRecommendations } from "./recommend.ts";
import {
  calculateComplementModeScores,
  calculateOpponentModeScores,
} from "./scoring.ts";

function must(id: number): Pokemon {
  const pokemon = getPokemonById(id);
  if (!pokemon) throw new Error(`Pokémon ${id} fora do pool`);
  return pokemon;
}

const charizard = must(6);
const blastoise = must(9);
const pikachu = must(25);
const golem = must(76);
const snorlax = must(143);
const gyarados = must(130);

test("modo oponente: Golem vs Charizard cita 4x Pedra e resistências a Fogo e Voador", () => {
  const comp = calculateOpponentModeScores(golem, [charizard], []);
  const impact = analyzeCandidateImpact(golem, "opponent", [], [charizard]);
  const reasons = generateExplanations(golem, "opponent", [], [charizard], comp, impact);

  assert.equal(impact.mode, "opponent");
  assert.equal(impact.bestMultiplier, 4);
  assert.equal(impact.opponentsHitSuperEffective, 1);
  assert.deepEqual(impact.immunities, []);
  assert.deepEqual(impact.resistances, ["fire", "flying"]);

  assert.ok(reasons.length >= 3);
  assert.match(reasons[0], /CHARIZARD.*4x.*Pedra/i);
  assert.match(reasons[1], /Resiste a Fogo \(0,5x\) e Voador \(0,5x\) de CHARIZARD/i);
});

test("modo oponente: prioriza hit 4x antes de 2x e imunidade (0x) antes de resistência", () => {
  const opponents = [pikachu, charizard];
  const comp = calculateOpponentModeScores(golem, opponents, []);
  const impact = analyzeCandidateImpact(golem, "opponent", [], opponents);
  const reasons = generateExplanations(golem, "opponent", [], opponents, comp, impact);

  assert.equal(impact.mode, "opponent");
  assert.equal(impact.superEffectiveHits[0]?.opponentId, charizard.id);
  assert.equal(impact.superEffectiveHits[0]?.multiplier, 4);
  assert.equal(impact.superEffectiveHits[1]?.opponentId, pikachu.id);
  assert.equal(impact.superEffectiveHits[1]?.multiplier, 2);
  assert.deepEqual(impact.immunities, ["electric"]);
  assert.deepEqual(impact.resistances, ["fire", "flying"]);

  assert.match(reasons[0], /CHARIZARD.*4x/i);
  assert.match(reasons[1], /PIKACHU.*2x/i);
  assert.ok(reasons.some((r) => /Imune \(0x\).*Elétrico/i.test(r)));
  assert.ok(reasons.some((r) => /Resiste também.*Fogo e Voador/i.test(r)));
});

test("modo oponente: sem super-efetivo e sem resistência gera fallback honesto com >= 3 razões", () => {
  // Snorlax (Normal) vs Snorlax (Normal): 1x ataque, 1x defesa
  const comp = calculateOpponentModeScores(snorlax, [snorlax], []);
  const reasons = generateExplanations(snorlax, "opponent", [], [snorlax], comp);

  assert.ok(reasons.length >= 3);
  assert.ok(reasons.some((r) => /sem golpes super-efetivos diretos/i.test(r)));
  assert.ok(reasons.some((r) => /sem resistências diretas/i.test(r)));
});

test("modo complementar: cita apenas tipos ainda descobertos e fraqueza crítica neutralizada", () => {
  const ally = [charizard];
  const comp = calculateComplementModeScores(blastoise, ally);
  const impact = analyzeCandidateImpact(blastoise, "complement", ally, []);
  const reasons = generateExplanations(blastoise, "complement", ally, [], comp, impact);

  assert.equal(impact.mode, "complement");
  assert.deepEqual(impact.newlyCovered, ["fire", "ground", "rock"]);
  assert.deepEqual(impact.resolvedWeaknesses, ["water"]);

  assert.ok(reasons.length >= 3);
  // Não deve listar Grama/Gelo/Inseto (que Charizard já cobria), só Fogo, Terra e Pedra
  assert.match(reasons[0], /Cobre 3 novos tipos ausentes.*Fogo, Terra e Pedra.*5→8\/18/i);
  assert.ok(reasons.some((r) => /Neutraliza a fraqueza crítica.*Água/i.test(r)));
  assert.ok(reasons.some((r) => /Sinergia limpa/i.test(r)));
});

test("modo complementar: informa honestamente redundância de tipo repetido e fraqueza apenas atenuada", () => {
  // Charizard + Gyarados -> Golem atenua Elétrico e Pedra (sem zerar)
  const ally = [charizard, gyarados];
  const golemComp = calculateComplementModeScores(golem, ally);
  const golemReasons = generateExplanations(golem, "complement", ally, [], golemComp);
  assert.ok(golemReasons.some((r) => /Resiste às fraquezas críticas.*Elétrico e Pedra/i.test(r)));

  // Repetição de tipo: Blastoise num time que já tem Gyarados (Água)
  const blastoiseComp = calculateComplementModeScores(blastoise, ally);
  const blastoiseReasons = generateExplanations(blastoise, "complement", ally, [], blastoiseComp);
  assert.ok(blastoiseReasons.some((r) => /Repete o tipo Água.*penalidade de redundância/i.test(r)));
});

test("modo complementar: alerta quando candidato cria nova fraqueza crítica no time", () => {
  // Time sem fraqueza a Lutador: Charizard (resiste a Lutador) + Blastoise (neutro)
  // Adicionar Tyranitar (Pedra/Sombrio -> 4x Lutador) cria fraqueza crítica? 1 fraco vs 1 resist = empate.
  // Usar Blastoise + Pikachu + Snorlax (Snorlax fraco a Lutador -> já é crítica) -> melhor:
  // Blastoise (neutro a Terra/Gelo/Lutador): adicionar Snorlax (fraco a Lutador) cria fraqueza crítica a Lutador!
  const ally = [blastoise];
  const comp = calculateComplementModeScores(snorlax, ally);
  const impact = analyzeCandidateImpact(snorlax, "complement", ally, []);
  const reasons = generateExplanations(snorlax, "complement", ally, [], comp, impact);

  assert.equal(impact.mode, "complement");
  assert.ok(impact.addedWeaknesses.includes("fighting"));
  assert.ok(reasons.some((r) => /Atenção: cria nova fraqueza crítica.*Lutador/i.test(r)));
});

test("modo complementar: time sem fraquezas críticas e com 18/18 cobertos usa mensagens adequadas", () => {
  // Time sintético cobrindo todos os 18 tipos e sem fraquezas críticas
  const fullCoverTeam: Pokemon[] = [
    { id: 9001, name: "A", types: ["fighting", "ground"], bst: 500, sprite: "" },
    { id: 9002, name: "B", types: ["ice", "flying"], bst: 500, sprite: "" },
    { id: 9003, name: "C", types: ["ghost", "electric"], bst: 500, sprite: "" },
    { id: 9004, name: "D", types: ["steel", "water"], bst: 500, sprite: "" },
    { id: 9005, name: "E", types: ["fire", "dark"], bst: 500, sprite: "" },
  ];
  const comp = calculateComplementModeScores(snorlax, fullCoverTeam);
  const impact = analyzeCandidateImpact(snorlax, "complement", fullCoverTeam, []);
  const reasons = generateExplanations(snorlax, "complement", fullCoverTeam, [], comp, impact);

  assert.equal(impact.mode, "complement");
  assert.equal(impact.coveredBefore, 18);
  assert.equal(impact.totalUncoveredBefore, 0);
  assert.ok(reasons.length >= 3);
  assert.ok(reasons.some((r) => /já cobre os 18 tipos/i.test(r)));

  // Time sem fraquezas críticas (time vazio)
  const emptyComp = calculateComplementModeScores(snorlax, []);
  const emptyReasons = generateExplanations(snorlax, "complement", [], [], emptyComp);
  assert.ok(emptyReasons.length >= 3);
  assert.ok(emptyReasons.some((r) => /Time sem fraquezas críticas/i.test(r)));
});

test("modo complementar: não afirma manter 18/18 quando uma troca perde cobertura", () => {
  const fullCoverTeam: Pokemon[] = [
    { id: 9001, name: "A", types: ["fighting", "ground"], bst: 500, sprite: "" },
    { id: 9002, name: "B", types: ["ice", "flying"], bst: 500, sprite: "" },
    { id: 9003, name: "C", types: ["ghost", "electric"], bst: 500, sprite: "" },
    { id: 9004, name: "D", types: ["steel", "water"], bst: 500, sprite: "" },
    { id: 9005, name: "E", types: ["fire", "dark"], bst: 500, sprite: "" },
    { id: 9006, name: "F", types: ["normal"], bst: 500, sprite: "" },
  ];
  // Remove A (Lutador/Terra -> único a cobrir Normal/Elétrico/Venenoso etc.) e entra Snorlax (Normal)
  const outgoing = fullCoverTeam[0];
  const baseTeam = fullCoverTeam.filter((p) => p.id !== outgoing.id);
  const comp = calculateComplementModeScores(snorlax, baseTeam);
  const swapImpact = teamSwapImpact(fullCoverTeam, outgoing, snorlax);
  const impact = {
    mode: "complement" as const,
    allySize: fullCoverTeam.length,
    totalUncoveredBefore: 18 - swapImpact.coveredBefore,
    ...swapImpact,
  };
  const reasons = generateExplanations(snorlax, "complement", baseTeam, [], comp, impact);

  assert.ok(impact.lostCoverage.length > 0);
  assert.equal(reasons.some((r) => /mantém a cobertura completa/i.test(r)), false);
  assert.ok(reasons.some((r) => /Cobertura ofensiva cai de 18\/18/i.test(r)));
  assert.ok(reasons.length >= 3);
});

test("RN10 e RN12: getRecommendations inclui impact e >= 3 razões determinísticas no modo complementar", () => {
  const first = getRecommendations([charizard, blastoise, pikachu], [], "complement");
  const second = getRecommendations([charizard, blastoise, pikachu], [], "complement");

  assert.equal(first.ranking.length, 15);
  assert.deepEqual(first.ranking, second.ranking);
  for (const row of first.ranking) {
    assert.equal(row.impact.mode, "complement");
    assert.ok(row.reasons.length >= 3);
  }
});
