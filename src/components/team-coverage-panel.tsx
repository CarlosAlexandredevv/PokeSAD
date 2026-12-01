"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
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

export function TeamCoverageSpacer() {
  return <div aria-hidden="true" className="hidden" />;
}

export function TeamCoveragePanel({
  team,
  variant = "bar",
}: {
  team: readonly Pokemon[];
  variant?: "bar" | "matrix";
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const coverage = useMemo(() => teamCoverage(team), [team]);
  const weaknesses = useMemo(() => new Set(teamWeaknesses(team)), [team]);

  const coveredCount = coverage.covered.size;
  const weaknessCount = weaknesses.size;

  useEffect(() => {
    if (!open || variant !== "bar") return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, variant]);

  if (variant === "matrix") {
    return (
      <section
        data-tour="coverage"
        data-slot="v3-panel"
        aria-label="Cobertura de tipos do time"
        className="flex flex-col gap-3 rounded-none border-4 border-v3-ink bg-v3-night-2 p-4 text-v3-cream v3-bevel-night"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="v3-title-panel min-w-0 text-[min(1.125rem,6vw)] text-v3-gold">
            COBERTURA
          </h3>
          <span className="v3-font-mono shrink-0 text-[0.875rem] font-semibold tabular-nums text-v3-cream">
            {coveredCount}/18
          </span>
        </div>

        <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,6.5rem),1fr))] gap-2">
          {ALL_TYPES.map((type) => {
            const isCovered = coverage.covered.has(type);
            const isWeakness = weaknesses.has(type);
            const typeInfo = TYPE_COLORS[type] ?? {
              bg: "bg-v3-ink-2",
              text: "text-white",
              border: "border-v3-ink",
              label: type,
            };
            const status = typeStatus(typeInfo.label, isCovered, isWeakness);

            const tileStyle = isWeakness
              ? "border-v3-red bg-v3-red-soft text-v3-ink"
              : isCovered
                ? "border-v3-blue bg-v3-blue-soft text-v3-ink"
                : "border-v3-cream/15 bg-v3-night text-v3-cream";

            return (
              <li key={type} className="min-w-0">
                <div
                  title={status}
                  aria-label={status}
                  className={`flex min-h-[3.25rem] flex-col justify-between gap-1 rounded-none border-2 px-2.5 py-1.5 ${tileStyle}`}
                >
                  <span className="v3-font-pixel text-[0.75rem] font-bold tracking-[0.06em] uppercase [overflow-wrap:anywhere]">
                    {typeInfo.label}
                  </span>
                  <div className="v3-font-mono flex flex-wrap items-center gap-1.5 text-[0.75rem] leading-tight font-semibold">
                    {isCovered && (
                      <span className="text-v3-blue">▲ cobre</span>
                    )}
                    {isWeakness && (
                      <span className="text-v3-red">▼ fraco</span>
                    )}
                    {!isCovered && !isWeakness && (
                      <span className="text-v3-cream/45">–</span>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <p className="v3-caption border-t-2 border-v3-cream/15 pt-2 text-[0.75rem] text-v3-cream/80">
          ▲ cobre: causa dano dobrado · ▼ fraco: recebe dano dobrado
        </p>
      </section>
    );
  }

  return (
    <section
      data-tour="coverage"
      aria-label="Cobertura de tipos do time"
      className="overflow-hidden rounded-none border-4 border-v3-ink bg-v3-cream text-v3-ink v3-bevel-cream"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          playRetroSelectSound();
          setOpen((current) => !current);
        }}
        className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors hover:bg-v3-cream-2/60"
      >
        <span className="inline-flex items-center gap-1.5">
          <span className="v3-font-pixel text-[0.875rem] font-bold tracking-[0.08em] uppercase text-v3-ink">
            COBERTURA
          </span>
          <ChevronDown
            aria-hidden="true"
            className={`size-4 text-v3-ink transition-transform ${open ? "rotate-180" : ""}`}
          />
        </span>

        <span className="flex flex-wrap items-center gap-2">
          <span className="v3-font-pixel rounded-none border-2 border-v3-blue bg-v3-blue-soft px-2 py-0.5 text-[0.75rem] font-bold uppercase text-v3-blue">
            {coveredCount}/18 COBERTOS
          </span>

          {weaknessCount > 0 ? (
            <span className="v3-font-pixel rounded-none border-2 border-v3-red bg-v3-red-soft px-2 py-0.5 text-[0.75rem] font-bold uppercase text-v3-red">
              {weaknessCount} {weaknessCount === 1 ? "FRAQUEZA" : "FRAQUEZAS"}
            </span>
          ) : (
            <span className="v3-font-pixel rounded-none border-2 border-v3-green bg-v3-green px-2 py-0.5 text-[0.75rem] font-bold uppercase text-white">
              0 FRAQUEZAS
            </span>
          )}
        </span>
      </button>

      {open && (
        <div
          id={panelId}
          role="region"
          aria-label="Cobertura e fraquezas do time"
          className="max-h-[45dvh] overflow-y-auto border-t-4 border-v3-ink bg-v3-night-2 p-3 text-v3-cream"
        >
          {team.length === 0 ? (
            <p className="v3-caption py-2 text-center text-v3-cream/80">
              Adicione Pokémon ao time para calcular cobertura e fraquezas.
            </p>
          ) : (
            <>
              <ul className="flex flex-wrap gap-1.5">
                {ALL_TYPES.map((type) => {
                  const isCovered = coverage.covered.has(type);
                  const isWeakness = weaknesses.has(type);
                  const typeInfo = TYPE_COLORS[type] ?? {
                    bg: "bg-v3-ink-2",
                    text: "text-white",
                    border: "border-v3-ink",
                    label: type,
                  };
                  const status = typeStatus(typeInfo.label, isCovered, isWeakness);

                  return (
                    <li key={type}>
                      <span
                        title={status}
                        aria-label={status}
                        className={`v3-font-pixel inline-flex items-center gap-1 rounded-none border-2 px-2 py-0.5 text-[0.75rem] font-bold uppercase ${
                          isWeakness
                            ? "border-v3-red bg-v3-red-soft text-v3-ink"
                            : isCovered
                              ? "border-v3-blue bg-v3-blue-soft text-v3-ink"
                              : "border-v3-cream/20 bg-v3-night text-v3-cream/65"
                        }`}
                      >
                        <span>{typeInfo.label}</span>
                        {isCovered && <span className="text-v3-blue">▲</span>}
                        {isWeakness && <span className="text-v3-red">▼</span>}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="v3-caption mt-2 text-[0.75rem] text-v3-cream/80">
                ▲ Cobertura (ataque ≥ 2x) · ▼ Fraqueza crítica
              </p>
            </>
          )}
        </div>
      )}
    </section>
  );
}
