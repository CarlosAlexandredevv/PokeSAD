"use client";

import { useMemo } from "react";
import { ShieldAlert, Swords } from "lucide-react";
import type { Pokemon } from "@/features/pokemon/pool";
import { ALL_TYPES } from "@/features/engine/typeChart";
import { teamCoverage, teamWeaknesses } from "@/features/engine/coverage";
import { TYPE_COLORS } from "@/features/pokemon/types";

export function TeamCoveragePanel({ team }: { team: readonly Pokemon[] }) {
  const coverage = useMemo(() => teamCoverage(team), [team]);
  const weaknesses = useMemo(() => new Set(teamWeaknesses(team)), [team]);

  const coveredCount = coverage.covered.size;
  const weaknessCount = weaknesses.size;

  return (
    <div className="flex flex-col gap-2 border-t-2 border-blue-600/30 bg-muted/20 p-2.5 sm:p-3">
      <div className="flex items-center justify-between gap-1 flex-wrap">
        <div className="flex items-center gap-1.5">
          <Swords className="size-3.5 text-blue-500" />
          <span className="text-[9px] sm:text-[10px] retro font-bold text-foreground">
            COBERTURA & FRAQUEZAS
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[8px] retro">
          <span className="px-1.5 py-0.5 bg-blue-600/15 border border-blue-600/40 text-blue-700 dark:text-blue-300 font-bold">
            {coveredCount}/18 COBERTOS
          </span>
          {weaknessCount > 0 ? (
            <span className="px-1.5 py-0.5 bg-red-600/15 border border-red-600/40 text-red-700 dark:text-red-300 font-bold flex items-center gap-1">
              <ShieldAlert className="size-2.5 text-red-500" />
              {weaknessCount} {weaknessCount === 1 ? "FRAQUEZA" : "FRAQUEZAS"}
            </span>
          ) : (
            <span className="px-1.5 py-0.5 bg-emerald-600/15 border border-emerald-600/40 text-emerald-700 dark:text-emerald-300 font-bold">
              0 FRAQUEZAS
            </span>
          )}
        </div>
      </div>

      {team.length === 0 ? (
        <p className="text-[9px] retro text-muted-foreground py-2 text-center">
          Adicione Pokémon ao time para calcular cobertura e fraquezas.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
            {ALL_TYPES.map((type) => {
              const isCovered = coverage.covered.has(type);
              const isWeakness = weaknesses.has(type);
              const typeInfo = TYPE_COLORS[type] ?? {
                bg: "bg-muted",
                text: "text-foreground",
                border: "border-border",
                label: type,
              };

              return (
                <div
                  key={type}
                  title={`${typeInfo.label}: ${isCovered ? "Coberto ofensivamente (mult ≥ 2)" : "Não coberto"}${isWeakness ? " • FRAQUEZA CRÍTICA" : ""}`}
                  className={`flex items-center justify-between px-1.5 py-1 text-[8px] retro border transition-all ${
                    isCovered
                      ? `${typeInfo.bg} ${typeInfo.text} border-black/30 shadow-xs font-bold`
                      : "bg-background/80 text-muted-foreground border-border/60 opacity-50"
                  } ${isWeakness ? "ring-2 ring-red-500" : ""}`}
                >
                  <span className="truncate uppercase text-[7px] sm:text-[8px]">{typeInfo.label}</span>
                  <div className="flex items-center gap-0.5 shrink-0 ml-1">
                    {isWeakness && (
                      <span
                        className="px-0.5 text-[7px] font-black bg-red-600 text-white leading-none rounded-xs"
                        title="Fraqueza crítica"
                      >
                        !
                      </span>
                    )}
                    <span className="text-[8px] leading-none">
                      {isCovered ? "✓" : "✕"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between text-[7px] sm:text-[8px] retro text-muted-foreground pt-0.5 px-0.5">
            <span>✓ Cobertura (ataque ≥ 2x)</span>
            <span className="text-red-500 font-bold">! Fraqueza crítica</span>
          </div>
        </>
      )}
    </div>
  );
}
