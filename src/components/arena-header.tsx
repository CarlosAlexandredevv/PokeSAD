"use client";

import { playRetroSelectSound } from "@/features/audio/sound-effects";
import { cn } from "@/lib/utils";

export type ArenaHeaderProps = {
  mode: "complement" | "opponent";
  onModeChange: (mode: "complement" | "opponent") => void;
};

/**
 * Cabeçalho do Passo 1 (Arena) no Design System 8-bit v3.
 * Exibe o rótulo dourado do passo, o título de painel e a alternância entre modos.
 */
export function ArenaHeader({
  mode,
  onModeChange,
}: ArenaHeaderProps) {
  const showOpponent = mode === "opponent";

  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <p className="v3-font-pixel text-[0.8125rem] font-bold tracking-[0.12em] uppercase text-v3-gold">
          {showOpponent ? "PASSO 1 · MONTE OS TIMES" : "PASSO 1 · MONTE SEU TIME"}
        </p>
        <h1 className="v3-title-panel mt-1 text-[1.125rem] leading-snug text-v3-cream uppercase sm:text-[1.25rem]">
          {showOpponent
            ? "ESCOLHA SEU TIME E A EQUIPE INIMIGA"
            : "ESCOLHA SEU TIME"}
        </h1>
      </div>

      <div
        data-tour="modes"
        role="tablist"
        aria-label="Modo de análise"
        className="grid max-w-full grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-[4px] rounded-none border-4 border-v3-ink bg-v3-ink"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "opponent"}
          onClick={() => {
            playRetroSelectSound();
            onModeChange("opponent");
          }}
          className={cn(
            "v3-font-pixel cursor-pointer rounded-none px-4 py-2 text-center text-[0.875rem] font-bold tracking-[0.08em] uppercase transition-colors",
            mode === "opponent"
              ? "bg-v3-red text-white"
              : "bg-v3-cream text-v3-ink hover:bg-v3-cream-2",
          )}
        >
          MODO OPONENTE
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === "complement"}
          onClick={() => {
            playRetroSelectSound();
            onModeChange("complement");
          }}
          className={cn(
            "v3-font-pixel cursor-pointer rounded-none px-4 py-2 text-center text-[0.875rem] font-bold tracking-[0.08em] uppercase transition-colors",
            mode === "complement"
              ? "bg-v3-blue text-white"
              : "bg-v3-cream text-v3-ink hover:bg-v3-cream-2",
          )}
        >
          MODO COMPLEMENTAR
        </button>
      </div>
    </div>
  );
}
