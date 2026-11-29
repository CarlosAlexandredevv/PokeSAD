"use client";

import Image from "@/components/accessible-image";
import { useAccessibility } from "@/components/accessibility-provider";
import { playRetroSelectSound } from "@/features/audio/sound-effects";
import { cn } from "@/lib/utils";

export type V3TopBarProps = {
  /** Exibe a marca POKESAD e o stepper 1 TIMES ▶ 2 DECISÃO ▶ 3 BATALHA PVP (telas autenticadas). */
  authenticated?: boolean;
  activeStep?: "arena" | "decision" | "battle";
  onStepChange?: (step: "arena" | "decision" | "battle") => void;
  configSlot?: React.ReactNode;
  className?: string;
};

/**
 * Barra superior global do Design System 8-bit v3.
 * Exibe marca + stepper nas telas de decisão e os controles ACESSIBILIDADE e CONFIG à direita.
 */
export function V3TopBar({
  authenticated = false,
  activeStep = "arena",
  onStepChange,
  configSlot,
  className,
}: V3TopBarProps) {
  const { toolbarCollapsed, setToolbarCollapsed } = useAccessibility();

  return (
    <header
      data-slot="v3-top-bar"
      className={cn(
        "relative z-40 flex w-full shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 py-2.5 sm:px-6",
        authenticated
          ? "border-b-4 border-v3-ink bg-v3-night text-v3-cream"
          : "bg-transparent",
        className,
      )}
    >
      {authenticated ? (
        <div className="flex min-w-0 shrink-0 items-center gap-2.5">
          <Image
            src="/pokeball-pixel.svg"
            alt=""
            width={24}
            height={24}
            className="pixelated size-6 shrink-0"
          />
          <span className="v3-title-panel text-[min(1rem,5.5vw)] text-v3-cream sm:text-[min(1.125rem,5.5vw)]">
            POKESAD
          </span>
        </div>
      ) : (
        <div aria-hidden="true" />
      )}

      {authenticated && (
        <nav
          aria-label="Etapas da análise"
          className="hidden flex-wrap items-center gap-2 md:flex"
        >
          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              onStepChange?.("arena");
            }}
            aria-current={activeStep === "arena" ? "step" : undefined}
            className={cn(
              "v3-font-pixel cursor-pointer rounded-none border-2 border-v3-ink px-3 py-1.5 text-[0.875rem] font-bold tracking-[0.08em] uppercase whitespace-nowrap transition-colors",
              activeStep === "arena"
                ? "bg-v3-gold text-v3-ink"
                : "border-v3-cream/40 bg-v3-night-2 text-v3-cream hover:border-v3-cream",
            )}
          >
            1 TIMES
          </button>

          <span aria-hidden="true" className="text-[0.875rem] text-v3-gold">
            ▶
          </span>

          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              onStepChange?.("decision");
            }}
            aria-current={activeStep === "decision" ? "step" : undefined}
            className={cn(
              "v3-font-pixel cursor-pointer rounded-none border-2 border-v3-ink px-3 py-1.5 text-[0.875rem] font-bold tracking-[0.08em] uppercase whitespace-nowrap transition-colors",
              activeStep === "decision"
                ? "bg-v3-gold text-v3-ink"
                : "border-v3-cream/40 bg-v3-night-2 text-v3-cream hover:border-v3-cream",
            )}
          >
            2 DECISÃO
          </button>

          <span aria-hidden="true" className="text-[0.875rem] text-v3-gold">
            ▶
          </span>

          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              onStepChange?.("battle");
            }}
            aria-current={activeStep === "battle" ? "step" : undefined}
            className={cn(
              "v3-font-pixel cursor-pointer rounded-none border-2 border-v3-ink px-3 py-1.5 text-[0.875rem] font-bold tracking-[0.08em] uppercase whitespace-nowrap transition-colors",
              activeStep === "battle"
                ? "bg-v3-gold text-v3-ink"
                : "border-v3-cream/40 bg-v3-night-2 text-v3-cream hover:border-v3-cream",
            )}
          >
            3 BATALHA PVP
          </button>
        </nav>
      )}

      <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          data-accessibility-launcher
          aria-expanded={!toolbarCollapsed}
          aria-controls="accessibility-panel"
          onClick={() => {
            playRetroSelectSound();
            setToolbarCollapsed(!toolbarCollapsed);
          }}
          className={cn(
            "v3-font-pixel inline-flex min-h-10 max-w-full cursor-pointer items-center justify-center rounded-none border-4 border-v3-ink px-3 py-1.5 text-center text-[0.8125rem] font-bold tracking-[0.08em] uppercase [overflow-wrap:anywhere] transition-transform active:translate-y-0.5 sm:text-[0.875rem]",
            !toolbarCollapsed
              ? "bg-v3-gold text-v3-ink v3-bevel-gold"
              : "bg-v3-cream text-v3-ink v3-bevel-cream hover:bg-v3-cream-2",
          )}
        >
          ACESSIBILIDADE
        </button>

        {configSlot}
      </div>
    </header>
  );
}
