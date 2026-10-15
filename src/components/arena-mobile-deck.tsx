"use client";

import Image from "next/image";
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
    <div data-tour="teams" className="flex shrink-0 flex-col gap-2 border-4 border-foreground bg-card p-3 shadow-lg lg:hidden">
      <div className="flex items-center justify-between text-[9px] retro text-muted-foreground">
        <span className="text-blue-600 font-bold">AZUL ({allyTeam.length}/6)</span>
        <span className="font-bold text-foreground">
          {showOpponent ? "ARENA DE BATALHA" : "SEU TIME"}
        </span>
        {showOpponent && (
          <span className="text-red-600 font-bold">VERMELHO ({opponentTeam.length}/6)</span>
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
                  <span className="text-[7px] text-blue-500/50 retro">+</span>
                )}
              </button>
            );
          })}
        </div>

        {showOpponent && (
          <>
            {/* Center VS icon (1 col) */}
            <div className="col-span-1 flex items-center justify-center">
              <span className="text-[8px] retro font-black text-red-500">VS</span>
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
                      <span className="text-[7px] text-red-500/50 retro">+</span>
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
            onClick={() => {
              playRetroSelectSound();
              onSelectTab("ally");
            }}
            className={`py-2 px-3 text-[10px] retro font-bold border-2 cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
              activeTab === "ally"
                ? "bg-blue-600 text-white border-foreground shadow"
                : "bg-background text-blue-600 border-blue-600/40"
            }`}
          >
            <span className="size-2 bg-blue-400 inline-block" />
            <span>EDITAR SEU TIME ({allyTeam.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              onSelectTab("opponent");
            }}
            className={`py-2 px-3 text-[10px] retro font-bold border-2 cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
              activeTab === "opponent"
                ? "bg-red-600 text-white border-foreground shadow"
                : "bg-background text-red-600 border-red-600/40"
            }`}
          >
            <span className="size-2 bg-red-400 inline-block" />
            <span>EDITAR INIMIGO ({opponentTeam.length})</span>
          </button>
        </div>
      )}
    </div>
  );
}
