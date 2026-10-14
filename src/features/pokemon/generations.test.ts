import assert from "node:assert/strict";
import test from "node:test";
import { filterByRegions, regionOf } from "./generations.ts";

test("faixas da dex nacional batem com geração e região", () => {
  assert.equal(regionOf(1), "kanto");
  assert.equal(regionOf(151), "kanto");
  assert.equal(regionOf(152), "johto");
  assert.equal(regionOf(386), "hoenn");
  assert.equal(regionOf(493), "sinnoh");
  assert.equal(regionOf(649), "unova");
  assert.equal(regionOf(721), "kalos");
  assert.equal(regionOf(809), "alola");
  assert.equal(regionOf(810), "galar");
  assert.equal(regionOf(898), "galar");
  assert.equal(regionOf(899), "hisui");
  assert.equal(regionOf(905), "hisui");
  assert.equal(regionOf(906), "paldea");
  assert.equal(regionOf(1025), "paldea");
  assert.equal(regionOf(1026), undefined);
});

test("sem região selecionada o filtro não corta a lista", () => {
  const list = [{ id: 25 }, { id: 900 }];
  assert.equal(filterByRegions(list, []), list);
});

test("filtra por uma ou mais regiões", () => {
  const list = [{ id: 6 }, { id: 152 }, { id: 900 }, { id: 1025 }];
  assert.deepEqual(
    filterByRegions(list, ["kanto", "hisui"]).map((item) => item.id),
    [6, 900],
  );
});
