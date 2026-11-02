"use client";

import { useMemo, useState } from "react";
import Image from "@/components/accessible-image";
import { ArrowLeft, Search, X, Check, Archive } from "lucide-react";
import { type Pokemon, POKEMON_POOL } from "@/features/pokemon/pool";
import { TYPE_COLORS } from "@/features/pokemon/types";
import { MobilePokemonFilters } from "@/components/mobile/mobile-pokemon-filters";
import { usePokemonFilter, DEFAULT_POKEMON_PAGE_SIZE } from "@/features/pokemon/use-pokemon-filter";
import { playRetroSelectSound } from "@/features/audio/sound-effects";

export type MobileSearchScreenProps = {
  title: string;
  subtitle?: string;
  onSelect: (pokemon: Pokemon) => void;
  onBack: () => void;
  blockedIds?: readonly number[];
  boxIds?: readonly number[];
};

export function MobileSearchScreen({
  title,
  subtitle = "Nome ou número da Pokédex",
  onSelect,
  onBack,
  blockedIds = [],
  boxIds = [],
}: MobileSearchScreenProps) {
  const [onlyBox, setOnlyBox] = useState(false);
  const blockedSet = useMemo(() => new Set(blockedIds), [blockedIds]);
  const boxSet = useMemo(() => new Set(boxIds), [boxIds]);

  const candidatePool = useMemo(() => {
    if (!onlyBox) return POKEMON_POOL;
    return POKEMON_POOL.filter((p) => boxSet.has(p.id));
  }, [onlyBox, boxSet]);

  const {
    query,
    setQuery,
    selectedType,
    setSelectedType,
    regions,
    setRegions,
    shown,
    filtered,
    loadMore,
  } = usePokemonFilter({
    pool: candidatePool,
    isOpen: true,
    pageSize: DEFAULT_POKEMON_PAGE_SIZE,
  });


  return (
    <div className="flex h-full min-h-0 flex-col bg-background animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="sticky top-0 z-20 flex shrink-0 items-center justify-between border-b border-border bg-card/95 px-4 py-3 backdrop-blur-md">
        <button
          type="button"
          onClick={() => {
            playRetroSelectSound();
            onBack();
          }}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted active:scale-95 transition-all cursor-pointer"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Voltar</span>
        </button>
        <div className="text-right">
          <p className="text-[0.625rem] font-semibold tracking-wider text-muted-foreground uppercase">
            {title}
          </p>
          <p className="text-xs font-medium text-foreground tabular-nums">
            {filtered.length} encontrados
          </p>
        </div>
      </div>

      {/* Search Input Bar */}
      <div className="flex shrink-0 flex-col gap-2.5 border-b border-border bg-card p-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            Quem entra no time?
          </h2>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>

        <div className="relative flex items-center">
          <Search className="absolute left-3.5 size-4 text-muted-foreground pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            aria-label="Buscar Pokémon por nome ou número"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nome ou número..."
            className="h-12 w-full rounded-xl border border-border bg-background pl-10 pr-10 text-sm font-medium text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-3 flex size-6 cursor-pointer items-center justify-center rounded-full bg-muted text-muted-foreground hover:text-foreground"
              aria-label="Limpar busca"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {/* Quick Filter Bar: Box Toggle + Region Filter */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setOnlyBox((prev) => !prev)}
            aria-pressed={onlyBox}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer transition-all ${
              onlyBox
                ? "border-primary bg-primary text-primary-foreground font-semibold shadow-xs"
                : "border-border bg-background text-muted-foreground hover:bg-muted"
            }`}
          >
            <Archive className="size-3.5" aria-hidden="true" />
            <span>Da minha Box ({boxIds.length})</span>
          </button>


        </div>

        <MobilePokemonFilters regions={regions} onRegionsChange={setRegions} selectedType={selectedType} onTypeChange={setSelectedType} />
      </div>

      {/* Pokemon Grid (3 columns, responsive touch cards) */}
      <div
        onScroll={loadMore}
        className="flex-1 overflow-y-auto p-3 pb-24"
      >
        {shown.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 text-center text-muted-foreground">
            <p className="text-sm font-semibold">Nenhum Pokémon encontrado</p>
            <p className="text-xs text-muted-foreground mt-1">Tente ajustar os termos de busca ou filtros.</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
            {shown.map((pokemon) => {
              const isBlocked = blockedSet.has(pokemon.id);
              const isFromBox = boxSet.has(pokemon.id);

              return (
                <button
                  key={pokemon.id}
                  type="button"
                  disabled={isBlocked}
                  onClick={() => {
                    playRetroSelectSound();
                    onSelect(pokemon);
                  }}
                  className={`group relative flex min-h-[120px] flex-col items-center justify-center rounded-2xl border p-2 text-center transition-all cursor-pointer ${
                    isBlocked
                      ? "border-dashed border-border/50 bg-muted/20 opacity-45 cursor-not-allowed"
                      : "border-border bg-card hover:border-primary/50 hover:bg-primary/5 hover:shadow-md active:scale-95"
                  }`}
                  aria-label={
                    isBlocked
                      ? `${pokemon.name} já está no time`
                      : `Escolher ${pokemon.name}`
                  }
                >
                  {isFromBox && (
                    <span
                      title="Presente na Box"
                      className="absolute top-1.5 left-1.5 flex size-4 items-center justify-center rounded-full bg-emerald-600 text-white text-[0.5rem] font-bold"
                    >
                      B
                    </span>
                  )}

                  <span className="text-[0.625rem] font-mono tabular-nums text-muted-foreground absolute top-1.5 right-2">
                    #{String(pokemon.id).padStart(3, "0")}
                  </span>

                  <div className="flex size-14 items-center justify-center">
                    <Image
                      src={pokemon.sprite}
                      alt=""
                      width={56}
                      height={56}
                      unoptimized
                      className="pixelated size-14 object-contain transition-transform group-hover:scale-110"
                    />
                  </div>

                  <span className="mt-1 line-clamp-1 text-xs font-bold capitalize text-foreground">
                    {pokemon.name}
                  </span>

                  <div className="mt-1 flex items-center justify-center gap-1 flex-wrap">
                    {pokemon.types.map((type) => {
                      const color = TYPE_COLORS[type.toLowerCase()];
                      return (
                        <span
                          key={type}
                          className="rounded px-1.5 py-0.2 text-[0.5625rem] font-semibold capitalize text-muted-foreground bg-muted"
                        >
                          {color?.label ?? type}
                        </span>
                      );
                    })}
                  </div>

                  {isBlocked && (
                    <span className="mt-1.5 inline-flex items-center gap-0.5 rounded bg-muted px-1.5 py-0.5 text-[0.5625rem] font-semibold text-muted-foreground">
                      <Check className="size-2.5" /> No time
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
