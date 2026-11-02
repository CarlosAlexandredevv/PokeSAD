"use client";

import { Filter } from "lucide-react";
import { REGIONS, type RegionId } from "@/features/pokemon/generations";
import { TYPE_COLORS } from "@/features/pokemon/types";

type MobilePokemonFiltersProps = {
  regions: readonly RegionId[];
  onRegionsChange: (regions: RegionId[]) => void;
  selectedType: string | null;
  onTypeChange: (type: string | null) => void;
};

/** Filtros secundários recolhidos por padrão para preservar a área dos resultados. */
export function MobilePokemonFilters({ regions, onRegionsChange, selectedType, onTypeChange }: MobilePokemonFiltersProps) {
  const count = regions.length + (selectedType ? 1 : 0);
  return (
    <details className="min-w-0 rounded-xl border border-border bg-background">
      <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm text-foreground [&::-webkit-details-marker]:hidden">
        <span className="inline-flex items-center gap-2 font-semibold">
          <Filter className="size-4" aria-hidden="true" />
          Filtros{count > 0 ? ` (${count})` : ""}
        </span>
        <span className="text-xs text-muted-foreground">
          {regions.length ? `${regions.length} região(ões)` : "Todas as regiões"}
          {selectedType ? ` · ${TYPE_COLORS[selectedType]?.label ?? selectedType}` : ""}
        </span>
      </summary>
      <div className="max-h-[35dvh] overflow-y-auto overscroll-contain border-t border-border p-3">
        <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
          Tipo de Pokémon
          <select value={selectedType ?? ""} onChange={(event) => onTypeChange(event.target.value || null)} className="min-h-11 w-full rounded-lg border border-border bg-background px-3 text-base text-foreground">
            <option value="">Todos os tipos</option>
            {Object.entries(TYPE_COLORS).map(([type, info]) => <option key={type} value={type}>{info.label}</option>)}
          </select>
        </label>
        <fieldset className="mt-4 min-w-0">
          <legend className="text-sm font-medium text-foreground">Regiões</legend>
          <p className="mt-1 text-xs text-muted-foreground">Nenhuma marcada inclui todas as regiões.</p>
          <div className="mt-2 grid grid-cols-2 gap-x-3">
            {REGIONS.map((region) => (
              <label key={region.id} className="flex min-h-11 min-w-0 cursor-pointer items-center gap-2 text-sm text-foreground">
                <input type="checkbox" checked={regions.includes(region.id)} onChange={() => onRegionsChange(regions.includes(region.id) ? regions.filter(id => id !== region.id) : [...regions, region.id])} className="size-4 shrink-0 accent-primary" />
                <span className="min-w-0 break-words">{region.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {count > 0 && <button type="button" onClick={() => { onRegionsChange([]); onTypeChange(null); }} className="mt-3 min-h-11 w-full rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground">Limpar filtros</button>}
      </div>
    </details>
  );
}
