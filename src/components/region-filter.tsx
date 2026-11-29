"use client";

import { REGIONS, type RegionId } from "@/features/pokemon/generations";
import { playRetroSelectSound } from "@/features/audio/sound-effects";
import { FilterCarousel } from "@/components/filter-carousel";
import { cn } from "@/lib/utils";

type RegionFilterProps = {
  selected: readonly RegionId[];
  onChange: (next: RegionId[]) => void;
  surface?: "cream" | "night";
  className?: string;
};

export function RegionFilter({
  selected,
  onChange,
  surface = "cream",
  className,
}: RegionFilterProps) {
  function toggle(id: RegionId) {
    playRetroSelectSound();
    onChange(
      selected.includes(id)
        ? selected.filter((region) => region !== id)
        : [...selected, id],
    );
  }

  const inactiveChip =
    surface === "night"
      ? "border-v3-cream/25 bg-v3-night text-v3-cream hover:border-v3-cream"
      : "border-v3-ink bg-white text-v3-ink hover:bg-v3-cream-2";

  const labelTone =
    surface === "night" ? "text-v3-cream/75" : "text-v3-ink-2";

  const arrow =
    surface === "night"
      ? "border-v3-cream/25 bg-v3-night text-v3-cream hover:border-v3-cream"
      : "border-v3-ink bg-white text-v3-ink hover:bg-v3-cream-2";

  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <span
        className={cn(
          "v3-font-pixel shrink-0 text-[0.75rem] font-bold tracking-[0.08em] uppercase",
          labelTone,
        )}
      >
        REGIÃO
      </span>
      <FilterCarousel label="região" arrowClassName={arrow}>
      <button
        type="button"
        aria-pressed={selected.length === 0}
        onClick={() => {
          playRetroSelectSound();
          onChange([]);
        }}
        className={cn(
          "v3-font-pixel min-h-11 shrink-0 snap-start cursor-pointer rounded-none border-2 px-2.5 py-1 text-[0.75rem] font-bold tracking-[0.06em] uppercase whitespace-nowrap transition-colors",
          selected.length === 0
            ? "border-v3-ink bg-v3-gold text-v3-ink"
            : inactiveChip,
        )}
      >
        TODAS
      </button>
      {REGIONS.map((region) => {
        const active = selected.includes(region.id);
        return (
          <button
            key={region.id}
            type="button"
            aria-pressed={active}
            onClick={() => toggle(region.id)}
            className={cn(
              "v3-font-pixel min-h-11 shrink-0 snap-start cursor-pointer rounded-none border-2 px-2.5 py-1 text-[0.75rem] font-bold tracking-[0.06em] uppercase whitespace-nowrap transition-colors",
              active
                ? "border-v3-ink bg-v3-gold text-v3-ink"
                : inactiveChip,
            )}
          >
            {region.gen} {region.label}
          </button>
        );
      })}
      </FilterCarousel>
    </div>
  );
}
