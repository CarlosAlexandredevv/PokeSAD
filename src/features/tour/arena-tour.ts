/**
 * Tutorial da arena. A presença do cookie impede a abertura automática.
 * Validade longa de propósito: o treinador não deve ver o tour de novo
 * só porque fechou a aba.
 */

export const ARENA_TOUR_COOKIE = "pokesad-arena-tour";

/** 400 dias: mais de um ano e dentro do teto que o navegador ainda guarda. */
export const ARENA_TOUR_MAX_AGE = 60 * 60 * 24 * 400;

export type ArenaTourStep = {
  /** Valor de `data-tour` no elemento destacado. */
  id: "teams" | "random" | "coverage" | "box" | "trainer" | "modes" | "advance";
  title: string;
  body: string;
};

export type ArenaTourStepId = ArenaTourStep["id"];

export const ARENA_TOUR_STEPS: readonly ArenaTourStep[] = [
  {
    id: "teams",
    title: "Times azul e vermelho",
    body: "Os slots do time azul são os seus. Os do time vermelho são o oponente. Toque um slot vazio para incluir um Pokémon, ou um ocupado para trocar.",
  },
  {
    id: "random",
    title: "Aleatório e substituir",
    body: "ALEATÓRIO preenche as vagas livres. Com SUBSTITUIR marcado, o sorteio troca os Pokémon que já estão no time. DA BOX, no time azul, sorteia só os Pokémon marcados no PC.",
  },
  {
    id: "coverage",
    title: "Cobertura e fraquezas",
    body: "Este painel mostra a cobertura ofensiva do time e as fraquezas críticas que ainda ficam abertas.",
  },
  {
    id: "box",
    title: "PC e box",
    body: "MINHA BOX, no menu START, abre o PC de Bill. Marque os Pokémon que você tem para reconhecê-los na montagem.",
  },
  {
    id: "trainer",
    title: "Trocar treinador",
    body: "TROCAR TREINADOR, no menu START, abre a ficha para escolher outro treinador.",
  },
  {
    id: "modes",
    title: "Oponente ou complementar",
    body: "O modo oponente prepara o confronto com o time vermelho. O modo complementar sugere quem completa o seu time até 6.",
  },
  {
    id: "advance",
    title: "Avançar para a decisão",
    body: "Avançar abre o ranking com score e justificativa. A escolha final continua sua.",
  },
];

export type TourRect = {
  top: number;
  left: number;
  width: number;
  height: number;
};

export type TourViewport = {
  width: number;
  height: number;
};

export type TooltipPlacement = {
  top: number;
  left: number;
  placement: "above" | "below";
};

export function isArenaTourSeen(cookieHeader: string): boolean {
  return cookieHeader.split(";").some((part) => part.trim() === `${ARENA_TOUR_COOKIE}=1`);
}

export function shouldAutoStartArenaTour(cookieHeader: string): boolean {
  return !isArenaTourSeen(cookieHeader);
}

export function arenaTourSeenCookie(): string {
  return `${ARENA_TOUR_COOKIE}=1; Path=/; Max-Age=${ARENA_TOUR_MAX_AGE}; SameSite=Lax`;
}

export function persistArenaTourSeen(target?: { cookie: string }) {
  const jar = target ?? (typeof document === "undefined" ? undefined : document);
  if (!jar) return;
  jar.cookie = arenaTourSeenCookie();
}

export function tourPinsStartMenu(stepId: ArenaTourStepId | null): boolean {
  return stepId === "box" || stepId === "trainer";
}

export function clampTourIndex(index: number, total = ARENA_TOUR_STEPS.length): number {
  if (total <= 0 || !Number.isFinite(index)) return 0;
  return Math.min(total - 1, Math.max(0, Math.trunc(index)));
}

export function padSpotlight(target: TourRect, viewport: TourViewport, pad = 6): TourRect {
  const left = Math.max(0, target.left - pad);
  const top = Math.max(0, target.top - pad);
  const right = Math.min(viewport.width, target.left + target.width + pad);
  const bottom = Math.min(viewport.height, target.top + target.height + pad);
  return {
    left,
    top,
    width: Math.max(0, right - left),
    height: Math.max(0, bottom - top),
  };
}

export function placeTourTooltip(
  target: TourRect,
  tooltip: { width: number; height: number },
  viewport: TourViewport,
  gap = 12,
  margin = 8,
): TooltipPlacement {
  const belowTop = target.top + target.height + gap;
  const aboveTop = target.top - tooltip.height - gap;
  const fitsBelow = belowTop + tooltip.height <= viewport.height - margin;
  const fitsAbove = aboveTop >= margin;
  const placement: TooltipPlacement["placement"] = fitsBelow || !fitsAbove ? "below" : "above";
  let top = placement === "below" ? belowTop : aboveTop;
  let left = target.left + target.width / 2 - tooltip.width / 2;
  const maxTop = Math.max(margin, viewport.height - tooltip.height - margin);
  const maxLeft = Math.max(margin, viewport.width - tooltip.width - margin);
  top = Math.min(Math.max(top, margin), maxTop);
  left = Math.min(Math.max(left, margin), maxLeft);
  return { top, left, placement };
}
