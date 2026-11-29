"use client";

import { Filter } from "lucide-react";
import { FilterCarousel } from "@/components/filter-carousel";
import { REGIONS, type RegionId } from "@/features/pokemon/generations";
import { TYPE_COLORS } from "@/features/pokemon/types";

type MobilePokemonFiltersProps = {
  regions: readonly RegionId[];
  onRegionsChange: (regions: RegionId[]) => void;
  selectedType: string | null;
  onTypeChange: (type: string | null) => void;
  withoutEvolutions: boolean;
  onWithoutEvolutionsChange: (next: boolean) => void;
};

/** Filtros secundários recolhidos por padrão para preservar a área dos resultados. */
export function MobilePokemonFilters({
  regions,
  onRegionsChange,
  selectedType,
  onTypeChange,
  withoutEvolutions,
  onWithoutEvolutionsChange,
}: MobilePokemonFiltersProps) {
  const count = regions.length + (selectedType ? 1 : 0) + (withoutEvolutions ? 1 : 0);
  return (
    <details className="min-w-0 rounded-none border-2 border-v3-ink bg-v3-night text-v3-cream">
      <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-3 py-2 text-[0.875rem] [&::-webkit-details-marker]:hidden">
        <span className="v3-font-pixel inline-flex items-center gap-2 font-bold uppercase">
          <Filter className="size-4 text-v3-gold" aria-hidden="true" />
          Filtros{count > 0 ? ` (${count})` : ""}
        </span>
        <span className="v3-caption text-[0.75rem] text-v3-cream/80">
          {regions.length ? `${regions.length} região(ões)` : "Todas as regiões"}
          {selectedType ? ` · ${TYPE_COLORS[selectedType]?.label ?? selectedType}` : ""}
          {withoutEvolutions ? " · sem evoluções" : ""}
        </span>
      </summary>
      <div className="max-h-[35dvh] overflow-y-auto overscroll-contain border-t-2 border-v3-ink bg-v3-cream p-3 text-v3-ink">
        <label className="v3-font-pixel flex flex-col gap-1.5 text-[0.8125rem] font-bold uppercase text-v3-ink">
          Tipo de Pokémon
          <select
            value={selectedType ?? ""}
            onChange={(event) => onTypeChange(event.target.value || null)}
            className="v3-font-mono min-h-11 w-full rounded-none border-2 border-v3-ink bg-white px-3 text-[0.875rem] text-v3-ink"
          >
            <option value="">Todos os tipos</option>
            {Object.entries(TYPE_COLORS).map(([type, info]) => (
              <option key={type} value={type}>
                {info.label}
              </option>
            ))}
          </select>
        </label>
        <label className="v3-font-mono mt-4 flex min-h-11 cursor-pointer items-center gap-2 text-[0.8125rem] text-v3-ink">
          <input
            type="checkbox"
            checked={withoutEvolutions}
            onChange={() => onWithoutEvolutionsChange(!withoutEvolutions)}
            className="size-4 shrink-0 accent-v3-blue"
          />
          Sem evoluções
          <span className="text-v3-ink-2">· primeira forma</span>
        </label>
        <fieldset className="mt-4 min-w-0">
          <legend className="v3-font-pixel text-[0.8125rem] font-bold uppercase text-v3-ink">
            Regiões
          </legend>
          <p className="v3-caption mt-1 text-[0.75rem] text-v3-ink-2">
            Nenhuma marcada inclui todas as regiões.
          </p>
          <FilterCarousel
            label="regiões"
            className="mt-2"
            arrowClassName="border-v3-ink bg-white text-v3-ink hover:bg-v3-cream-2"
          >
            {REGIONS.map((region) => (
              <label
                key={region.id}
                className="v3-font-mono flex min-h-11 shrink-0 snap-start cursor-pointer items-center gap-2 px-1 text-[0.8125rem] whitespace-nowrap text-v3-ink"
              >
                <input
                  type="checkbox"
                  checked={regions.includes(region.id)}
                  onChange={() =>
                    onRegionsChange(
                      regions.includes(region.id)
                        ? regions.filter((id) => id !== region.id)
                        : [...regions, region.id],
                    )
                  }
                  className="size-4 shrink-0 accent-v3-blue"
                />
                <span>{region.label}</span>
              </label>
            ))}
          </FilterCarousel>
        </fieldset>
        {count > 0 && (
          <button
            type="button"
            onClick={() => {
              onRegionsChange([]);
              onTypeChange(null);
              onWithoutEvolutionsChange(false);
            }}
            className="v3-font-pixel mt-3 min-h-11 w-full cursor-pointer rounded-none border-2 border-v3-ink bg-white px-3 text-[0.8125rem] font-bold uppercase text-v3-ink hover:bg-v3-cream-2"
          >
            Limpar filtros
          </button>
        )}
      </div>
    </details>
  );
}
