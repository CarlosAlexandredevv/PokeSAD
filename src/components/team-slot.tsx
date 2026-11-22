"use client";

import Image from "@/components/accessible-image";
import { Plus, X, ChevronLeft, ChevronRight } from "lucide-react";
import { TypeChip } from "@/components/ui/8bit/type-chip";
import type { Pokemon } from "@/features/pokemon/pool";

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
        className={`group relative flex min-h-[8.5rem] w-full cursor-pointer flex-col items-center justify-between rounded-none border-2 border-dashed p-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-v3-ink ${
          isAlly
            ? "border-v3-blue/70 bg-v3-blue-soft/55 text-v3-blue hover:border-v3-blue hover:bg-v3-blue-soft"
            : "border-v3-red/70 bg-v3-red-soft/55 text-v3-red hover:border-v3-red hover:bg-v3-red-soft"
        }`}
      >
        <span className="v3-font-mono self-start text-[0.75rem] font-semibold text-v3-ink-2">
          #{index + 1}
        </span>

        <div className="my-auto flex max-w-full flex-col items-center gap-1.5 py-1 transition-transform group-hover:scale-105">
          <div className="flex size-8 items-center justify-center rounded-none border-2 border-current bg-white">
            <Plus className="size-4" aria-hidden="true" />
          </div>
          <span className="v3-font-pixel max-w-full text-center text-[0.8125rem] font-bold tracking-[0.08em] uppercase [overflow-wrap:anywhere]">
            ADICIONAR
          </span>
        </div>
      </button>
    );
  }

  return (
    <div
      data-slot="team-slot"
      data-slot-empty="false"
      data-tone={tone}
      className={`group relative flex min-h-[8.5rem] w-full flex-col items-center justify-between rounded-none border-2 bg-white p-2 text-v3-ink transition-colors ${
        isAlly
          ? "border-v3-blue hover:bg-v3-blue-soft/20"
          : "border-v3-red hover:bg-v3-red-soft/20"
      }`}
    >
      <div className="z-20 flex w-full items-center justify-between gap-1">
        <span className="v3-font-mono shrink-0 text-[0.75rem] font-semibold text-v3-ink-2">
          #{index + 1}
        </span>

        <div className="flex shrink-0 items-center gap-0.5">
          {(canMovePrevious || canMoveNext) && (
            <div className="flex items-center opacity-100 transition-opacity lg:opacity-0 lg:group-focus-within:opacity-100 lg:group-hover:opacity-100">
              <button
                type="button"
                onClick={onMovePrevious}
                disabled={!canMovePrevious}
                title="Mover para esquerda"
                aria-label="Mover para o slot anterior"
                className="flex size-6 cursor-pointer items-center justify-center text-v3-ink-2 hover:bg-v3-cream-2 hover:text-v3-ink disabled:opacity-25"
              >
                <ChevronLeft className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={onMoveNext}
                disabled={!canMoveNext}
                title="Mover para direita"
                aria-label="Mover para o próximo slot"
                className="flex size-6 cursor-pointer items-center justify-center text-v3-ink-2 hover:bg-v3-cream-2 hover:text-v3-ink disabled:opacity-25"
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
            className="flex size-6 cursor-pointer items-center justify-center text-v3-ink-2 transition-colors hover:bg-v3-red-soft hover:text-v3-red"
          >
            <X className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Centro: sprite e nome (clique para substituir) */}
      <button
        type="button"
        onClick={onPick}
        title="Clique para substituir"
        className="mt-1 flex min-h-0 w-full flex-1 cursor-pointer flex-col items-center justify-center gap-1 focus-visible:outline-2 focus-visible:outline-v3-ink"
      >
        <div className="flex size-14 items-center justify-center overflow-hidden">
          <Image
            src={pokemon.sprite}
            alt={pokemon.name}
            width={56}
            height={56}
            unoptimized
            loading="eager"
            className="pixelated size-14 object-contain"
          />
        </div>
        <span className="v3-font-pixel w-full text-center text-[0.9375rem] leading-tight font-bold capitalize text-v3-ink [overflow-wrap:anywhere]">
          {pokemon.name}
        </span>
      </button>

      {/* Base: chips de tipo */}
      <div className="mt-1 flex shrink-0 flex-wrap items-center justify-center gap-1">
        {pokemon.types.map((typeName) => (
          <TypeChip
            key={typeName}
            type={typeName}
            className="px-1.5 py-0.5 text-[0.75rem]"
          />
        ))}
      </div>
    </div>
  );
}
