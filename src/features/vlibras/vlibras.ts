import type { VLibrasWidgetOptions } from "./types";

export const VLIBRAS_SCRIPT_URL = "https://vlibras.gov.br/app/vlibras-plugin.js";

/**
 * Domínios oficiais estritamente exigidos pelo VLibras Widget 7.x
 * Úteis para referência técnica e configuração de CSP (Content-Security-Policy).
 */
export const VLIBRAS_CSP_DOMAINS = {
  frameSrc: ["https://vlibras.gov.br"],
  fontSrc: ["https://vlibras.gov.br", "https://cdn.jsdelivr.net"],
  scriptSrc: ["https://vlibras.gov.br"],
  connectSrc: ["https://vlibras.gov.br"],
  imgSrc: ["https://vlibras.gov.br", "data:"],
} as const;

/**
 * Opções padrão oficiais de inicialização do widget.
 */
export const DEFAULT_VLIBRAS_OPTIONS: Readonly<VLibrasWidgetOptions> = {
  rootPath: "https://vlibras.gov.br/app",
  position: "R",
  avatar: "icaro",
};

/**
 * Retorna se o widget já foi instanciado e inserido no DOM para prevenir duplicatas.
 */
export function isVLibrasElementMounted(targetDocument?: Document): boolean {
  if (typeof targetDocument === "undefined") {
    if (typeof document === "undefined") return false;
    return Boolean(document.getElementById("vlibras-access-wrapper"));
  }
  return Boolean(targetDocument.getElementById("vlibras-access-wrapper"));
}

/**
 * Monta as opções seguras de inicialização sem passar dados confidenciais.
 */
export function buildVLibrasOptions(
  overrides?: Partial<VLibrasWidgetOptions>,
): VLibrasWidgetOptions {
  return {
    ...DEFAULT_VLIBRAS_OPTIONS,
    ...overrides,
  };
}
