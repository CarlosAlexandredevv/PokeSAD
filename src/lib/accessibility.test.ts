import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_ACCESSIBILITY,
  parseAccessibility,
  staticPokemonSprite,
} from "./accessibility.ts";

test("preferências padrão e valores inválidos", () => {
  assert.deepEqual(DEFAULT_ACCESSIBILITY, {
    highContrast: false,
    reduceMotion: false,
    textScale: 100,
  });
  assert.deepEqual(parseAccessibility("corrompido"), DEFAULT_ACCESSIBILITY);
  assert.deepEqual(parseAccessibility(null), DEFAULT_ACCESSIBILITY);
  assert.deepEqual(parseAccessibility(""), DEFAULT_ACCESSIBILITY);
});

test("alto contraste e redução de movimento são booleanos estritos", () => {
  assert.equal(parseAccessibility('{"highContrast":true}').highContrast, true);
  assert.equal(parseAccessibility('{"highContrast":"true"}').highContrast, false);
  assert.equal(parseAccessibility('{"highContrast":1}').highContrast, false);
  assert.equal(parseAccessibility('{"reduceMotion":true}').reduceMotion, true);
  assert.equal(parseAccessibility('{"reduceMotion":"true"}').reduceMotion, false);
});

test("escala de texto é limitada entre 100% e 200% em passos previsíveis de 25%", () => {
  assert.equal(parseAccessibility('{"textScale":500}').textScale, 200);
  assert.equal(parseAccessibility('{"textScale":25}').textScale, 100);
  assert.equal(parseAccessibility('{"textScale":120}').textScale, 125);
  assert.equal(parseAccessibility('{"textScale":140}').textScale, 150);
  assert.equal(parseAccessibility('{"textScale":180}').textScale, 175);
  assert.equal(parseAccessibility('{"textScale":"200"}').textScale, 100);
  assert.deepEqual(
    parseAccessibility('{"textScale":150,"highContrast":true,"reduceMotion":true}'),
    {
      highContrast: true,
      reduceMotion: true,
      textScale: 150,
    },
  );
});

test("movimento reduzido troca GIF animado por sprite PNG sem alterar imagens estáticas", () => {
  assert.equal(
    staticPokemonSprite("https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/25.gif"),
    "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/25.png",
  );
  assert.equal(
    staticPokemonSprite("https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/6.gif?v=1"),
    "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/6.png?v=1",
  );
  assert.equal(staticPokemonSprite("/pokeball-pixel.svg"), "/pokeball-pixel.svg");
  assert.equal(
    staticPokemonSprite("https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png"),
    "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png",
  );
});

test("barra recolhida preserva ampliação, contraste e redução de movimento antes da pintura", async () => {
  const { runInNewContext } = await import("node:vm");
  const { ACCESSIBILITY_INIT_SCRIPT } = await import("./accessibility.ts");
  const classes = new Set<string>();
  const root = { style: { fontSize: "" }, dataset: {} as Record<string, string>, classList: { add: (name: string) => classes.add(name), remove: (name: string) => classes.delete(name) } };
  runInNewContext(ACCESSIBILITY_INIT_SCRIPT, {
    document: { documentElement: root, cookie: "" },
    localStorage: { getItem: (key: string) => key === "pokesad-accessibility-collapsed" ? "1" : JSON.stringify({ highContrast: true, reduceMotion: true, textScale: 175 }) },
    matchMedia: () => ({ matches: false }),
  });
  assert.equal(root.dataset.toolbarCollapsed, "true");
  assert.equal(root.style.fontSize, "175%");
  assert.equal(root.dataset.reduceMotion, "true");
  assert.ok(classes.has("high-contrast"));
});
