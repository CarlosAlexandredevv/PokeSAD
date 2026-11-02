import { test } from "node:test";
import assert from "node:assert/strict";
import {
  VLIBRAS_SCRIPT_URL,
  VLIBRAS_CSP_DOMAINS,
  DEFAULT_VLIBRAS_OPTIONS,
  isVLibrasElementMounted,
  buildVLibrasOptions,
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
