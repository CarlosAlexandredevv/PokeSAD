"use client";

import { useModalFocus } from "@/hooks/use-modal-focus";
import { useEffect, useState, type MouseEvent } from "react";
import Image from "@/components/accessible-image";
import { Search, X, Check } from "lucide-react";
import { type Pokemon, POKEMON_POOL } from "@/features/pokemon/pool";
import { TYPE_COLORS } from "@/features/pokemon/types";
import { RegionFilter } from "@/components/region-filter";
import { TypeChip } from "@/components/ui/8bit/type-chip";
import { playRetroHopSound, playRetroSelectSound } from "@/features/audio/sound-effects";
import { usePokemonFilter, DEFAULT_POKEMON_PAGE_SIZE } from "@/features/pokemon/use-pokemon-filter";

const PAGE = DEFAULT_POKEMON_PAGE_SIZE;

type PokemonSearchModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (pokemon: Pokemon) => void;
  title: string;
  blockedIds?: number[];
  markedIds?: number[];
  hint?: string;
  countLabel?: string;
  teamColor?: "blue" | "red";
  closeOnSelect?: boolean;
  currentCount?: number;
  maxCount?: number;
};

export function PokemonSearchModal({
  isOpen,
  onClose,
  onSelect,
  title,
  blockedIds = [],
  markedIds = [],
  hint,
  countLabel,
  teamColor = "blue",
  closeOnSelect = true,
  currentCount,
  maxCount = 6,
}: PokemonSearchModalProps) {
  const modalRef = useModalFocus<HTMLDivElement>(isOpen, onClose);
  const [onlyBox, setOnlyBox] = useState(false);
  const {
    query,
    setQuery,
    selectedType,
    setSelectedType,
    regions,
    setRegions,
    withoutEvolutions,
    toggleWithoutEvolutions,
    listRef,
    filtered,
    shown,
    loadMore,
  } = usePokemonFilter({
    isOpen,
    pageSize: PAGE,
    onlyIds: onlyBox && markedIds.length > 0 ? markedIds : undefined,
    extraScope: onlyBox ? "box" : "",
  });

  const isFull = currentCount !== undefined && currentCount >= maxCount && !closeOnSelect;

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.stopPropagation();
        event.preventDefault();
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  function handleBackdropClick(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) {
      onClose();
    }
  }

  if (!isOpen) return null;

  return (
    <div
      onClick={handleBackdropClick}
      className="fixed inset-0 z-50 flex items-end justify-center overflow-hidden bg-v3-ink/80 p-0 sm:items-center sm:p-4"
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-slot="v3-panel"
        onClick={(e) => e.stopPropagation()}
        className="flex h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-none border-4 border-v3-ink bg-v3-cream text-v3-ink sm:h-[88dvh]"
      >
        {/* Header escuro */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b-4 border-v3-ink bg-v3-night px-4 py-3 text-v3-cream">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
            <span
              aria-hidden="true"
              className={`size-3.5 shrink-0 border-2 border-v3-cream/40 ${
                teamColor === "blue" ? "bg-v3-blue" : "bg-v3-red"
              }`}
            />
            <h2 className="v3-title-panel min-w-0 text-[min(1rem,5.5vw)] sm:text-[min(1.125rem,5.5vw)]">
              {title}
            </h2>

            {(countLabel !== undefined || currentCount !== undefined) && (
              <span
                className={`v3-font-pixel shrink-0 rounded-none border-2 border-v3-ink px-2 py-0.5 text-[0.75rem] font-bold uppercase ${
                  isFull ? "bg-v3-green text-white" : "bg-v3-gold text-v3-ink"
                }`}
              >
                {countLabel ?? `${currentCount}/${maxCount}`}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              onClose();
            }}
            className="v3-font-pixel inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-none border-2 border-v3-ink bg-v3-cream px-3 py-1.5 text-[0.8125rem] font-bold uppercase text-v3-ink hover:bg-v3-cream-2"
            title="Fechar busca"
            aria-label="Fechar busca"
          >
            <X className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">FECHAR</span>
          </button>
        </header>

        {isFull && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-4 border-v3-ink bg-v3-green px-4 py-2 text-white">
            <span className="v3-caption flex items-center gap-2 font-semibold">
              <Check className="size-4 shrink-0" />
              <span>Equipe completa ({maxCount}/{maxCount}). Feche para voltar à arena.</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="v3-font-pixel cursor-pointer rounded-none border-2 border-v3-ink bg-v3-gold px-3 py-1 text-[0.75rem] font-bold uppercase text-v3-ink"
            >
              CONCLUIR
            </button>
          </div>
        )}

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {/* Busca sempre acessível no topo */}
          <div className="shrink-0 border-b-2 border-v3-cream-2 bg-v3-cream px-4 py-3">
            <div className="relative flex items-center">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 size-4 text-v3-ink-2"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por nome ou número (ex: 25 ou Pikachu)..."
                autoFocus
                className="v3-font-mono w-full rounded-none border-2 border-v3-ink bg-white py-2 pr-20 pl-9 text-[0.875rem] text-v3-ink placeholder:text-v3-ink-2/70 outline-none focus-visible:border-v3-blue"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="v3-font-pixel absolute right-2 cursor-pointer px-2 py-1 text-[0.75rem] font-bold uppercase text-v3-ink-2 hover:text-v3-ink"
                >
                  LIMPAR
                </button>
              )}
            </div>
          </div>

          {/* Filtros + Grade de resultados na mesma área rolável (acessível até 200%) */}
          <div
            ref={listRef}
            onScroll={loadMore}
            className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4"
          >
            {/* Filtros de tipo */}
            <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b-2 border-v3-cream-2 pb-2.5">
              <button
                type="button"
                onClick={() => {
                  playRetroSelectSound();
                  setSelectedType(null);
                }}
                className={`v3-font-pixel cursor-pointer rounded-none border-2 border-v3-ink px-2.5 py-1 text-[0.75rem] font-bold uppercase ${
                  selectedType === null
                    ? "bg-v3-gold text-v3-ink"
                    : "bg-white text-v3-ink hover:bg-v3-cream-2"
                }`}
              >
                TODOS ({POKEMON_POOL.length})
              </button>

              {markedIds.length > 0 && (
                <button
                  type="button"
                  aria-pressed={onlyBox}
                  onClick={() => {
                    playRetroSelectSound();
                    setOnlyBox((prev) => !prev);
                  }}
                  className={`v3-font-pixel cursor-pointer rounded-none border-2 border-v3-ink px-2.5 py-1 text-[0.75rem] font-bold uppercase ${
                    onlyBox
                      ? "bg-v3-blue text-white"
                      : "bg-white text-v3-ink hover:bg-v3-cream-2"
                  }`}
                >
                  SÓ NA BOX ({markedIds.length})
                </button>
              )}

              <button
                type="button"
                title="Só a primeira forma. Charmander entra; Charmeleon e Charizard saem."
                aria-pressed={withoutEvolutions}
                onClick={() => {
                  playRetroSelectSound();
                  toggleWithoutEvolutions();
                }}
                className={`v3-font-pixel cursor-pointer rounded-none border-2 border-v3-ink px-2.5 py-1 text-[0.75rem] font-bold uppercase ${
                  withoutEvolutions
                    ? "bg-v3-gold text-v3-ink"
                    : "bg-white text-v3-ink hover:bg-v3-cream-2"
                }`}
              >
                SEM EVOLUÇÕES
              </button>

              {Object.entries(TYPE_COLORS).map(([typeKey, cfg]) => (
                <button
                  key={typeKey}
                  type="button"
                  aria-pressed={selectedType === typeKey}
                  onClick={() => {
                    playRetroSelectSound();
                    setSelectedType(selectedType === typeKey ? null : typeKey);
                  }}
                  className={`v3-font-pixel cursor-pointer rounded-none border-2 border-v3-ink px-2 py-1 text-[0.75rem] font-bold uppercase transition-colors ${
                    selectedType === typeKey
                      ? `${cfg.bg} ${cfg.text}`
                      : "bg-white text-v3-ink hover:bg-v3-cream-2"
                  }`}
                >
                  {cfg.label}
                </button>
              ))}
            </div>

            <RegionFilter selected={regions} onChange={setRegions} surface="cream" />

            {hint ? (
              <p className="v3-caption shrink-0 text-[0.75rem] text-v3-ink-2">{hint}</p>
            ) : !closeOnSelect && !isFull ? (
              <p className="v3-caption shrink-0 text-[0.75rem] text-v3-ink-2">
                DICA: clique nos Pokémon para adicionar à equipe. A janela continua aberta até 6 Pokémon.
              </p>
            ) : null}

            {filtered.length === 0 ? (
              <div className="v3-body py-14 text-center text-v3-ink-2">
                Nenhum Pokémon encontrado para a busca.
              </div>
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,10rem),1fr))] gap-2.5">
                {shown.map((pokemon) => {
                  const taken = blockedIds.includes(pokemon.id);
                  const marked = markedIds.includes(pokemon.id);
                  const disabled = taken || isFull;

                  return (
                    <button
                      key={pokemon.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        if (disabled) return;
                        playRetroHopSound();
                        onSelect(pokemon);
                        if (closeOnSelect) onClose();
                      }}
                      className={`group flex cursor-pointer flex-col items-center gap-1.5 rounded-none border-2 p-2.5 text-left transition-colors ${
                        taken
                          ? "cursor-not-allowed border-v3-ink-2/40 bg-v3-cream-2 opacity-65"
                          : isFull
                            ? "cursor-not-allowed border-v3-ink-2/30 bg-white opacity-55"
                            : marked
                              ? "border-v3-blue bg-v3-blue-soft/35 hover:bg-v3-blue-soft/65"
                              : "border-v3-ink bg-white hover:bg-v3-cream-2"
                      }`}
                    >
                      <div className="v3-font-mono flex w-full flex-wrap items-center justify-between gap-1 text-[0.75rem] text-v3-ink-2">
                        <span>#{String(pokemon.id).padStart(3, "0")}</span>
                        <span>BST {pokemon.bst}</span>
                      </div>

                      <div className="flex size-16 items-center justify-center">
                        <Image
                          src={pokemon.sprite}
                          alt={pokemon.name}
                          width={56}
                          height={56}
                          unoptimized
                          loading="lazy"
                          className={`pixelated size-14 object-contain ${
                            disabled ? "grayscale opacity-75" : ""
                          }`}
                        />
                      </div>

                      {taken ? (
                        <span className="v3-font-pixel rounded-none border border-v3-ink bg-v3-ink px-1.5 py-0.5 text-[0.75rem] font-bold uppercase text-v3-cream">
                          NO TIME
                        </span>
                      ) : marked ? (
                        <span className="v3-font-pixel rounded-none border border-v3-ink bg-v3-blue px-1.5 py-0.5 text-[0.75rem] font-bold uppercase text-white">
                          NA BOX
                        </span>
                      ) : isFull ? (
                        <span className="v3-font-pixel text-[0.75rem] font-bold uppercase text-v3-ink-2">
                          TIME CHEIO
                        </span>
                      ) : null}

                      <span className="v3-font-pixel w-full text-center text-[0.9375rem] leading-tight font-bold capitalize text-v3-ink [overflow-wrap:anywhere]">
                        {pokemon.name}
                      </span>

                      <div className="flex flex-wrap items-center justify-center gap-1">
                        {pokemon.types.map((t) => (
                          <TypeChip key={t} type={t} />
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
    </div>
  );
}
