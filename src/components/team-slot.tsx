"use client";

import Image from "@/components/accessible-image";
import { Plus, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import type { Pokemon } from "@/features/pokemon/pool";
import { TYPE_COLORS } from "@/features/pokemon/types";

export type TeamSlotProps = {
  pokemon: Pokemon | null;
  index: number;
  tone: "ally" | "opponent";
  canMovePrevious: boolean;
  canMoveNext: boolean;
  onPick: () => void;
  onRemove: () => void;
  onMovePrevious: () => void;
  onMoveNext: () => void;
};

export function TeamSlot({
  pokemon,
  index,
  tone,
  canMovePrevious,
  canMoveNext,
  onPick,
  onRemove,
  onMovePrevious,
  onMoveNext,
}: TeamSlotProps) {
  const isAlly = tone === "ally";

  if (!pokemon) {
    return (
      <button
        type="button"
        data-slot="team-slot"
        data-slot-empty="true"
        data-tone={tone}
        onClick={onPick}
        aria-label={`Adicionar Pokémon no slot ${index + 1}`}
        className={`group relative flex aspect-square w-full max-w-full flex-col items-center justify-center overflow-hidden border-2 border-dashed p-1.5 transition-all cursor-pointer lg:h-[min(100cqw,100cqh)] lg:w-[min(100cqw,100cqh)] lg:max-h-full ${
          isAlly
            ? "border-blue-600/40 bg-blue-600/5 text-blue-600 dark:text-blue-400 hover:border-blue-500 hover:bg-blue-600/10 hover:shadow-md"
            : "border-red-600/40 bg-red-600/5 text-red-600 dark:text-red-400 hover:border-red-500 hover:bg-red-600/10 hover:shadow-md"
        }`}
      >
        {/* Subtle Pokéball Watermark in Background */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-5 group-hover:opacity-15 transition-opacity">
          <Image
            src="/pokeball-pixel.svg"
            alt=""
            width={48}
            height={48}
            className="pixelated size-12"
          />
        </div>

        <span className="absolute top-1.5 left-2 text-[0.5rem] retro font-bold opacity-60">
          #{index + 1}
        </span>

        <div className="flex flex-col items-center gap-1 z-10 group-hover:scale-105 transition-transform">
          <div className="p-1.5 rounded border border-current bg-background/50">
            <Plus className="size-4" />
          </div>
          <span className="text-[0.5rem] retro font-bold tracking-wider">+ ADICIONAR</span>
        </div>
      </button>
    );
  }

  return (
    <div
      data-slot="team-slot"
      data-slot-empty="false"
      data-tone={tone}
      className={`group relative flex aspect-square w-full max-w-full flex-col items-center justify-center overflow-hidden bg-background p-1.5 border-2 shadow-md transition-all lg:h-[min(100cqw,100cqh)] lg:w-[min(100cqw,100cqh)] lg:max-h-full ${
        isAlly
          ? "border-blue-600/60 hover:border-blue-500"
          : "border-red-600/60 hover:border-red-500"
      }`}
    >
      {/* Top Header of Slot: #Number + Trash Icon */}
      <span
        className={`absolute top-1.5 left-2 text-[0.5rem] retro font-bold ${
          isAlly ? "text-blue-500" : "text-red-500"
        }`}
      >
        #{index + 1}
      </span>

      <div className="absolute top-0.5 right-0.5 z-20 flex items-center">
        {(canMovePrevious || canMoveNext) && (
          <div className="flex items-center opacity-100 transition-opacity lg:opacity-0 lg:group-focus-within:opacity-100 lg:group-hover:opacity-100">
            <button
              type="button"
              onClick={onMovePrevious}
              disabled={!canMovePrevious}
              title="Mover para esquerda"
              aria-label="Mover para o slot anterior"
              className="flex size-7 cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-20"
            >
              <ChevronLeft className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={onMoveNext}
              disabled={!canMoveNext}
              title="Mover para direita"
              aria-label="Mover para o próximo slot"
              className="flex size-7 cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-20"
            >
              <ChevronRight className="size-3.5" />
            </button>
          </div>
        )}
        <button
          type="button"
          onClick={onRemove}
          title="Remover Pokémon"
          aria-label={`Remover ${pokemon.name}`}
          className="flex size-7 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="size-3.5" />
        </button>
      </div>

      {/* Center: Sprite and Name (Click to replace) */}
      <button
        type="button"
        onClick={onPick}
        title="Clique para substituir"
        className="flex min-h-0 w-full flex-1 flex-col items-center justify-center cursor-pointer my-0.5"
      >
        <div className="flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden">
          <Image
            src={pokemon.sprite}
            alt={pokemon.name}
            width={64}
            height={64}
            unoptimized
            loading="eager"
            style={{ width: "auto", height: "auto", maxWidth: "100%", maxHeight: "100%" }}
            className="pixelated object-contain drop-shadow"
          />
        </div>
        <span className="w-full shrink-0 truncate text-center text-[0.5625rem] retro font-bold capitalize leading-none! text-foreground sm:text-[0.625rem]">
          {pokemon.name}
        </span>
      </button>

      {/* Bottom: Type Badges centered */}
      <div className="mt-0.5 flex shrink-0 flex-wrap items-center justify-center gap-1">
        {pokemon.types.map((typeName) => {
          const cfg =
            TYPE_COLORS[typeName] || { bg: "bg-zinc-600", text: "text-white", label: typeName };
          return (
            <span
              key={typeName}
              data-slot="type-chip"
              className={`text-[0.4375rem] sm:text-[0.5rem] px-1 py-0.5 retro uppercase font-bold ${cfg.bg} ${cfg.text}`}
            >
              {cfg.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
