"use client";

import React from "react";
import { Dices } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/8bit/card";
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

  const colors = isAlly
    ? {
        cardBorder: "border-blue-600",
        headerBorder: "border-blue-600/30",
        headerBg: "bg-blue-600/10",
        dot: "bg-blue-600",
        text: "text-blue-600 dark:text-blue-400",
        accent: "accent-blue-600",
        controlBorder: "border-blue-600/40",
        hoverBg: "hover:bg-blue-600/20",
      }
    : {
        cardBorder: "border-red-600",
        headerBorder: "border-red-600/30",
        headerBg: "bg-red-600/10",
        dot: "bg-red-600",
        text: "text-red-600 dark:text-red-400",
        accent: "accent-red-600",
        controlBorder: "border-red-600/40",
        hoverBg: "hover:bg-red-600/20",
      };

  return (
    <Card data-slot="team-panel" data-tone={tone} className={`flex h-auto w-full flex-col gap-0! overflow-hidden border-4 py-0! lg:h-full lg:min-h-0 ${colors.cardBorder} bg-card shadow-xl`}>
      <CardHeader data-slot="panel-header" className={`flex shrink-0 flex-col items-stretch gap-2 border-b-2 ${colors.headerBorder} ${colors.headerBg} py-2 sm:py-3`}>
        <div className="flex min-w-0 items-center gap-2">
          <span
            data-slot="panel-dot"
            aria-hidden="true"
            className={`size-3 shrink-0 ${colors.dot}`}
          />
          <CardTitle
            data-slot="panel-title"
            className={`truncate text-xs sm:text-base retro ${colors.text}`}
          >
            {title}
          </CardTitle>
        </div>

        <div data-tour="random" className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
          <label
            data-slot="panel-replace-label"
            title="Marcado troca os Pokémon atuais. Desmarcado só preenche vagas livres."
            className={`flex cursor-pointer items-center gap-1 retro text-[0.5rem] ${colors.text}`}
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
              className={`size-3 ${colors.accent}`}
            />
            <span>SUBSTITUIR</span>
          </label>

          {onFromBoxChange ? (
            <label
              title={
                fromBox
                  ? "Sorteia só os Pokémon marcados na sua box."
                  : "Sorteia na Pokédex inteira. Marque para usar só a sua box."
              }
              className={`flex cursor-pointer items-center gap-1 retro text-[0.5rem] ${colors.text}`}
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
                className={`size-3 ${colors.accent}`}
              />
              <span>DA BOX</span>
            </label>
          ) : null}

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
            className={`h-8 cursor-pointer border ${colors.controlBorder} bg-background px-1 retro text-[0.5625rem] sm:h-6 ${colors.text} disabled:cursor-not-allowed disabled:opacity-40`}
          >
            {Array.from({ length: openSlots }, (_, index) => index + 1).map((count) => (
              <option key={count} value={count}>
                {count}
              </option>
            ))}
          </select>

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
            className={`flex h-8 cursor-pointer items-center gap-1 border ${colors.controlBorder} px-1.5 ${colors.hoverBg} ${colors.text} retro text-[0.5625rem] disabled:cursor-not-allowed disabled:opacity-40 sm:h-6`}
          >
            <Dices className="size-3" />
            <span className="hidden sm:inline">ALEATÓRIO</span>
          </button>

          <span className="text-[0.625rem] retro font-bold text-muted-foreground">
            {team.length}/{maxSlots}
          </span>
        </div>
      </CardHeader>

      {headerSubBar}

      <CardContent className="flex flex-col p-2 sm:p-2.5 lg:min-h-0 lg:flex-1">
        <div className="grid w-full grid-cols-2 gap-1.5 sm:grid-cols-3 sm:gap-2 lg:h-full lg:min-h-0 lg:grid-rows-2">
          {Array.from({ length: maxSlots }, (_, index) => {
            const pokemon = team[index] ?? null;
            return (
              <div
                key={pokemon?.id ?? `empty-${tone}-${index}`}
                className="flex min-w-0 items-center justify-center lg:h-full lg:min-h-0 lg:[container-type:size]"
              >
                <TeamSlot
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
              </div>
            );
          })}
        </div>
      </CardContent>

      {footer ? <div className="relative z-20 shrink-0">{footer}</div> : null}
    </Card>
  );
}
