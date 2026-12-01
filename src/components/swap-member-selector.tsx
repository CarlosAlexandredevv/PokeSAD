"use client";

import { useRef, type KeyboardEvent } from "react";
import Image from "@/components/accessible-image";
import { TypeChip } from "@/components/ui/8bit/type-chip";
import { V3Panel } from "@/components/ui/8bit/v3-panel";
import { playRetroSelectSound } from "@/features/audio/sound-effects";
import type { TeamMemberEvaluation } from "@/features/engine/swap";

export type SwapMemberSelectorProps = {
  members: readonly TeamMemberEvaluation[];
  selectedOutgoingId: number;
  onSelectOutgoing: (pokemonId: number) => void;
  hasUpgrade: boolean;
  bestDelta: number | null;
};

function formatPtBr(value: number): string {
  return value.toFixed(1).replace(".", ",");
}

export function SwapMemberSelector({
  members,
  selectedOutgoingId,
  onSelectOutgoing,
  hasUpgrade,
  bestDelta,
}: SwapMemberSelectorProps) {
  const radioRefs = useRef<(HTMLButtonElement | null)[]>([]);

  if (members.length === 0) return null;

  const selected =
    members.find((member) => member.pokemon.id === selectedOutgoingId) ??
    members.find((member) => member.isWeakest) ??
    members[0];

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let step = 0;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      step = 1;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      step = -1;
    } else {
      return;
    }

    event.preventDefault();
    const nextIndex = (index + step + members.length) % members.length;
    const nextMember = members[nextIndex];
    radioRefs.current[nextIndex]?.focus();
    if (nextMember.pokemon.id !== selected.pokemon.id) {
      playRetroSelectSound();
      onSelectOutgoing(nextMember.pokemon.id);
    }
  }

  const selectedScore = formatPtBr(selected.score);
  const displayDelta =
    bestDelta !== null ? Math.round(bestDelta * 10) / 10 || 0 : null;
  const formattedDelta =
    displayDelta !== null ? formatPtBr(Math.abs(displayDelta)) : null;

  return (
    <V3Panel
      data-slot="swap-member-selector"
      tone="cream"
      headerTone="gold"
      headerTitle="DIAGNÓSTICO · QUEM SAI?"
      headerRight={
        <span className="v3-font-mono text-[0.875rem] font-bold tabular-nums text-v3-ink">
          TIME 6/6
        </span>
      }
      className="flex flex-col"
    >
      <div className="flex flex-col gap-3 p-4">
        <p className="v3-caption text-v3-ink-2">
          Selecione qual membro deseja simular substituir. O SAD destaca
          automaticamente o elo mais fraco pelos critérios atuais.
        </p>

        <div
          role="radiogroup"
          aria-label="Escolher membro do time para substituir"
          className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9.5rem),1fr))] gap-2.5"
        >
          {members.map((member, index) => {
            const isSelected = member.pokemon.id === selected.pokemon.id;
            const scoreLabel = formatPtBr(member.score);

            return (
              <button
                key={member.pokemon.id}
                ref={(element) => {
                  radioRefs.current[index] = element;
                }}
                type="button"
                role="radio"
                aria-checked={isSelected}
                tabIndex={isSelected ? 0 : -1}
                onKeyDown={(event) => handleKeyDown(event, index)}
                onClick={() => {
                  if (isSelected) return;
                  playRetroSelectSound();
                  onSelectOutgoing(member.pokemon.id);
                }}
                className={`flex w-full cursor-pointer flex-col items-center justify-between gap-2 rounded-none border-2 p-2.5 text-center text-v3-ink transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-v3-ink ${
                  isSelected
                    ? "border-v3-red bg-v3-red-soft/45 ring-2 ring-v3-red"
                    : "border-v3-ink bg-white hover:bg-v3-cream-2/50"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="v3-font-mono shrink-0 text-[0.75rem] font-semibold tabular-nums text-v3-ink-2">
                    #{member.slotIndex + 1}
                  </span>

                  {isSelected ? (
                    <span
                      data-slot="swap-selected-badge"
                      className="v3-font-pixel inline-flex items-center rounded-none border-2 border-v3-ink bg-v3-red px-1.5 py-0.5 text-[0.75rem] leading-tight font-bold tracking-[0.04em] uppercase text-white"
                    >
                      ▼ SAI
                    </span>
                  ) : member.isWeakest ? (
                    <span
                      data-slot="swap-weakest-badge"
                      className="v3-font-pixel inline-flex items-center rounded-none border-2 border-v3-ink bg-v3-gold px-1.5 py-0.5 text-[0.75rem] leading-tight font-bold tracking-[0.04em] uppercase text-v3-ink"
                    >
                      ELO + FRACO
                    </span>
                  ) : null}
                </div>

                <div className="flex size-12 shrink-0 items-center justify-center">
                  <Image
                    src={member.pokemon.sprite}
                    alt=""
                    width={48}
                    height={48}
                    unoptimized
                    className="pixelated size-12 object-contain"
                  />
                </div>

                <span className="v3-font-pixel w-full text-center text-[0.9375rem] leading-tight font-bold capitalize text-v3-ink [overflow-wrap:anywhere]">
                  {member.pokemon.name}
                </span>

                <div className="flex flex-wrap items-center justify-center gap-1">
                  {member.pokemon.types.map((typeName) => (
                    <TypeChip
                      key={typeName}
                      type={typeName}
                      className="px-1.5 py-0.5 text-[0.75rem]"
                    />
                  ))}
                </div>

                <div className="flex flex-col items-center gap-0.5">
                  <span className="v3-font-mono text-[0.8125rem] font-bold tabular-nums text-v3-ink">
                    {scoreLabel} pts
                  </span>
                  {isSelected && member.isWeakest && (
                    <span className="v3-font-pixel text-[0.75rem] leading-tight font-bold tracking-[0.04em] uppercase text-v3-ink">
                      ★ ELO + FRACO
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <p
          data-slot="swap-verdict-bar"
          className={`v3-caption rounded-none border-2 bg-white px-3 py-2 text-v3-ink ${
            hasUpgrade ? "border-v3-green" : "border-v3-blue"
          }`}
        >
          {hasUpgrade && displayDelta !== null && displayDelta > 0 ? (
            <>
              <span className="font-bold text-v3-green">
                ▲ UPGRADE DISPONÍVEL:
              </span>{" "}
              Substituir{" "}
              <span className="font-bold capitalize">
                {selected.pokemon.name}
              </span>{" "}
              ({selectedScore} pts na vaga) pode elevar o score do time em até +
              {formattedDelta} pts.
            </>
          ) : hasUpgrade ? (
            <>
              <span className="font-bold text-v3-green">
                ▲ UPGRADE DISPONÍVEL:
              </span>{" "}
              Há trocas que elevam ligeiramente o score do time ao substituir{" "}
              <span className="font-bold capitalize">
                {selected.pokemon.name}
              </span>{" "}
              ({selectedScore} pts na vaga).
            </>
          ) : (
            <>
              <span className="font-bold text-v3-blue">✓ VAGA ESTÁVEL:</span>{" "}
              Substituir{" "}
              <span className="font-bold capitalize">
                {selected.pokemon.name}
              </span>{" "}
              ({selectedScore} pts na vaga) mantém ou reduz o score do time com
              os filtros atuais.
            </>
          )}
        </p>
      </div>
    </V3Panel>
  );
}
