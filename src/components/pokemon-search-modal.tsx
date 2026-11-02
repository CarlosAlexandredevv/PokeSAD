"use client";

import { useModalFocus } from "@/hooks/use-modal-focus";
import { useEffect, useState, type MouseEvent } from "react";
import Image from "@/components/accessible-image";
import { Search, X, Check, Users } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/8bit/card";
import { Badge } from "@/components/ui/8bit/badge";
import { type Pokemon, POKEMON_POOL } from "@/features/pokemon/pool";
import { TYPE_COLORS } from "@/features/pokemon/types";
import { RegionFilter } from "@/components/region-filter";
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
      className="fixed inset-0 z-50 flex items-end justify-center overflow-hidden bg-background/80 p-0 backdrop-blur-sm animate-in fade-in sm:items-center sm:p-4"
    >
      <Card
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl h-[95vh] sm:h-[88vh] max-h-[820px] flex flex-col shadow-2xl bg-card border-t-4 sm:border-4 border-foreground rounded-none overflow-hidden"
      >
        {/* Header */}
        <CardHeader className="flex shrink-0 flex-row items-center justify-between gap-2 border-b-2 border-foreground/30 bg-muted/30 p-3 sm:p-4">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <span
              className={`size-3 sm:size-3.5 shrink-0 border border-foreground/50 ${
                teamColor === "blue" ? "bg-blue-600" : "bg-red-600"
              }`}
            />
            <CardTitle className="min-w-0 flex-1 truncate text-[0.625rem] tracking-wide retro sm:text-sm">
              {title}
            </CardTitle>

            {(countLabel !== undefined || currentCount !== undefined) && (
              <Badge
                variant="outline"
                className={`text-[0.5rem] sm:text-[0.5625rem] retro py-0.5 px-2 border-2 ${
                  isFull
                    ? "bg-emerald-600 text-white border-emerald-700 animate-pulse"
                    : "bg-background text-foreground border-foreground"
                }`}
              >
                <Users className="size-3 mr-1 inline" />
                {countLabel ?? `${currentCount}/${maxCount}`}
              </Badge>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              onClose();
            }}
            className="p-1.5 retro hover:bg-muted text-xs cursor-pointer border-2 border-foreground shrink-0 ml-2"
            title="Fechar busca"
            aria-label="Fechar busca"
          >
            <X className="size-4" />
          </button>
        </CardHeader>

        {/* Full Team Notice Banner */}
        {isFull && (
          <div className="flex flex-col gap-1 border-b-2 border-emerald-500 bg-emerald-950 px-3 py-1.5 text-[0.5rem] text-emerald-100 retro sm:flex-row sm:items-center sm:justify-between sm:text-[0.5625rem]">
            <span className="flex min-w-0 items-start gap-1.5 leading-relaxed">
              <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-400" />
              <span>Equipe completa ({maxCount}/{maxCount}). Feche para voltar à arena.</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="text-[0.5625rem] underline font-bold hover:text-emerald-300 ml-2 shrink-0 cursor-pointer"
            >
              CONCLUIR
            </button>
          </div>
        )}

        {/* Content */}
        <CardContent className="flex flex-col gap-2.5 p-3 sm:p-4 overflow-hidden flex-1 min-h-0 bg-retro-dots">
          {/* Search Input Bar */}
          <div className="relative flex items-center shrink-0">
            <Search className="absolute left-3 size-4 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nome ou número (ex: 25 ou Pikachu)..."
              autoFocus
              className="w-full pl-9 pr-14 py-2.5 bg-background border-2 border-foreground text-[0.625rem] sm:text-xs retro placeholder:text-muted-foreground/60 outline-none focus:ring-2 focus:ring-primary shadow-inner"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-3 text-[0.5625rem] retro text-muted-foreground hover:text-foreground cursor-pointer p-1"
              >
                LIMPAR
              </button>
            )}
          </div>

          {/* Type Quick Filters Bar */}
          <div className="flex flex-wrap items-center gap-1.5 pb-1.5 text-[0.5rem] sm:text-[0.5625rem] retro shrink-0 border-b border-foreground/15">
            <button
              type="button"
              onClick={() => {
                playRetroSelectSound();
                setSelectedType(null);
              }}
              className={`px-2.5 py-1 border-2 cursor-pointer whitespace-nowrap shrink-0 ${
                selectedType === null
                  ? "bg-foreground text-background border-foreground font-bold"
                  : "bg-background text-muted-foreground border-border hover:text-foreground"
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
                className={`px-2 py-1 border-2 cursor-pointer whitespace-nowrap shrink-0 uppercase transition-all ${
                  onlyBox
                    ? "bg-foreground text-background border-foreground font-bold shadow-md"
                    : "bg-background text-muted-foreground border-border hover:text-foreground"
                }`}
              >
                SÓ NA BOX ({markedIds.length})
              </button>
            )}
            {Object.entries(TYPE_COLORS).map(([typeKey, cfg]) => (
              <button
                key={typeKey}
                type="button"
                aria-pressed={selectedType === typeKey}
                onClick={() => {
                  playRetroSelectSound();
                  setSelectedType(selectedType === typeKey ? null : typeKey);
                }}
                className={`px-2 py-1 border-2 cursor-pointer whitespace-nowrap shrink-0 uppercase transition-all ${
                  selectedType === typeKey
                    ? `${cfg.bg} ${cfg.text} ${cfg.border} font-bold shadow-md`
                    : "bg-background text-muted-foreground border-border hover:text-foreground"
                }`}
              >
                {cfg.label}
              </button>
            ))}
          </div>

          <RegionFilter selected={regions} onChange={setRegions} />

          {/* Helper hint for continuous add */}
          {hint ? (
            <p className="text-[0.5rem] retro text-muted-foreground shrink-0">{hint}</p>
          ) : !closeOnSelect && !isFull ? (
            <p className="text-[0.5rem] retro text-muted-foreground shrink-0">
              DICA: Clique nos Pokémon para adicionar à equipe. O menu continuará aberto até 6 Pokémon.
            </p>
          ) : null}

          {/* Pokemon Grid Results */}
          <div
            ref={listRef}
            onScroll={loadMore}
            className="flex-1 min-h-0 overflow-y-auto pr-1"
          >
            {filtered.length === 0 ? (
              <div className="py-16 text-center text-xs retro text-muted-foreground">
                Nenhum Pokémon encontrado para a busca.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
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
                      className={`group relative flex flex-col items-center gap-1 p-2 bg-background border-2 transition-all cursor-pointer text-left ${
                        taken
                          ? "border-foreground/30 bg-muted/40 opacity-70 cursor-not-allowed"
                          : isFull
                          ? "border-border opacity-50 cursor-not-allowed"
                          : marked
                          ? "border-foreground bg-muted/40 hover:bg-muted active:scale-95"
                          : "border-border hover:border-foreground hover:bg-muted active:scale-95 hover:shadow-md"
                      }`}
                    >
                      <div className="flex items-center justify-between w-full text-[0.5rem] text-muted-foreground retro">
                        <span>#{String(pokemon.id).padStart(3, "0")}</span>
                        <span className="opacity-70 font-mono">BST {pokemon.bst}</span>
                      </div>

                      <div className="size-14 sm:size-16 shrink-0 overflow-hidden flex items-center justify-center my-0.5">
                        <Image
                          src={pokemon.sprite}
                          alt={pokemon.name}
                          width={56}
                          height={56}
                          unoptimized
                          loading="lazy"
                          className={`pixelated size-full object-contain drop-shadow transition-transform ${
                            disabled ? "grayscale opacity-80" : "group-hover:scale-110"
                          }`}
                        />
                      </div>

                      {taken ? (
                        <span className="inline-block text-[0.5rem] retro bg-foreground text-background px-1.5 py-0.5 font-bold tracking-wider">
                          NO TIME
                        </span>
                      ) : marked ? (
                        <span className="inline-block text-[0.5rem] retro bg-foreground text-background px-1.5 py-0.5 font-bold tracking-wider">
                          NA BOX
                        </span>
                      ) : isFull ? (
                        <span className="inline-block text-[0.5rem] retro text-muted-foreground font-bold">
                          TIME CHEIO
                        </span>
                      ) : null}

                      <span className="text-[0.625rem] sm:text-[0.6875rem] retro font-bold capitalize text-foreground truncate w-full text-center">
                        {pokemon.name}
                      </span>

                      <div className="flex items-center gap-1 mt-0.5 flex-wrap justify-center">
                        {pokemon.types.map((t) => {
                          const tInfo =
                            TYPE_COLORS[t] || { bg: "bg-zinc-600", text: "text-white", label: t };
                          return (
                            <span
                              key={t}
                              className={`text-[0.4375rem] sm:text-[0.5rem] px-1 py-0.5 retro uppercase ${tInfo.bg} ${tInfo.text}`}
                            >
                              {tInfo.label}
                            </span>
                          );
                        })}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
