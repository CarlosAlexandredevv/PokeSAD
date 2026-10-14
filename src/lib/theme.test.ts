import assert from "node:assert/strict";
import test from "node:test";
import vm from "node:vm";
import { THEME_COOKIE, THEME_INIT_SCRIPT, parseTheme } from "./theme.ts";

function runScript(cookie: string, stored: string | null, startDark: boolean) {
  const classes = new Set<string>(startDark ? ["dark"] : []);
  const context = {
    document: {
      cookie,
      documentElement: {
        classList: {
          add(name: string) {
            classes.add(name);
          },
          remove(name: string) {
            classes.delete(name);
          },
        },
      },
    },
    localStorage: {
      getItem(key: string) {
        if (key !== THEME_COOKIE) return null;
        return stored;
      },
    },
  };
  vm.runInNewContext(THEME_INIT_SCRIPT, context);
  return classes.has("dark");
}

test("parseTheme só aceita light e dark", () => {
  assert.equal(parseTheme("light"), "light");
  assert.equal(parseTheme("dark"), "dark");
  assert.equal(parseTheme("system"), null);
  assert.equal(parseTheme(null), null);
  assert.equal(parseTheme(undefined), null);
});

test("script aplica o cookie antes da pintura", () => {
  assert.equal(runScript(`${THEME_COOKIE}=light`, "dark", true), false);
  assert.equal(runScript(`foo=1; ${THEME_COOKIE}=dark`, "light", false), true);
});

test("script usa localStorage quando não há cookie de tema", () => {
  assert.equal(runScript("outro=1", "light", true), false);
  assert.equal(runScript("", "dark", false), true);
  assert.equal(runScript("", null, true), true);
});
