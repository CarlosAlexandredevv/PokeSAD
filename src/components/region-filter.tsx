"use client";

import { REGIONS, type RegionId } from "@/features/pokemon/generations";
import { playRetroSelectSound } from "@/features/audio/sound-effects";

type RegionFilterProps = {
  selected: readonly RegionId[];
  onChange: (next: RegionId[]) => void;
};

const chip =
  "min-h-8 px-2.5 py-1 border-2 cursor-pointer whitespace-nowrap shrink-0";

export function RegionFilter({ selected, onChange }: RegionFilterProps) {
  function toggle(id: RegionId) {
    playRetroSelectSound();
    onChange(
      selected.includes(id)
        ? selected.filter((region) => region !== id)
        : [...selected, id],
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 text-[0.5rem] sm:text-[0.5625rem] retro">
      <span className="mr-0.5 shrink-0 font-bold text-foreground">Região</span>
      <button
        type="button"
        aria-pressed={selected.length === 0}
        onClick={() => {
          playRetroSelectSound();
          onChange([]);
        }}
        className={`${chip} ${
          selected.length === 0
            ? "bg-foreground text-background border-foreground font-bold"
            : "bg-muted/60 text-foreground border-border hover:border-foreground"
        }`}
      >
        Todas
      </button>
      {REGIONS.map((region) => {
        const active = selected.includes(region.id);
        return (
          <button
            key={region.id}
            type="button"
            aria-pressed={active}
            title={`Geração ${region.gen} · ${region.label}`}
            onClick={() => toggle(region.id)}
            className={`${chip} ${
              active
                ? "bg-foreground text-background border-foreground font-bold"
                : "bg-muted/60 text-foreground border-border hover:border-foreground"
            }`}
          >
            {region.label}
          </button>
        );
      })}
    </div>
  );
}
