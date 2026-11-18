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
  if (!pokemon) {
    return (
      <div className="flex w-full min-w-0 flex-col items-center gap-1.5">
        <button
          type="button"
          data-slot="team-slot"
          data-slot-empty="true"
          data-tone={tone}
          onClick={onPick}
          aria-label={`Adicionar Pokémon na vaga ${index + 1}`}
          className="group relative flex aspect-square w-full cursor-pointer items-center justify-center border-2 border-dashed border-white/70 bg-white/10 text-white transition-all hover:border-white hover:bg-white/20"
        >
          <Plus className="size-5 transition-transform group-hover:scale-110" />
        </button>
        <span className="w-full truncate text-center text-[0.5rem] retro text-white/90 sm:text-[0.5625rem]">
          Vaga {index + 1}
        </span>
      </div>
    );
  }

  const typeLabels = pokemon.types
    .map((typeName) => TYPE_COLORS[typeName]?.label ?? typeName)
    .join(" / ");

  return (
    <div className="flex w-full min-w-0 flex-col items-center gap-1.5">
      <div
        data-slot="team-slot"
        data-slot-empty="false"
        data-tone={tone}
        className="group relative flex aspect-square w-full flex-col items-center justify-center overflow-hidden border-[3px] border-[#FFC93C] bg-white p-1.5 shadow-lg transition-transform hover:scale-[1.03] dark:bg-card"
      >
        <div className="absolute top-0.5 right-0.5 z-20 flex items-center bg-card/90 opacity-100 transition-opacity lg:opacity-0 lg:group-focus-within:opacity-100 lg:group-hover:opacity-100">
          {(canMovePrevious || canMoveNext) && (
            <>
              <button
                type="button"
                onClick={onMovePrevious}
                disabled={!canMovePrevious}
                title="Mover para esquerda"
                aria-label="Mover para o slot anterior"
                className="flex size-6 cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-20"
              >
                <ChevronLeft className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={onMoveNext}
                disabled={!canMoveNext}
                title="Mover para direita"
                aria-label="Mover para o próximo slot"
                className="flex size-6 cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-20"
              >
                <ChevronRight className="size-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onRemove}
            title="Remover Pokémon"
            aria-label={`Remover ${pokemon.name}`}
            className="flex size-6 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onPick}
          title={`${pokemon.name} (${typeLabels}) — clique para substituir`}
          aria-label={`Substituir ${pokemon.name} (${typeLabels})`}
          className="flex size-full cursor-pointer items-center justify-center p-1"
        >
          <Image
            src={pokemon.sprite}
            alt={pokemon.name}
            width={72}
            height={72}
            unoptimized
            loading="eager"
            className="pixelated size-full object-contain drop-shadow"
          />
        </button>
      </div>

      <span
        title={`${pokemon.name} (${typeLabels})`}
        className="w-full truncate text-center text-[0.5rem] font-bold capitalize retro text-white sm:text-[0.5625rem]"
      >
        {pokemon.name}
      </span>
    </div>
  );
}
