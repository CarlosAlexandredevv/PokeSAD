import assert from "node:assert/strict";
import test from "node:test";
import {
  ARENA_TOUR_COOKIE,
  ARENA_TOUR_MAX_AGE,
  ARENA_TOUR_STEPS,
  arenaTourSeenCookie,
  clampTourIndex,
  isArenaTourSeen,
  padSpotlight,
  persistArenaTourSeen,
  placeTourTooltip,
  shouldAutoStartArenaTour,
  tourPinsStartMenu,
} from "./arena-tour.ts";

const YEAR_SECONDS = 60 * 60 * 24 * 365;

test("cookie ausente não conta como tour visto", () => {
  assert.equal(isArenaTourSeen(""), false);
  assert.equal(isArenaTourSeen("pokesad-theme=dark"), false);
  assert.equal(isArenaTourSeen("xpokesad-arena-tour=1"), false);
  assert.equal(shouldAutoStartArenaTour(""), true);
  assert.equal(shouldAutoStartArenaTour("pokesad-theme=dark"), true);
});

test("cookie do tour impede o início automático", () => {
  assert.equal(isArenaTourSeen(`${ARENA_TOUR_COOKIE}=1`), true);
  assert.equal(isArenaTourSeen(`foo=1; ${ARENA_TOUR_COOKIE}=1`), true);
  assert.equal(isArenaTourSeen(`${ARENA_TOUR_COOKIE}=1; pokesad-theme=dark`), true);
  assert.equal(isArenaTourSeen(`${ARENA_TOUR_COOKIE}=0`), false);
  assert.equal(shouldAutoStartArenaTour(`${ARENA_TOUR_COOKIE}=1`), false);
});

test("cookie gravado tem validade maior que um ano", () => {
  const jar = { cookie: "pokesad-theme=dark" };
  persistArenaTourSeen(jar);
  assert.match(jar.cookie, new RegExp(`^${ARENA_TOUR_COOKIE}=1`));
  assert.match(jar.cookie, /Path=\//);
  assert.match(jar.cookie, /SameSite=Lax/);
  assert.ok(ARENA_TOUR_MAX_AGE >= YEAR_SECONDS);
  assert.match(arenaTourSeenCookie(), new RegExp(`Max-Age=${ARENA_TOUR_MAX_AGE}`));
});

test("passos cobrem os controles da arena em português", () => {
  assert.deepEqual(
    ARENA_TOUR_STEPS.map((step) => step.id),
    ["teams", "random", "coverage", "box", "trainer", "modes", "advance"],
  );
  for (const step of ARENA_TOUR_STEPS) {
    assert.ok(step.title.trim().length > 0);
    assert.ok(step.body.trim().length >= 20);
  }
  const bodies = ARENA_TOUR_STEPS.map((step) => step.body).join(" ");
  assert.match(bodies, /azul/i);
  assert.match(bodies, /vermelho/i);
  assert.match(bodies, /ALEATÓRIO/);
  assert.match(bodies, /SUBSTITUIR/);
  assert.match(bodies, /DA BOX/);
  assert.match(bodies, /cobertura/i);
  assert.match(bodies, /fraquez/i);
  assert.match(bodies, /box/i);
  assert.match(bodies, /treinador/i);
  assert.match(bodies, /oponente/i);
  assert.match(bodies, /complementar/i);
  assert.match(bodies, /avançar/i);
});

test("menu START fica aberto só nos passos de box e treinador", () => {
  assert.equal(tourPinsStartMenu("teams"), false);
  assert.equal(tourPinsStartMenu("random"), false);
  assert.equal(tourPinsStartMenu("coverage"), false);
  assert.equal(tourPinsStartMenu("box"), true);
  assert.equal(tourPinsStartMenu("trainer"), true);
  assert.equal(tourPinsStartMenu("modes"), false);
  assert.equal(tourPinsStartMenu("advance"), false);
  assert.equal(tourPinsStartMenu(null), false);
});

test("índice do tour permanece dentro dos passos", () => {
  assert.equal(clampTourIndex(-1), 0);
  assert.equal(clampTourIndex(0), 0);
  assert.equal(clampTourIndex(3), 3);
  assert.equal(clampTourIndex(99), ARENA_TOUR_STEPS.length - 1);
});

test("spotlight ganha respiro e não sai da viewport", () => {
  const padded = padSpotlight(
    { top: 40, left: 40, width: 100, height: 20 },
    { width: 400, height: 800 },
    8,
  );
  assert.deepEqual(padded, { top: 32, left: 32, width: 116, height: 36 });

  const clamped = padSpotlight(
    { top: 2, left: -10, width: 500, height: 30 },
    { width: 320, height: 640 },
    8,
  );
  assert.equal(clamped.left, 0);
  assert.equal(clamped.top, 0);
  assert.ok(clamped.left + clamped.width <= 320);
  assert.ok(clamped.top + clamped.height <= 640);
});

test("tooltip fica abaixo quando cabe e acima quando o alvo está no rodapé", () => {
  const below = placeTourTooltip(
    { top: 80, left: 100, width: 120, height: 40 },
    { width: 200, height: 100 },
    { width: 800, height: 600 },
  );
  assert.equal(below.placement, "below");
  assert.equal(below.top, 132);
  assert.equal(below.left, 60);

  const above = placeTourTooltip(
    { top: 540, left: 100, width: 120, height: 40 },
    { width: 200, height: 120 },
    { width: 800, height: 600 },
  );
  assert.equal(above.placement, "above");
  assert.equal(above.top, 408);
});

test("tooltip encosta na margem em vez de sair da tela", () => {
  const placed = placeTourTooltip(
    { top: 8, left: 0, width: 40, height: 20 },
    { width: 280, height: 160 },
    { width: 320, height: 400 },
  );
  assert.ok(placed.left >= 8);
  assert.ok(placed.top >= 8);
  assert.ok(placed.left + 280 <= 312);
  assert.ok(placed.top + 160 <= 392);
});
