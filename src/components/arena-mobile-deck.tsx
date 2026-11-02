"use client";

import Image from "@/components/accessible-image";
import type { Pokemon } from "@/features/pokemon/pool";
import { playRetroSelectSound } from "@/features/audio/sound-effects";

export type ArenaMobileDeckProps = {
  showOpponent: boolean;
  allyTeam: Pokemon[];
  opponentTeam: Pokemon[];
  activeTab: "ally" | "opponent";
  onSelectTab: (tab: "ally" | "opponent") => void;
};

export function ArenaMobileDeck({
  showOpponent,
  allyTeam,
  opponentTeam,
  activeTab,
  onSelectTab,
}: ArenaMobileDeckProps) {
  return (
    <div data-slot="mobile-deck" data-tour="teams" className="flex shrink-0 flex-col gap-2 border-4 border-foreground bg-card p-2 shadow-lg sm:p-3 lg:hidden">
      <div className="flex items-center justify-between gap-2 text-[0.5rem] retro text-muted-foreground sm:text-[0.5625rem]">
        <span className="min-w-0 truncate font-bold text-blue-600">AZUL ({allyTeam.length}/6)</span>
        <span className="hidden shrink-0 font-bold text-foreground sm:inline">
          {showOpponent ? "ARENA DE BATALHA" : "SEU TIME"}
        </span>
        {showOpponent && (
          <span className="min-w-0 truncate text-right font-bold text-red-600">
            VERM. ({opponentTeam.length}/6)
          </span>
        )}
      </div>

      <div
        className={`grid items-center gap-1 bg-background p-2 border-2 border-border ${
          showOpponent ? "grid-cols-11" : "grid-cols-1"
        }`}
      >
        {/* Blue team mini slots */}
        <div className={`${showOpponent ? "col-span-5 grid-cols-3" : "grid-cols-6"} grid gap-1`}>
          {Array.from({ length: 6 }).map((_, i) => {
            const p = allyTeam[i];
            return (
              <button
                key={i}
                type="button"
                onClick={() => {
                  playRetroSelectSound();
                  onSelectTab("ally");
                }}
                className={`aspect-square flex items-center justify-center border ${
                  p
                    ? "border-blue-600 bg-blue-600/10"
                    : "border-dashed border-blue-600/30 bg-blue-600/5"
                }`}
              >
                {p ? (
                  <Image
                    src={p.sprite}
                    alt={p.name}
                    width={28}
                    height={28}
                    unoptimized
                    className="pixelated"
                  />
                ) : (
                  <span className="text-[0.4375rem] text-blue-500/50 retro">+</span>
                )}
              </button>
            );
          })}
        </div>

        {showOpponent && (
          <>
            {/* Center VS icon (1 col) */}
            <div className="col-span-1 flex items-center justify-center">
              <span className="text-[0.5rem] retro font-black text-red-500">VS</span>
            </div>

            {/* Red team mini slots (5 cols) */}
            <div className="col-span-5 grid grid-cols-3 gap-1">
              {Array.from({ length: 6 }).map((_, i) => {
                const p = opponentTeam[i];
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      playRetroSelectSound();
                      onSelectTab("opponent");
                    }}
                    className={`aspect-square flex items-center justify-center border ${
                      p
                        ? "border-red-600 bg-red-600/10"
                        : "border-dashed border-red-600/30 bg-red-600/5"
                    }`}
                  >
                    {p ? (
                      <Image
                        src={p.sprite}
                        alt={p.name}
                        width={28}
                        height={28}
                        unoptimized
                        className="pixelated"
                      />
                    ) : (
                      <span className="text-[0.4375rem] text-red-500/50 retro">+</span>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Mobile Tab Switcher Buttons */}
      {showOpponent && (
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            data-tab-button="true"
            aria-pressed={activeTab === "ally"}
            onClick={() => {
              playRetroSelectSound();
              onSelectTab("ally");
            }}
            className={`flex min-h-11 cursor-pointer items-center justify-center gap-1.5 border-2 px-1.5 py-2 text-center text-[0.5rem] leading-snug font-bold retro transition-all sm:px-3 sm:text-[0.625rem] ${
              activeTab === "ally"
                ? "bg-blue-600 text-white border-foreground shadow"
                : "bg-background text-blue-600 border-blue-600/40"
            }`}
          >
            <span className="size-2 shrink-0 bg-blue-400 inline-block" />
            <span className="sm:hidden">SEU TIME ({allyTeam.length})</span>
            <span className="hidden sm:inline">EDITAR SEU TIME ({allyTeam.length})</span>
          </button>
          <button
            type="button"
            data-tab-button="true"
            aria-pressed={activeTab === "opponent"}
            onClick={() => {
              playRetroSelectSound();
              onSelectTab("opponent");
            }}
            className={`flex min-h-11 cursor-pointer items-center justify-center gap-1.5 border-2 px-1.5 py-2 text-center text-[0.5rem] leading-snug font-bold retro transition-all sm:px-3 sm:text-[0.625rem] ${
              activeTab === "opponent"
                ? "bg-red-600 text-white border-foreground shadow"
                : "bg-background text-red-600 border-red-600/40"
            }`}
          >
            <span className="size-2 shrink-0 bg-red-400 inline-block" />
            <span className="sm:hidden">INIMIGO ({opponentTeam.length})</span>
            <span className="hidden sm:inline">EDITAR INIMIGO ({opponentTeam.length})</span>
          </button>
        </div>
      )}
    </div>
  );
}
