"use client";

import { useMemo, useState } from "react";
import Image from "@/components/accessible-image";
import { Search, X, Archive, Plus, Trash2 } from "lucide-react";
import { POKEMON_POOL, type Pokemon } from "@/features/pokemon/pool";
import { TypeChip } from "@/components/ui/8bit/type-chip";
import { Button } from "@/components/ui/8bit/button";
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
    withoutEvolutions,
    setWithoutEvolutions,
    shown,
    loadMore,
  } = usePokemonFilter({
    pool,
    isOpen: true,
    pageSize: DEFAULT_POKEMON_PAGE_SIZE,
  });

  return (
    <div
      onScroll={loadMore}
      className="flex min-h-0 flex-1 flex-col overflow-x-clip overflow-y-auto text-v3-cream"
    >
      {/* Header e filtros (rola junto para não travar a tela em 200%) */}
      <div className="flex shrink-0 flex-col gap-2.5 border-b-4 border-v3-ink bg-v3-night-2 p-[min(1rem,3.5vw)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="size-3.5 shrink-0 border-2 border-v3-ink bg-v3-green" aria-hidden="true" />
            <div className="min-w-0">
              <span className="v3-font-pixel text-[0.75rem] font-bold uppercase text-v3-gold">
                PC DE BILL
              </span>
              <h2 className="v3-title-panel text-[min(1rem,5.5vw)] text-v3-cream">POKÉ PC</h2>
            </div>
          </div>
          <span className="v3-font-pixel shrink-0 rounded-none border-2 border-v3-ink bg-v3-gold px-2.5 py-1 text-[0.75rem] font-bold uppercase text-v3-ink">
            BOX {boxIds.length}
          </span>
        </div>

        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-[2px] rounded-none border-2 border-v3-ink bg-v3-ink">
          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              setViewScope("box");
            }}
            className={`v3-font-pixel min-h-10 cursor-pointer px-2 py-1.5 text-center text-[0.8125rem] font-bold uppercase ${
              viewScope === "box"
                ? "bg-v3-blue text-white"
                : "bg-v3-cream text-v3-ink"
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
            className={`v3-font-pixel min-h-10 cursor-pointer px-2 py-1.5 text-center text-[0.8125rem] font-bold uppercase ${
              viewScope === "all"
                ? "bg-v3-blue text-white"
                : "bg-v3-cream text-v3-ink"
            }`}
          >
            Pokédex
          </button>
        </div>

        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3 size-4 text-v3-cream/60" aria-hidden="true" />
          <input
            type="search"
            aria-label="Buscar Pokémon na Box ou na Pokédex"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={viewScope === "box" ? "Buscar na Box..." : "Buscar na Pokédex..."}
            className="v3-font-mono min-h-11 w-full rounded-none border-2 border-v3-cream/40 bg-v3-night py-2 pr-10 pl-9 text-[0.875rem] text-v3-cream placeholder:text-v3-cream/55 outline-none focus-visible:border-v3-gold"
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-3 cursor-pointer text-v3-cream/75 hover:text-v3-gold"
              aria-label="Limpar busca"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <MobilePokemonFilters
          regions={regions}
          onRegionsChange={setRegions}
          selectedType={selectedType}
          onTypeChange={setSelectedType}
          withoutEvolutions={withoutEvolutions}
          onWithoutEvolutionsChange={setWithoutEvolutions}
        />
      </div>

      {/* Grade da Box */}
      <div className="flex-1 p-[min(1rem,3.5vw)] pb-20">
        {shown.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-none border-4 border-v3-ink bg-v3-cream p-6 text-center text-v3-ink">
            {viewScope === "box" && boxIds.length === 0 ? (
              <>
                <Archive className="mb-2 size-8 text-v3-blue" />
                <p className="v3-font-pixel text-[1rem] font-bold uppercase">
                  Sua Box está vazia
                </p>
                <p className="v3-caption mt-1 max-w-xs text-v3-ink-2">
                  Toque em &quot;Pokédex&quot; acima para guardar seus Pokémon favoritos.
                </p>
              </>
            ) : (
              <p className="v3-body text-v3-ink-2">
                Nenhum Pokémon encontrado com esses filtros.
              </p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-2.5">
            {shown.map((pokemon) => {
              const inBox = boxSet.has(pokemon.id);
              const inTeam = teamSet.has(pokemon.id);

              return (
                <div
                  key={pokemon.id}
                  className={`flex flex-col justify-between rounded-none border-2 p-2.5 text-v3-ink ${
                    inBox
                      ? "border-v3-blue bg-v3-blue-soft/95"
                      : "border-v3-ink bg-v3-cream"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-1">
                    <span className="v3-font-mono text-[0.75rem] font-semibold tabular-nums text-v3-ink-2">
                      #{String(pokemon.id).padStart(3, "0")}
                    </span>
                    {inTeam && (
                      <span className="v3-font-pixel rounded-none border border-v3-ink bg-v3-ink px-1.5 py-0.5 text-[0.75rem] font-bold uppercase text-v3-cream">
                        NO TIME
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
                      className="pixelated size-14 object-contain"
                    />
                    <span className="v3-font-pixel mt-1 w-full text-center text-[0.9375rem] leading-tight font-bold capitalize text-v3-ink [overflow-wrap:anywhere]">
                      {pokemon.name}
                    </span>
                    <div className="mt-1 flex flex-wrap justify-center gap-1">
                      {pokemon.types.map((type) => (
                        <TypeChip key={type} type={type} />
                      ))}
                    </div>
                  </div>

                  <div className="mt-2 flex flex-col gap-1.5 border-t-2 border-v3-ink/15 pt-2">
                    <Button
                      type="button"
                      v3Tone={inBox ? "red" : "blue"}
                      size="sm"
                      onClick={() => onToggleBox(pokemon.id)}
                      className="w-full"
                    >
                      {inBox ? (
                        <>
                          <Trash2 className="size-3.5" aria-hidden="true" />
                          <span>Tirar</span>
                        </>
                      ) : (
                        <>
                          <Plus className="size-3.5" aria-hidden="true" />
                          <span>Guardar</span>
                        </>
                      )}
                    </Button>

                    {onAddToTeam && !inTeam && (
                      <Button
                        type="button"
                        v3Tone="cream"
                        size="sm"
                        onClick={() => {
                          playRetroConfirmSound();
                          onAddToTeam(pokemon);
                        }}
                        className="w-full"
                      >
                        <Plus className="size-3.5" aria-hidden="true" />
                        <span>Pôr no time</span>
                      </Button>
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
