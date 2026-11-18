"use client";

import React from "react";
import { Dices } from "lucide-react";
import { Button } from "@/components/ui/8bit/button";
import { TeamSlot } from "@/components/team-slot";
import type { Pokemon } from "@/features/pokemon/pool";
import { openRandomSlots } from "@/features/pokemon/roll-random-team";

export type TeamPanelProps = {
  tone: "ally" | "opponent";
  title: string;
  team: Pokemon[];
  maxSlots?: number;
  replace: boolean;
  onReplaceChange: (replace: boolean) => void;
  fromBox?: boolean;
  onFromBoxChange?: (fromBox: boolean) => void;
  randomCount: number;
  onRandomCountChange: (count: number) => void;
  onRandomize: () => void;
  onClear?: () => void;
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
  replace,
  onReplaceChange,
  fromBox = false,
  onFromBoxChange,
  randomCount,
  onRandomCountChange,
  onRandomize,
  onClear,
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

  return (
    <section
      data-slot="team-panel"
      data-tone={tone}
      className={`flex h-full w-full flex-col justify-between gap-4 px-4 py-5 text-white sm:px-7 sm:py-6 ${
        isAlly ? "bg-blue-600" : "bg-red-600"
      }`}
    >
      {/* Panel Header */}
      <div
        data-slot="panel-header"
        className="flex flex-wrap items-center justify-between gap-2.5"
      >
        <div className="flex min-w-0 flex-wrap items-baseline gap-2.5">
          <h2
            data-slot="panel-title"
            className="text-lg font-bold tracking-wide retro text-white sm:text-xl"
          >
            {title}
          </h2>
          <span className="text-[0.5625rem] retro text-white/85 sm:text-[0.625rem]">
            {team.length} de {maxSlots} {isAlly ? "no time" : "na equipe inimiga"}
          </span>
        </div>

        {headerSubBar ? <div className="min-w-0 max-w-full">{headerSubBar}</div> : null}
      </div>

      {/* 6 Slots Grid */}
      <div className="grid w-full grid-cols-3 gap-2.5 sm:grid-cols-6 sm:gap-3">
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

      {/* Action Buttons & Coverage Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div
          data-tour="random"
          className="flex flex-wrap items-center gap-2.5"
        >
          {onFromBoxChange ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={fromBox}
              onClick={() => onFromBoxChange(!fromBox)}
              title={
                fromBox
                  ? "Sorteia só os Pokémon marcados na sua box."
                  : "Sorteia na Pokédex inteira. Clique para usar só a sua box."
              }
              className={`h-8 cursor-pointer px-3 text-[0.5625rem] retro ${
                fromBox
                  ? "bg-yellow-400 font-bold text-zinc-950 hover:bg-yellow-300 dark:bg-yellow-400 dark:text-zinc-950 dark:hover:bg-yellow-300"
                  : "bg-background text-foreground hover:bg-muted dark:bg-card dark:text-card-foreground"
              }`}
            >
              Da box
            </Button>
          ) : null}

          <Button
            type="button"
            variant="outline"
            size="sm"
            data-slot="panel-random-button"
            onClick={onRandomize}
            disabled={openSlots === 0}
            title={
              replace
                ? `Substituir ${isAlly ? "o time" : "a equipe"} por ${effectiveRandomCount} ${drawNoun}`
                : `Completar com até ${effectiveRandomCount} ${drawNoun}`
            }
            className="h-8 cursor-pointer gap-1.5 bg-background px-3 text-[0.5625rem] text-foreground retro hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 dark:bg-card dark:text-card-foreground"
          >
            <Dices className="size-3.5" />
            <span>Aleatório</span>
          </Button>

          {onClear ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClear}
              disabled={team.length === 0}
              className="h-8 cursor-pointer px-3 text-[0.5625rem] bg-background text-foreground retro hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 dark:bg-card dark:text-card-foreground"
            >
              Limpar
            </Button>
          ) : null}

          <div className="flex items-center gap-2 pl-1">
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
              className="h-7 cursor-pointer border-2 border-foreground bg-background px-1.5 text-[0.5625rem] font-bold retro text-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              {Array.from({ length: openSlots }, (_, index) => index + 1).map((count) => (
                <option key={count} value={count}>
                  {count}
                </option>
              ))}
            </select>

            <label
              data-slot="panel-replace-label"
              title="Marcado troca os Pokémon atuais. Desmarcado só preenche vagas livres."
              className="flex cursor-pointer items-center gap-1 text-[0.5rem] retro text-white/95"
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
                className="size-3.5 accent-yellow-400"
              />
              <span>Substituir</span>
            </label>
          </div>
        </div>

        {footer ? <div className="relative z-20 shrink-0">{footer}</div> : null}
      </div>
    </section>
  );
}
