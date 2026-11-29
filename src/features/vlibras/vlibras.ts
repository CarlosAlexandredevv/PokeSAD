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

/** O plugin oficial fixa o botão no meio da lateral. Este estilo o leva ao canto inferior. */
export const VLIBRAS_CORNER_STYLE = `
#vlibras-access {
  top: auto !important;
  bottom: 1rem !important;
}
@media (max-width: 1023px) {
  #vlibras-access {
    bottom: calc(5rem + env(safe-area-inset-bottom, 0px)) !important;
  }
}
`;

export function pinVLibrasToCorner(targetDocument: Document): boolean {
  const host = targetDocument.getElementById("vlibras-access-wrapper");
  const shadow = host?.shadowRoot;
  if (!shadow) return false;
  if (shadow.getElementById("vlibras-corner-style")) return true;
  const style = targetDocument.createElement("style");
  style.id = "vlibras-corner-style";
  style.textContent = VLIBRAS_CORNER_STYLE;
  shadow.appendChild(style);
  return true;
}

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
