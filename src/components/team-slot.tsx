"use client";

import Image from "next/image";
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
  const emptyClass =
    tone === "ally"
      ? "flex h-full min-h-32 flex-col items-center justify-center border-2 border-dashed border-blue-600/40 bg-blue-600/5 p-2 text-blue-600 cursor-pointer dark:text-blue-400"
      : "flex h-full min-h-32 flex-col items-center justify-center border-2 border-dashed border-red-600/40 bg-red-600/5 p-2 text-red-600 cursor-pointer dark:text-red-400";
  const filledClass =
    tone === "ally"
      ? "relative flex h-full min-h-32 flex-col items-center justify-center border-2 border-blue-600/60 bg-background p-2"
      : "relative flex h-full min-h-32 flex-col items-center justify-center border-2 border-red-600/60 bg-background p-2";
  const indexClass =
    tone === "ally"
      ? "absolute top-1.5 left-2 text-[8px] retro text-blue-500"
      : "absolute top-1.5 left-2 text-[8px] retro text-red-500";

  if (!pokemon) {
    return (
      <button type="button" onClick={onPick} className={emptyClass}>
        <Plus className="size-4" />
        <span className="text-[8px] retro">+ ADICIONAR</span>
      </button>
    );
  }

  return (
    <div className={filledClass}>
      <span className={indexClass}>#{index + 1}</span>
      <button type="button" onClick={onRemove} title="Remover" className="absolute top-1 right-1 p-1 text-muted-foreground hover:text-destructive">
        <Trash2 className="size-3.5" />
      </button>
      <button type="button" onClick={onPick} className="flex w-full flex-col items-center cursor-pointer">
        <Image src={pokemon.sprite} alt={pokemon.name} width={56} height={56} unoptimized className="pixelated size-14 object-contain" />
        <span className="w-full truncate text-center text-[10px] retro font-bold capitalize">{pokemon.name}</span>
      </button>
      <div className="mt-0.5 flex flex-wrap justify-center gap-1">
        {pokemon.types.map((typeName) => {
          const cfg = TYPE_COLORS[typeName] || { bg: "bg-zinc-600", text: "text-white", label: typeName };
          return (
            <span key={typeName} className={`px-1 py-0.5 text-[7px] retro uppercase ${cfg.bg} ${cfg.text}`}>
              {cfg.label}
            </span>
          );
        })}
      </div>
      <div className="mt-1 flex gap-1">
        <button type="button" onClick={onMovePrevious} disabled={!canMovePrevious} aria-label="Mover para o slot anterior" className="border border-foreground/40 px-1 disabled:opacity-30">
          <ChevronLeft className="size-3" />
        </button>
        <button type="button" onClick={onMoveNext} disabled={!canMoveNext} aria-label="Mover para o slot seguinte" className="border border-foreground/40 px-1 disabled:opacity-30">
          <ChevronRight className="size-3" />
        </button>
      </div>
    </div>
  );
}
