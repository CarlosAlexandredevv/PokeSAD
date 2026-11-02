"use client";

import { useMemo, useState } from "react";
import Image from "@/components/accessible-image";
import { Search, X, Archive, Plus, Trash2 } from "lucide-react";
import { POKEMON_POOL, type Pokemon } from "@/features/pokemon/pool";
import { TYPE_COLORS } from "@/features/pokemon/types";
import { MobilePokemonFilters } from "@/components/mobile/mobile-pokemon-filters";
import { usePokemonFilter, DEFAULT_POKEMON_PAGE_SIZE } from "@/features/pokemon/use-pokemon-filter";
import { playRetroConfirmSound, playRetroSelectSound } from "@/features/audio/sound-effects";

export type MobileBoxScreenProps = {
  boxIds: readonly number[];
  onToggleBox: (pokemonId: number) => void;
  onAddToTeam?: (pokemon: Pokemon) => void;
  allyTeamIds?: readonly number[];
};

export function MobileBoxScreen({
  boxIds,
  onToggleBox,
  onAddToTeam,
  allyTeamIds = [],
}: MobileBoxScreenProps) {
  const [viewScope, setViewScope] = useState<"box" | "all">("box");
  const boxSet = useMemo(() => new Set(boxIds), [boxIds]);
  const teamSet = useMemo(() => new Set(allyTeamIds), [allyTeamIds]);

  const pool = useMemo(() => {
    if (viewScope === "box") {
      return POKEMON_POOL.filter((p) => boxSet.has(p.id));
    }
    return POKEMON_POOL;
  }, [viewScope, boxSet]);

  const {
    query,
    setQuery,
    selectedType,
    setSelectedType,
    regions,
    setRegions,
    shown,
    loadMore,
  } = usePokemonFilter({
    pool,
    isOpen: true,
    pageSize: DEFAULT_POKEMON_PAGE_SIZE,
  });


  return (
    <div className="flex h-full min-h-0 flex-col bg-background animate-in fade-in duration-200">
      {/* Header */}
      <div className="sticky top-0 z-20 flex shrink-0 flex-col gap-2 border-b border-border bg-card/95 p-4 backdrop-blur-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Archive className="size-4" />
            </div>
            <div>
              <span className="text-[0.625rem] font-semibold tracking-wider text-muted-foreground uppercase">
                PC DE BILL
              </span>
              <h2 className="text-lg font-bold tracking-tight text-foreground">
                Seus Pokémon
              </h2>
            </div>
          </div>
          <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary tabular-nums">
            {boxIds.length} na Box
          </span>
        </div>

        {/* Scope Selector: Na Box vs Adicionar da Pokédex */}
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted/60 p-1">
          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              setViewScope("box");
            }}
            className={`min-h-[40px] rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              viewScope === "box"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Guardados ({boxIds.length})
          </button>
          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              setViewScope("all");
            }}
            className={`min-h-[40px] rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              viewScope === "all"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Adicionar da Pokédex
          </button>
        </div>

        {/* Search Input */}
        <div className="relative flex items-center">
          <Search className="absolute left-3.5 size-4 text-muted-foreground pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            aria-label="Buscar Pokémon na Box ou na Pokédex"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={viewScope === "box" ? "Buscar nos Pokémon da Box..." : "Buscar na Pokédex para guardar..."}
            className="h-11 w-full rounded-xl border border-border bg-background pl-10 pr-10 text-xs font-medium text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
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

        <MobilePokemonFilters regions={regions} onRegionsChange={setRegions} selectedType={selectedType} onTypeChange={setSelectedType} />
      </div>

      {/* Box Grid */}
      <div
        onScroll={loadMore}
        className="min-h-0 flex-1 overflow-y-auto p-4 pb-28"
      >
        {shown.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 text-center text-muted-foreground">
            {viewScope === "box" && boxIds.length === 0 ? (
              <>
                <Archive className="size-8 text-muted-foreground/50 mb-2" />
                <p className="text-sm font-semibold text-foreground">Sua Box está vazia</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                  Toque em &quot;Adicionar da Pokédex&quot; acima para guardar seus Pokémon favoritos aqui.
                </p>
              </>
            ) : (
              <p className="text-sm font-semibold">Nenhum Pokémon encontrado com esses filtros.</p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {shown.map((pokemon) => {
              const inBox = boxSet.has(pokemon.id);
              const inTeam = teamSet.has(pokemon.id);

              return (
                <div
                  key={pokemon.id}
                  className={`flex flex-col justify-between rounded-2xl border p-3 transition-all ${
                    inBox
                      ? "border-primary/40 bg-card shadow-xs"
                      : "border-border bg-card/60"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <span className="text-[0.625rem] font-mono tabular-nums text-muted-foreground">
                      #{String(pokemon.id).padStart(3, "0")}
                    </span>
                    {inTeam && (
                      <span className="rounded bg-blue-500/10 px-1.5 py-0.5 text-[0.5625rem] font-bold text-blue-600 dark:text-blue-400">
                        No Time
                      </span>
                    )}
                  </div>

                  <div className="my-2 flex flex-col items-center">
                    <Image
                      src={pokemon.sprite}
                      alt=""
                      width={64}
                      height={64}
                      unoptimized
                      className="pixelated size-16 object-contain"
                    />
                    <span className="mt-1 font-bold text-sm capitalize text-foreground">
                      {pokemon.name}
                    </span>
                    <div className="mt-1 flex items-center gap-1">
                      {pokemon.types.map((type) => (
                        <span
                          key={type}
                          className="rounded px-1.5 py-0.2 text-[0.5625rem] font-medium capitalize bg-muted text-muted-foreground"
                        >
                          {TYPE_COLORS[type.toLowerCase()]?.label ?? type}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Actions for this Pokemon */}
                  <div className="mt-2 flex flex-col gap-1.5 pt-2 border-t border-border/50">
                    <button
                      type="button"
                      onClick={() => {
                        playRetroSelectSound();
                        onToggleBox(pokemon.id);
                      }}
                      className={`inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                        inBox
                          ? "border border-red-500/30 text-red-600 hover:bg-red-500/10 dark:text-red-400"
                          : "bg-primary text-primary-foreground hover:bg-primary/90"
                      }`}
                    >
                      {inBox ? (
                        <>
                          <Trash2 className="size-3.5" />
                          <span>Tirar da Box</span>
                        </>
                      ) : (
                        <>
                          <Plus className="size-3.5" />
                          <span>Guardar na Box</span>
                        </>
                      )}
                    </button>

                    {onAddToTeam && !inTeam && (
                      <button
                        type="button"
                        onClick={() => {
                          playRetroConfirmSound();
                          onAddToTeam(pokemon);
                        }}
                        className="inline-flex min-h-[32px] w-full items-center justify-center gap-1 rounded-lg border border-border bg-muted/40 text-[0.6875rem] font-medium text-foreground hover:bg-muted active:scale-95 transition-all cursor-pointer"
                      >
                        <Plus className="size-3" />
                        <span>Pôr no meu time</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
