import * as React from "react";
import { TYPE_COLORS } from "@/features/pokemon/types";
import { cn } from "@/lib/utils";

export interface TypeChipProps {
  type: string;
  className?: string;
}

/**
 * Selo de tipo Pokémon do Design System 8-bit v3.
 * Moldura de 2px (#0A0A1C), raio zero e tipografia Pixelify Sans em caixa alta.
 */
export function TypeChip({ type, className }: TypeChipProps) {
  const normalized = type.toLowerCase();
  const cfg = TYPE_COLORS[normalized] ?? {
    bg: "bg-v3-ink-2",
    text: "text-white",
    border: "border-v3-ink",
    label: type,
  };

  return (
    <span
      data-slot="type-chip"
      className={cn(
        "v3-font-pixel inline-flex max-w-full items-center justify-center rounded-none border-2 border-v3-ink px-2 py-0.5 text-center text-[0.75rem] leading-tight font-bold tracking-[0.06em] uppercase [overflow-wrap:anywhere]",
        cfg.bg,
        cfg.text,
        className,
      )}
    >
      {cfg.label}
    </span>
  );
}
