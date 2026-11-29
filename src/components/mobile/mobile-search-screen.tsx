"use client";

import { useMemo, useState } from "react";
import Image from "@/components/accessible-image";
import { ArrowLeft, Search, X, Archive } from "lucide-react";
import { type Pokemon, POKEMON_POOL } from "@/features/pokemon/pool";
import { TypeChip } from "@/components/ui/8bit/type-chip";
import { Button } from "@/components/ui/8bit/button";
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
    withoutEvolutions,
    setWithoutEvolutions,
    shown,
    filtered,
    loadMore,
  } = usePokemonFilter({
    pool: candidatePool,
    isOpen: true,
    pageSize: DEFAULT_POKEMON_PAGE_SIZE,
  });

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden text-v3-cream">
      {/* Header fixo */}
      <div className="z-20 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-4 border-v3-ink bg-v3-night p-[min(0.875rem,3vw)]">
        <Button type="button" v3Tone="cream" size="sm" onClick={onBack}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>VOLTAR</span>
        </Button>
        <div className="min-w-0 text-right">
          <p className="v3-font-pixel text-[0.75rem] font-bold uppercase text-v3-gold [overflow-wrap:anywhere]">
            {title}
          </p>
          <p className="v3-font-mono text-[0.75rem] tabular-nums text-v3-cream/85">
            {filtered.length} encontrados
          </p>
        </div>
      </div>

      {/* Área rolável única: busca + filtros + resultados (acessível até 200%) */}
      <div onScroll={loadMore} className="min-h-0 flex-1 overflow-x-clip overflow-y-auto">
        <div className="flex flex-col gap-2.5 border-b-4 border-v3-ink bg-v3-night-2 p-4">
          <div>
            <h2 className="v3-title-panel text-[min(1rem,5.5vw)] text-v3-cream">
              Quem entra no time?
            </h2>
            <p className="v3-caption mt-0.5 text-v3-cream/80">{subtitle}</p>
          </div>

          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 size-4 text-v3-cream/60" aria-hidden="true" />
            <input
              type="search"
              aria-label="Buscar Pokémon por nome ou número"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nome ou número..."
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

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playRetroSelectSound();
                setOnlyBox((prev) => !prev);
              }}
              aria-pressed={onlyBox}
              className={`v3-font-pixel inline-flex min-h-10 max-w-full cursor-pointer items-center gap-1.5 rounded-none border-2 px-3 py-1.5 text-[0.75rem] font-bold uppercase ${
                onlyBox
                  ? "border-v3-ink bg-v3-gold text-v3-ink"
                  : "border-v3-cream/30 bg-v3-night text-v3-cream"
              }`}
            >
              <Archive className="size-4 shrink-0" aria-hidden="true" />
              <span>Da minha Box ({boxIds.length})</span>
            </button>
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

        {/* Grade de resultados */}
        <div className="p-3 pb-20">
          {shown.length === 0 ? (
            <div className="rounded-none border-4 border-v3-ink bg-v3-cream p-6 text-center text-v3-ink">
              <p className="v3-font-pixel text-[1rem] font-bold uppercase">
                Nenhum Pokémon encontrado
              </p>
              <p className="v3-caption mt-1 text-v3-ink-2">
                Tente ajustar os termos de busca ou filtros.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-2.5">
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
                    className={`relative flex min-h-[8.5rem] cursor-pointer flex-col items-center justify-between rounded-none border-2 p-2.5 text-center transition-colors ${
                      isBlocked
                        ? "cursor-not-allowed border-dashed border-v3-cream/30 bg-v3-night-2/60 text-v3-cream/55"
                        : isFromBox
                          ? "border-v3-blue bg-v3-blue-soft/95 text-v3-ink hover:bg-v3-blue-soft"
                          : "border-v3-ink bg-v3-cream text-v3-ink hover:bg-white"
                    }`}
                    aria-label={
                      isBlocked
                        ? `${pokemon.name} já está no time`
                        : `Escolher ${pokemon.name}`
                    }
                  >
                    <div className="flex w-full flex-wrap items-center justify-between gap-1">
                      <span className="v3-font-mono text-[0.75rem] font-semibold opacity-75">
                        #{String(pokemon.id).padStart(3, "0")}
                      </span>
                      {isBlocked ? (
                        <span className="v3-font-pixel rounded-none border border-v3-ink bg-v3-ink px-1.5 py-0.5 text-[0.75rem] font-bold uppercase text-v3-cream">
                          NO TIME
                        </span>
                      ) : isFromBox ? (
                        <span className="v3-font-pixel rounded-none border border-v3-ink bg-v3-blue px-1.5 py-0.5 text-[0.75rem] font-bold uppercase text-white">
                          BOX
                        </span>
                      ) : null}
                    </div>

                    <Image
                      src={pokemon.sprite}
                      alt=""
                      width={56}
                      height={56}
                      unoptimized
                      className={`pixelated size-14 object-contain ${isBlocked ? "grayscale opacity-65" : ""}`}
                    />

                    <span className="v3-font-pixel w-full text-[0.9375rem] leading-tight font-bold capitalize [overflow-wrap:anywhere]">
                      {pokemon.name}
                    </span>

                    <div className="mt-1 flex flex-wrap justify-center gap-1">
                      {pokemon.types.map((type) => (
                        <TypeChip key={type} type={type} />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
