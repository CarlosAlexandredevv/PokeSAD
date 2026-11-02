"use client";

import { REGIONS, type RegionId } from "@/features/pokemon/generations";
import { playRetroSelectSound } from "@/features/audio/sound-effects";

type RegionFilterProps = {
  selected: readonly RegionId[];
  onChange: (next: RegionId[]) => void;
};

const chip =
  "min-h-8 px-2 py-1 border-2 cursor-pointer whitespace-nowrap shrink-0 uppercase";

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
    <div className="flex flex-wrap items-center gap-1.5 pb-1 text-[0.5rem] sm:text-[0.5625rem] retro">
      <span className="shrink-0 text-muted-foreground">Região</span>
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
            : "bg-background text-muted-foreground border-border hover:text-foreground"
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
            onClick={() => toggle(region.id)}
            className={`${chip} ${
              active
                ? "bg-foreground text-background border-foreground font-bold"
                : "bg-background text-muted-foreground border-border hover:text-foreground"
            }`}
          >
            {region.gen} {region.label}
          </button>
        );
      })}
    </div>
  );
}
