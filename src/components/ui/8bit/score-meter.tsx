import * as React from "react";
import { cn } from "@/lib/utils";

export type ScoreMeterTone = "attack" | "defense" | "stats" | "redundancy";

const TONE_FILL_CLASS: Record<ScoreMeterTone, string> = {
  attack: "bg-v3-red",
  defense: "bg-v3-blue",
  stats: "bg-v3-green",
  redundancy: "bg-v3-gold",
};

export interface ScoreMeterProps {
  label: string;
  /** Valor percentual entre 0 e 100. */
  value: number;
  tone: ScoreMeterTone;
  segments?: number;
  className?: string;
}

/**
 * Medidor em blocos segmentados do Design System 8-bit v3.
 * Exibe rótulo em Pixelify Sans, blocos discretos sem gradiente e porcentagem tabular.
 */
export function ScoreMeter({
  label,
  value,
  tone,
  segments = 10,
  className,
}: ScoreMeterProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const filledCount = Math.round((clamped / 100) * segments);
  const fillClass = TONE_FILL_CLASS[tone];

  return (
    <div
      data-slot="score-meter"
      className={cn("flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5", className)}
    >
      <span
        data-slot="score-label"
        className="v3-font-pixel min-w-[4.75rem] shrink-0 text-[0.8125rem] font-bold tracking-[0.08em] uppercase text-v3-ink"
      >
        {label}
      </span>

      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        className="grid min-w-[6rem] flex-1 basis-[7.5rem] grid-cols-10 gap-0.5 border-2 border-v3-ink bg-v3-night-2 p-0.5"
      >
        {Array.from({ length: segments }, (_, index) => {
          const active = index < filledCount;
          return (
            <span
              key={index}
              data-slot={active ? "score-meter-fill" : "score-meter-empty"}
              aria-hidden="true"
              className={cn(
                "h-3 w-full",
                active ? fillClass : "bg-v3-night",
              )}
            />
          );
        })}
      </div>

      <span
        data-slot="score-label"
        className="v3-font-mono min-w-[2.75rem] shrink-0 text-right text-[0.8125rem] font-semibold tabular-nums text-v3-ink"
      >
        {clamped}%
      </span>
    </div>
  );
}
