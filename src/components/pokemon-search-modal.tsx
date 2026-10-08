"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { Search, X } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/8bit/card";
import { POKEMON_POOL, type Pokemon } from "@/lib/pokemon-pool";
import { TYPE_COLORS } from "@/lib/pokemon-types";
import { playRetroHopSound } from "@/lib/sound-effects";

type PokemonSearchModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (pokemon: Pokemon) => void;
  title: string;
  excludeIds?: number[];
  teamColor?: "blue" | "red";
};

export function PokemonSearchModal({
  isOpen,
  onClose,
  onSelect,
  title,
  excludeIds = [],
  teamColor = "blue",
}: PokemonSearchModalProps) {
  const [query, setQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let list = POKEMON_POOL.filter((p) => !excludeIds.includes(p.id));
    const clean = query.trim().toLowerCase();

    if (clean) {
      if (/^\d+$/.test(clean)) {
        const id = parseInt(clean, 10);
        list = list.filter((p) => p.id === id);
      } else {
        list = list.filter((p) =>
          p.name.toLowerCase().includes(clean) ||
          p.types.some((t) => t.toLowerCase().includes(clean))
        );
      }
    }

    if (selectedType) {
      list = list.filter((p) => p.types.includes(selectedType));
    }

    return list.slice(0, 60);
  }, [query, selectedType, excludeIds]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-background/80 backdrop-blur-sm animate-in fade-in">
      <Card className="w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl bg-card border-4 border-foreground">
        <CardHeader className="flex flex-row items-center justify-between pb-3 border-b-2 border-border">
          <div className="flex items-center gap-2">
            <span
              className={`size-3 inline-block rounded-none ${
                teamColor === "blue" ? "bg-blue-600" : "bg-red-600"
              }`}
            />
            <CardTitle className="text-sm sm:text-base retro tracking-wide">
              {title}
            </CardTitle>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 retro hover:bg-muted text-xs cursor-pointer border border-border"
          >
            <X className="size-4" />
          </button>
        </CardHeader>

        <CardContent className="flex flex-col gap-4 p-4 overflow-hidden flex-1">
          {/* Search Input */}
          <div className="relative flex items-center">
            <Search className="absolute left-3 size-4 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nome ou número (ex: 25 ou Pikachu)..."
              autoFocus
              className="w-full pl-9 pr-4 py-2.5 bg-background border-2 border-foreground text-xs retro placeholder:text-muted-foreground/60 outline-none focus:ring-2 focus:ring-primary"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-3 text-xs text-muted-foreground hover:text-foreground"
              >
                Limpar
              </button>
            )}
          </div>

          {/* Type quick filter tags */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[9px] retro scrollbar-thin">
            <button
              type="button"
              onClick={() => setSelectedType(null)}
              className={`px-2 py-1 border cursor-pointer whitespace-nowrap ${
                selectedType === null
                  ? "bg-foreground text-background border-foreground"
                  : "bg-background text-muted-foreground border-border hover:text-foreground"
              }`}
            >
              TODOS
            </button>
            {Object.entries(TYPE_COLORS).map(([typeKey, cfg]) => (
              <button
                key={typeKey}
                type="button"
                onClick={() => setSelectedType(selectedType === typeKey ? null : typeKey)}
                className={`px-2 py-1 border cursor-pointer whitespace-nowrap ${
                  selectedType === typeKey
                    ? `${cfg.bg} ${cfg.text} ${cfg.border} font-bold`
                    : "bg-background text-muted-foreground border-border hover:text-foreground"
                }`}
              >
                {cfg.label.toUpperCase()}
              </button>
            ))}
          </div>

          {/* Pokemon Grid Results */}
          <div className="flex-1 overflow-y-auto pr-1">
            {filtered.length === 0 ? (
              <div className="py-12 text-center text-xs retro text-muted-foreground">
                Nenhum Pokémon encontrado.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {filtered.map((pokemon) => (
                  <button
                    key={pokemon.id}
                    type="button"
                    onClick={() => {
                      playRetroHopSound();
                      onSelect(pokemon);
                      onClose();
                    }}
                    className="group flex flex-col items-center gap-1.5 p-2 bg-background hover:bg-muted border-2 border-border hover:border-foreground transition-all cursor-pointer text-left active:scale-95"
                  >
                    <div className="flex items-center justify-between w-full text-[9px] text-muted-foreground retro">
                      <span>#{String(pokemon.id).padStart(3, "0")}</span>
                      <span className="text-[8px] opacity-70">BST {pokemon.bst}</span>
                    </div>

                    <div className="size-14 sm:size-16 flex items-center justify-center relative">
                      <Image
                        src={pokemon.sprite}
                        alt={pokemon.name}
                        width={56}
                        height={56}
                        unoptimized
                        className="pixelated drop-shadow group-hover:scale-110 transition-transform"
                      />
                    </div>

                    <span className="text-[10px] retro font-bold capitalize text-foreground truncate w-full text-center">
                      {pokemon.name}
                    </span>

                    <div className="flex items-center gap-1 mt-0.5">
                      {pokemon.types.map((t) => {
                        const tInfo = TYPE_COLORS[t] || { bg: "bg-zinc-600", text: "text-white", label: t };
                        return (
                          <span
                            key={t}
                            className={`text-[8px] px-1 py-0.5 retro uppercase ${tInfo.bg} ${tInfo.text}`}
                          >
                            {tInfo.label}
                          </span>
                        );
                      })}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
