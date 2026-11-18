"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { ChevronDown, ShieldAlert, Swords } from "lucide-react";
import type { Pokemon } from "@/features/pokemon/pool";
import { ALL_TYPES } from "@/features/engine/typeChart";
import { teamCoverage, teamWeaknesses } from "@/features/engine/coverage";
import { TYPE_COLORS } from "@/features/pokemon/types";
import { playRetroSelectSound } from "@/features/audio/sound-effects";

function typeStatus(label: string, covered: boolean, weakness: boolean) {
  const coverage = covered
    ? "coberto ofensivamente (ataque ≥ 2x)"
    : "não coberto";
  const weaknessText = weakness ? " Fraqueza crítica." : "";
  return `${label}: ${coverage}.${weaknessText}`;
}

const coverageRowClass = "flex w-full items-center gap-2 px-2 py-1.5";

// Reserva, só no desktop, a mesma altura da barra de cobertura.
export function TeamCoverageSpacer() {
  return (
    <div aria-hidden className="hidden border-t-2 border-transparent lg:block">
      <div className={`invisible ${coverageRowClass}`}>
        <span className="inline-flex items-center gap-1 border px-1.5 py-0.5 text-[0.5rem] retro">
          <ShieldAlert className="size-2.5" />
          1 FRAQUEZA
        </span>
        <ChevronDown className="size-3.5" />
      </div>
    </div>
  );
}

export function TeamCoveragePanel({ team }: { team: readonly Pokemon[] }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const coverage = useMemo(() => teamCoverage(team), [team]);
  const weaknesses = useMemo(() => new Set(teamWeaknesses(team)), [team]);

  const coveredCount = coverage.covered.size;
  const weaknessCount = weaknesses.size;

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div data-tour="coverage" className="relative border-2 border-foreground bg-card text-card-foreground shadow-sm">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          playRetroSelectSound();
          setOpen((current) => !current);
        }}
        className={`${coverageRowClass} cursor-pointer flex-wrap text-left hover:bg-muted/60`}
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <Swords className="size-3 shrink-0 text-blue-500" />
          <span className="truncate text-[0.5rem] retro font-bold text-foreground sm:text-[0.5625rem]">
            COBERTURA
          </span>
        </span>
        <span className="flex min-w-0 flex-wrap items-center justify-end gap-1 text-[0.5rem] retro">
          <span className="border border-blue-600/40 bg-blue-600/15 px-1.5 py-0.5 font-bold text-blue-700 dark:text-blue-300">
            {coveredCount}/18
          </span>
          {weaknessCount > 0 ? (
            <span className="flex items-center gap-1 border border-red-600/40 bg-red-600/15 px-1.5 py-0.5 font-bold text-red-700 dark:text-red-300">
              <ShieldAlert className="size-2.5 text-red-500" />
              {weaknessCount} {weaknessCount === 1 ? "FRAQ." : "FRAQ."}
            </span>
          ) : (
            <span className="border border-emerald-600/40 bg-emerald-600/15 px-1.5 py-0.5 font-bold text-emerald-700 dark:text-emerald-300">
              0 FRAQ.
            </span>
          )}
          <ChevronDown
            className={`size-3.5 text-foreground transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden
          />
        </span>
      </button>

      {open && (
        <div
          id={panelId}
          role="region"
          aria-label="Cobertura e fraquezas do time"
          className="absolute right-0 bottom-full z-30 mb-1.5 max-h-52 w-[min(24rem,85vw)] overflow-y-auto border-2 border-foreground bg-card p-2.5 text-card-foreground shadow-2xl"
        >
          {team.length === 0 ? (
            <p className="py-2 text-center text-[0.5625rem] retro text-muted-foreground">
              Adicione Pokémon ao time para calcular cobertura e fraquezas.
            </p>
          ) : (
            <>
              <ul className="flex flex-wrap gap-1">
                {ALL_TYPES.map((type) => {
                  const isCovered = coverage.covered.has(type);
                  const isWeakness = weaknesses.has(type);
                  const typeInfo = TYPE_COLORS[type] ?? {
                    bg: "bg-muted",
                    text: "text-foreground",
                    border: "border-border",
                    label: type,
                  };
                  const status = typeStatus(typeInfo.label, isCovered, isWeakness);

                  return (
                    <li key={type}>
                      <span
                        title={status}
                        aria-label={status}
                        className={`inline-flex items-center gap-1 border px-1 py-0.5 text-[0.4375rem] leading-none! retro uppercase whitespace-nowrap sm:text-[0.5rem] ${
                          isCovered
                            ? `${typeInfo.bg} ${typeInfo.text} border-black/30 font-bold shadow-xs`
                            : "border-border/70 bg-background/80 text-muted-foreground opacity-70"
                        } ${isWeakness ? "ring-2 ring-red-500" : ""}`}
                      >
                        {typeInfo.label}
                        {isWeakness && (
                          <span className="bg-red-600 px-0.5 text-[0.4375rem] leading-none font-black text-white">
                            !
                          </span>
                        )}
                        <span aria-hidden className="leading-none">
                          {isCovered ? "✓" : "✕"}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-1.5 flex items-center justify-between gap-2 px-0.5 text-[0.4375rem] retro text-muted-foreground sm:text-[0.5rem]">
                <span>✓ Cobertura (ataque ≥ 2x)</span>
                <span className="font-bold text-red-500">! Fraqueza crítica</span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
