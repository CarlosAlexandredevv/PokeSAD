"use client";

import React from "react";
import { V3Panel } from "@/components/ui/8bit/v3-panel";
import { TeamSlot } from "@/components/team-slot";
import type { Pokemon } from "@/features/pokemon/pool";
import { openRandomSlots } from "@/features/pokemon/roll-random-team";

export type TeamPanelProps = {
  tone: "ally" | "opponent";
  title: string;
  team: Pokemon[];
  maxSlots?: number;
  columns?: 3 | 6;
  replace: boolean;
  onReplaceChange: (replace: boolean) => void;
  fromBox?: boolean;
  onFromBoxChange?: (fromBox: boolean) => void;
  randomCount: number;
  onRandomCountChange: (count: number) => void;
  onRandomize: () => void;
  onPickSlot: (index: number, mode: "add" | "replace") => void;
  onRemoveSlot: (index: number) => void;
  onMoveSlotPrevious: (index: number) => void;
  onMoveSlotNext: (index: number) => void;
  headerSubBar?: React.ReactNode;
  footer?: React.ReactNode;
};

export function TeamPanel({
  tone,
  title,
  team,
  maxSlots = 6,
  columns = 6,
  replace,
  onReplaceChange,
  fromBox = false,
  onFromBoxChange,
  randomCount,
  onRandomCountChange,
  onRandomize,
  onPickSlot,
  onRemoveSlot,
  onMoveSlotPrevious,
  onMoveSlotNext,
  headerSubBar,
  footer,
}: TeamPanelProps) {
  const isAlly = tone === "ally";
  const openSlots = openRandomSlots(team.length, replace, maxSlots);
  const effectiveRandomCount = Math.min(randomCount, openSlots);
  const drawNoun = fromBox ? "Pokémon da box" : "Pokémon";

  const accentBorder = isAlly ? "border-v3-blue" : "border-v3-red";
  const accentText = isAlly ? "text-v3-blue" : "text-v3-red";
  const accentHover = isAlly ? "hover:bg-v3-blue-soft" : "hover:bg-v3-red-soft";
  const accentCheckbox = isAlly ? "accent-v3-blue" : "accent-v3-red";

  const gridClass =
    columns === 6
      ? "grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.25rem),1fr))] gap-2.5"
      : "grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-2.5";

  return (
    <V3Panel
      data-slot="team-panel"
      data-tone={tone}
      tone="cream"
      headerTone={isAlly ? "blue" : "red"}
      headerTitle={title}
      headerRight={
        <span className="v3-font-mono text-[0.9375rem] font-semibold tabular-nums text-white">
          {team.length}/{maxSlots}
        </span>
      }
      className="flex w-full flex-col overflow-visible"
    >
      {/* Barra de controles: Substituir, Da box, Qtd, Aleatório + Ações de salvamento/limpar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b-2 border-v3-cream-2 bg-v3-cream px-4 py-2.5">
        <div
          data-tour="random"
          className="flex flex-wrap items-center gap-3"
        >
          <label
            data-slot="panel-replace-label"
            title="Marcado troca os Pokémon atuais. Desmarcado só preenche vagas livres."
            className="v3-font-mono flex cursor-pointer items-center gap-1.5 text-[0.8125rem] text-v3-ink"
          >
            <input
              type="checkbox"
              checked={replace}
              onChange={(event) => onReplaceChange(event.target.checked)}
              aria-label={
                isAlly
                  ? "Substituir os Pokémon que já estão no seu time"
                  : "Substituir os Pokémon que já estão na equipe inimiga"
              }
              className={`size-4 cursor-pointer ${accentCheckbox}`}
            />
            <span>Substituir</span>
          </label>

          {onFromBoxChange ? (
            <label
              title={
                fromBox
                  ? "Sorteia só os Pokémon marcados na sua box."
                  : "Sorteia na Pokédex inteira. Marque para usar só a sua box."
              }
              className="v3-font-mono flex cursor-pointer items-center gap-1.5 text-[0.8125rem] text-v3-ink"
            >
              <input
                type="checkbox"
                checked={fromBox}
                onChange={(event) => onFromBoxChange(event.target.checked)}
                aria-label={
                  isAlly
                    ? "Sortear só Pokémon da sua box"
                    : "Sortear só Pokémon da sua box na equipe inimiga"
                }
                className={`size-4 cursor-pointer ${accentCheckbox}`}
              />
              <span>Da box</span>
            </label>
          ) : null}

          <label className="v3-font-mono flex items-center gap-1.5 text-[0.8125rem] text-v3-ink-2">
            <span>Qtd</span>
            <select
              data-slot="panel-random-select"
              value={openSlots === 0 ? "" : effectiveRandomCount}
              disabled={openSlots === 0}
              aria-label={
                isAlly
                  ? "Quantidade de Pokémon aleatórios do seu time"
                  : "Quantidade de Pokémon aleatórios da equipe inimiga"
              }
              onChange={(event) => onRandomCountChange(Number(event.target.value))}
              className="v3-font-mono min-h-8 cursor-pointer rounded-none border-2 border-v3-ink bg-white px-2 py-0.5 text-[0.8125rem] font-semibold text-v3-ink disabled:cursor-not-allowed disabled:opacity-45"
            >
              {Array.from({ length: openSlots }, (_, index) => index + 1).map((count) => (
                <option key={count} value={count}>
                  {count}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            data-slot="panel-random-button"
            onClick={onRandomize}
            disabled={openSlots === 0}
            title={
              replace
                ? `Substituir ${isAlly ? "o time" : "a equipe"} por ${effectiveRandomCount} ${drawNoun}`
                : `Completar com até ${effectiveRandomCount} ${drawNoun}`
            }
            className={`v3-font-pixel inline-flex min-h-8 cursor-pointer items-center justify-center rounded-none border-2 ${accentBorder} bg-white px-3 py-1 text-[0.8125rem] font-bold tracking-[0.08em] uppercase ${accentText} ${accentHover} disabled:cursor-not-allowed disabled:opacity-45`}
          >
            ALEATÓRIO
          </button>
        </div>

        {headerSubBar ? (
          <div className="min-w-0">{headerSubBar}</div>
        ) : null}
      </div>

      {/* Grade de slots */}
      <div className="p-3 sm:p-4">
        <div className={gridClass}>
          {Array.from({ length: maxSlots }, (_, index) => {
            const pokemon = team[index] ?? null;
            return (
              <TeamSlot
                key={pokemon?.id ?? `empty-${tone}-${index}`}
                pokemon={pokemon}
                index={index}
                tone={tone}
                canMovePrevious={pokemon !== null && index > 0}
                canMoveNext={pokemon !== null && index < team.length - 1}
                onPick={() => onPickSlot(index, pokemon ? "replace" : "add")}
                onRemove={() => onRemoveSlot(index)}
                onMovePrevious={() => onMoveSlotPrevious(index)}
                onMoveNext={() => onMoveSlotNext(index)}
              />
            );
          })}
        </div>
      </div>

      {footer ? <div className="relative z-20 shrink-0">{footer}</div> : null}
    </V3Panel>
  );
}
