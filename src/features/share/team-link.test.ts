import assert from "node:assert/strict";
import test from "node:test";
import {
  buildArenaImportPath,
  buildTeamSharePath,
  parseTeamShare,
  serializeTeamShare,
} from "./team-link.ts";

const isKnown = (id: number) => id >= 1 && id <= 151;

test("serializa e interpreta time com nome e pokémon na ordem original", () => {
  const query = serializeTeamShare({
    name: "Time Kanto!",
    pokemonIds: [25, 6, 94],
  });
  assert.equal(query, "t=25,6,94&n=Time%20Kanto!");

  const parsed = parseTeamShare(query, isKnown);
  assert.equal(parsed.present, true);
  assert.deepEqual(parsed.pokemonIds, [25, 6, 94]);
  assert.equal(parsed.name, "Time Kanto!");
  assert.deepEqual(parsed.warnings, []);
});

test("time sem nome omite o parâmetro n e retorna name null", () => {
  const query = serializeTeamShare({ pokemonIds: [1, 4, 7] });
  assert.equal(query, "t=1,4,7");

  const parsed = parseTeamShare(`?${query}`, isKnown);
  assert.equal(parsed.present, true);
  assert.deepEqual(parsed.pokemonIds, [1, 4, 7]);
  assert.equal(parsed.name, null);
  assert.deepEqual(parsed.warnings, []);
});

test("nome longo é truncado para o limite máximo e espaços nas pontas são removidos", () => {
  const query = serializeTeamShare({
    name: "   Campeões da Liga de Kanto Extra   ",
    pokemonIds: [25],
  });
  const parsed = parseTeamShare(query, isKnown);
  assert.equal(parsed.name, "Campeões da Liga de Kant");
  assert.equal(parsed.name?.length, 24);
});

test("ids inválidos, repetidos e excedentes seguem as regras de limite do time", () => {
  const parsed = parseTeamShare("?t=1,9999,1,2,3,4,5,6,7", isKnown);
  assert.equal(parsed.present, true);
  assert.deepEqual(parsed.pokemonIds, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(parsed.warnings, [
    "Time: ids inválidos foram ignorados e só os 6 primeiros entram.",
  ]);
});

test("link de time sem nenhum Pokémon válido marca present como false com aviso", () => {
  const empty = parseTeamShare("t=", isKnown);
  assert.equal(empty.present, false);
  assert.deepEqual(empty.pokemonIds, []);
  assert.deepEqual(empty.warnings, ["Nenhum Pokémon válido encontrado no link."]);

  const invalidOnly = parseTeamShare("t=9999", isKnown);
  assert.equal(invalidOnly.present, false);
  assert.deepEqual(invalidOnly.pokemonIds, []);
  assert.deepEqual(invalidOnly.warnings, ["Time: ids inválidos foram ignorados."]);
});

test("link de análise com parâmetro m não é tratado como link de time", () => {
  const parsed = parseTeamShare("m=opponent&t=25,6&o=6&w=5-5-4-20", isKnown);
  assert.equal(parsed.present, false);
  assert.deepEqual(parsed.pokemonIds, []);
  assert.deepEqual(parsed.warnings, []);
});

test("constrói caminhos de visualização pública e importação na arena", () => {
  const draft = { name: "Elite", pokemonIds: [6, 9, 3] };
  assert.equal(buildTeamSharePath(draft), "/time?t=6,9,3&n=Elite");
  assert.equal(buildArenaImportPath(draft), "/?t=6,9,3&n=Elite");
  assert.equal(buildTeamSharePath({ pokemonIds: [] }), "/time");
  assert.equal(buildArenaImportPath({ pokemonIds: [] }), "/");
});
