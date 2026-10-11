"use client";

import { useLayoutEffect, useMemo, useRef, useState, type UIEvent } from "react";
import Image from "next/image";
import { Search, X, Sparkles } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/8bit/card";
import { POKEMON_POOL, type Pokemon } from "@/features/pokemon/pool";
import { TYPE_COLORS } from "@/features/pokemon/types";
import { playRetroHopSound, playRetroSelectSound } from "@/features/audio/sound-effects";

const PAGE = 40;

type PokemonSearchModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (pokemon: Pokemon) => void;
  title: string;
  blockedIds?: number[];
  teamColor?: "blue" | "red";
  closeOnSelect?: boolean;
};

export function PokemonSearchModal({
  isOpen,
  onClose,
  onSelect,
  title,
  blockedIds = [],
  teamColor = "blue",
  closeOnSelect = true,
}: PokemonSearchModalProps) {
  const [query, setQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE);
  const listRef = useRef<HTMLDivElement>(null);
  const scope = isOpen ? `${query}|${selectedType ?? ""}` : "";
  const [scopeKey, setScopeKey] = useState(scope);
  if (scopeKey !== scope) {
    setScopeKey(scope);
    setVisibleCount(PAGE);
  }

  const filtered = useMemo(() => {
    let list = POKEMON_POOL;
    const clean = query.trim().toLowerCase();

    if (clean) {
      if (/^\d+$/.test(clean)) {
        const id = parseInt(clean, 10);
        list = list.filter((p) => p.id === id);
      } else {
        list = list.filter(
          (p) =>
            p.name.toLowerCase().includes(clean) ||
            p.types.some((t) => t.toLowerCase().includes(clean))
        );
      }
    }

    if (selectedType) {
      list = list.filter((p) => p.types.includes(selectedType));
    }

    return list;
  }, [query, selectedType]);

  const shown = filtered.slice(0, visibleCount);

  useLayoutEffect(() => {
    listRef.current?.scrollTo(0, 0);
  }, [scope]);

  function loadMore(event: UIEvent<HTMLDivElement>) {
    const el = event.currentTarget;
    if (visibleCount >= filtered.length) return;
    if (el.scrollTop + el.clientHeight < el.scrollHeight - 240) return;
    setVisibleCount((count) => Math.min(count + PAGE, filtered.length));
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-background/80 backdrop-blur-sm animate-in fade-in">
      <Card className="w-full max-w-3xl h-[92vh] sm:h-[85vh] flex flex-col shadow-2xl bg-card border-t-4 sm:border-4 border-foreground rounded-none sm:rounded-none">
        {/* Header */}
        <CardHeader className="flex flex-row items-center justify-between p-3 sm:p-4 border-b-2 border-border shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`size-3 shrink-0 ${
                teamColor === "blue" ? "bg-blue-600" : "bg-red-600"
              }`}
            />
            <CardTitle className="text-xs sm:text-base retro tracking-wide truncate">
              {title}
            </CardTitle>
          </div>
          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              onClose();
            }}
            className="p-1.5 retro hover:bg-muted text-xs cursor-pointer border border-border shrink-0 ml-2"
          >
            <X className="size-4" />
          </button>
        </CardHeader>

        {/* Content */}
        <CardContent className="flex flex-col gap-3 p-3 sm:p-4 overflow-hidden flex-1 min-h-0">
          {/* Search Input */}
          <div className="relative flex items-center shrink-0">
            <Search className="absolute left-3 size-4 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nome ou número (ex: 25 ou Pikachu)..."
              autoFocus
              className="w-full pl-9 pr-14 py-2.5 bg-background border-2 border-foreground text-xs retro placeholder:text-muted-foreground/60 outline-none focus:ring-2 focus:ring-primary"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-3 text-[10px] retro text-muted-foreground hover:text-foreground cursor-pointer"
              >
                LIMPAR
              </button>
            )}
          </div>

          {/* Type Quick Filters Bar (Horizontal Scrollable Carousel) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[9px] retro scrollbar-none shrink-0">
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
            {Object.entries(TYPE_COLORS).map(([typeKey, cfg]) => (
              <button
                key={typeKey}
                type="button"
                onClick={() => {
                  playRetroSelectSound();
                  setSelectedType(selectedType === typeKey ? null : typeKey);
                }}
                className={`px-2 py-1 border-2 cursor-pointer whitespace-nowrap shrink-0 uppercase ${
                  selectedType === typeKey
                    ? `${cfg.bg} ${cfg.text} ${cfg.border} font-bold shadow`
                    : "bg-background text-muted-foreground border-border hover:text-foreground"
                }`}
              >
                {cfg.label}
              </button>
            ))}
          </div>

          {/* Pokemon Grid Results (Mobile: 2 cols, Desktop: 4 cols) */}
          <div
            ref={listRef}
            onScroll={loadMore}
            className="flex-1 min-h-0 overflow-y-auto pr-1"
          >
            {filtered.length === 0 ? (
              <div className="py-16 text-center text-xs retro text-muted-foreground">
                Nenhum Pokémon encontrado.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {shown.map((pokemon) => {
                  const taken = blockedIds.includes(pokemon.id);
                  return (
                  <button
                    key={pokemon.id}
                    type="button"
                    disabled={taken}
                    onClick={() => {
                      if (taken) return;
                      playRetroHopSound();
                      onSelect(pokemon);
                      if (closeOnSelect) onClose();
                    }}
                    className="group flex flex-col items-center gap-1 p-2 bg-background hover:bg-muted active:bg-primary/20 border-2 border-border hover:border-foreground transition-all cursor-pointer text-left active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <div className="flex items-center justify-between w-full text-[8px] text-muted-foreground retro">
                      <span>#{String(pokemon.id).padStart(3, "0")}</span>
                      <span className="opacity-70">BST {pokemon.bst}</span>
                    </div>

                    <div className="size-14 sm:size-16 shrink-0 overflow-hidden flex items-center justify-center my-0.5">
                      <Image
                        src={pokemon.sprite}
                        alt={pokemon.name}
                        width={56}
                        height={56}
                        unoptimized
                        loading="lazy"
                        className="pixelated size-full object-contain drop-shadow group-hover:scale-110 transition-transform"
                      />
                    </div>

                    {taken ? <span className="text-[8px] retro text-foreground">NO TIME</span> : null}
                    <span className="text-[10px] sm:text-[11px] retro font-bold capitalize text-foreground truncate w-full text-center">
                      {pokemon.name}
                    </span>

                    <div className="flex items-center gap-1 mt-0.5 flex-wrap justify-center">
                      {pokemon.types.map((t) => {
                        const tInfo =
                          TYPE_COLORS[t] || { bg: "bg-zinc-600", text: "text-white", label: t };
                        return (
                          <span
                            key={t}
                            className={`text-[7px] sm:text-[8px] px-1 py-0.5 retro uppercase ${tInfo.bg} ${tInfo.text}`}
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
