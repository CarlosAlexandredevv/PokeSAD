import { test } from "node:test";
import assert from "node:assert/strict";
import {
  VLIBRAS_SCRIPT_URL,
  VLIBRAS_CSP_DOMAINS,
  DEFAULT_VLIBRAS_OPTIONS,
  isVLibrasElementMounted,
  buildVLibrasOptions,
  pinVLibrasToCorner,
  VLIBRAS_CORNER_STYLE,
} from "./vlibras.ts";

test("URL do script oficial do VLibras", () => {
  assert.equal(VLIBRAS_SCRIPT_URL, "https://vlibras.gov.br/app/vlibras-plugin.js");
});

test("domínios CSP oficiais estritamente mapeados", () => {
  assert.deepEqual(VLIBRAS_CSP_DOMAINS.frameSrc, ["https://vlibras.gov.br"]);
  assert.deepEqual(VLIBRAS_CSP_DOMAINS.fontSrc, [
    "https://vlibras.gov.br",
    "https://cdn.jsdelivr.net",
  ]);
  assert.deepEqual(VLIBRAS_CSP_DOMAINS.scriptSrc, ["https://vlibras.gov.br"]);
  assert.deepEqual(VLIBRAS_CSP_DOMAINS.connectSrc, ["https://vlibras.gov.br"]);
  assert.deepEqual(VLIBRAS_CSP_DOMAINS.imgSrc, ["https://vlibras.gov.br", "data:"]);
});

test("opções padrão de inicialização", () => {
  assert.equal(DEFAULT_VLIBRAS_OPTIONS.rootPath, "https://vlibras.gov.br/app");
  assert.equal(DEFAULT_VLIBRAS_OPTIONS.position, "R");
  assert.equal(DEFAULT_VLIBRAS_OPTIONS.avatar, "icaro");
});

test("buildVLibrasOptions aplica overrides sem vazar dados", () => {
  const custom = buildVLibrasOptions({ position: "L", avatar: "hosana" });
  assert.equal(custom.position, "L");
  assert.equal(custom.avatar, "hosana");
  assert.equal(custom.rootPath, "https://vlibras.gov.br/app");
});

test("o botão do VLibras vai para o canto inferior uma única vez", () => {
  assert.match(VLIBRAS_CORNER_STYLE, /bottom: 1rem/);
  assert.match(VLIBRAS_CORNER_STYLE, /5rem \+ env\(safe-area-inset-bottom/);

  const appended: { id: string; text: string }[] = [];
  const shadow = {
    getElementById: (id: string) => appended.find((node) => node.id === id) ?? null,
    appendChild: (node: { id: string; textContent: string }) => {
      appended.push({ id: node.id, text: node.textContent });
    },
  };
  const doc = {
    getElementById: (id: string) =>
      id === "vlibras-access-wrapper" ? { shadowRoot: shadow } : null,
    createElement: () => ({ id: "", textContent: "" }),
  } as unknown as Document;

  assert.equal(pinVLibrasToCorner(doc), true);
  assert.equal(appended.length, 1);
  assert.equal(appended[0]?.id, "vlibras-corner-style");
  assert.match(appended[0]?.text ?? "", /bottom: 1rem/);
  assert.equal(pinVLibrasToCorner(doc), true);
  assert.equal(appended.length, 1);
  assert.equal(pinVLibrasToCorner({ getElementById: () => null } as unknown as Document), false);
});

test("isVLibrasElementMounted detecta ausência e presença do wrapper", () => {
  assert.equal(isVLibrasElementMounted(undefined), false);

  const mockDocWithout = {
    getElementById: (id: string) => (id === "vlibras-access-wrapper" ? null : null),
  } as unknown as Document;
  assert.equal(isVLibrasElementMounted(mockDocWithout), false);

  const mockDocWith = {
    getElementById: (id: string) => (id === "vlibras-access-wrapper" ? ({} as HTMLElement) : null),
  } as unknown as Document;
  assert.equal(isVLibrasElementMounted(mockDocWith), true);
});
