"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import { pokemonFromIds } from "@/features/teams/use-team-library";
import type { Pokemon } from "@/features/pokemon/pool";
import {
  JOURNEY_BATTLES,
  JOURNEY_CHECKPOINTS,
  JOURNEY_GAMES,
  JOURNEY_NONE,
  JOURNEY_STARTERS,
  clearBattle,
  selectBattle,
  selectCheckpoint,
  selectGame,
  selectStarter,
  teamIdsForBattle,
  type JourneySelection,
} from "@/features/journey/journey";
import { useJourney, writeJourney } from "@/features/journey/use-journey";
import { playRetroConfirmSound, playRetroSelectSound } from "@/features/audio/sound-effects";
import { FilterCarousel } from "@/components/filter-carousel";

type JourneyPanelProps = {
  tone: "cream" | "night";
  mode: "complement" | "opponent";
  onApplyBattle: (team: Pokemon[]) => void;
};

export function JourneyPanel({ tone, mode, onApplyBattle }: JourneyPanelProps) {
  const selection = useJourney();
  const night = tone === "night";

  function choose(next: JourneySelection) {
    playRetroSelectSound();
    writeJourney(next);
  }

  function chooseBattle(battleId: (typeof JOURNEY_BATTLES)[number]["id"]) {
    const battle = JOURNEY_BATTLES.find((item) => item.id === battleId);
    if (!battle || !selection.gameId) return;
    const teamIds = teamIdsForBattle(battle.id, selection.starterId);
    if (!teamIds) {
      playRetroSelectSound();
      return;
    }
    playRetroConfirmSound();
    writeJourney({ ...selectBattle(battle.id, selection.gameId), starterId: selection.starterId });
    onApplyBattle(pokemonFromIds(teamIds));
  }

  return (
    <section
      aria-label="Jornada"
      className={
        night
          ? "rounded-none border-4 border-v3-ink bg-v3-night-2 p-3.5 text-v3-cream v3-bevel-night"
          : "rounded-none border-4 border-v3-ink bg-v3-cream p-3.5 text-v3-ink"
      }
    >
      <h2
        className={`v3-font-pixel mb-2.5 text-[0.875rem] font-bold tracking-[0.1em] uppercase ${
          night ? "text-v3-gold" : "text-v3-ink"
        }`}
      >
        Jornada
      </h2>
      <ChoiceRow label="Jogo" night={night}>
        <ChoiceButton
          night={night}
          pressed={selection.gameId === null}
          onClick={() => choose(JOURNEY_NONE)}
        >
          Nenhum
        </ChoiceButton>
        {JOURNEY_GAMES.map((game) => (
          <ChoiceButton
            key={game.id}
            night={night}
            pressed={selection.gameId === game.id}
            onClick={() => {
              if (selection.gameId === game.id) return;
              choose(selectGame(game.id, selection));
            }}
          >
            {game.label}
          </ChoiceButton>
        ))}
      </ChoiceRow>

      {selection.gameId ? (
        <>
          <ChoiceRow label="Meu inicial" night={night}>
            {JOURNEY_STARTERS.map((starter) => (
              <ChoiceButton
                key={starter.id}
                night={night}
                pressed={selection.starterId === starter.id}
                onClick={() => {
                  if (selection.starterId === starter.id) return;
                  const next = selectStarter(selection, starter.id);
                  choose(next);
                  if (!next.battleId) return;
                  const teamIds = teamIdsForBattle(next.battleId, next.starterId);
                  if (teamIds && teamIds.length > 0) onApplyBattle(pokemonFromIds(teamIds));
                }}
              >
                {starter.label}
              </ChoiceButton>
            ))}
          </ChoiceRow>
          <ChoiceRow label="Onde eu estou" night={night}>
            <ChoiceButton
              night={night}
              pressed={selection.checkpointId === null}
              onClick={() => choose(selectCheckpoint(selection, null))}
            >
              Pokédex inteira
            </ChoiceButton>
            {JOURNEY_CHECKPOINTS.map((checkpoint) => (
              <ChoiceButton
                key={checkpoint.id}
                night={night}
                pressed={selection.checkpointId === checkpoint.id}
                onClick={() => choose(selectCheckpoint(selection, checkpoint.id))}
              >
                {checkpoint.label}
              </ChoiceButton>
            ))}
          </ChoiceRow>
          {mode === "opponent" ? (
            <>
              <ChoiceRow label="Contra quem" night={night}>
              <ChoiceButton
                night={night}
                wide
                pressed={selection.battleId === null}
                onClick={() => choose(clearBattle(selection))}
              >
                Montar na mão
              </ChoiceButton>
                {JOURNEY_BATTLES.filter((battle) => !battle.id.startsWith("blue-")).map((battle) => (
                  <ChoiceButton
                    key={battle.id}
                    night={night}
                    pressed={selection.battleId === battle.id}
                    onClick={() => chooseBattle(battle.id)}
                    sprite={battle.sprite}
                    detail={battle.detail}
                  >
                    {battle.label}
                  </ChoiceButton>
                ))}
              </ChoiceRow>
              <BlueCarousel
                night={night}
                selection={selection}
                onFight={chooseBattle}
              />
            </>
          ) : null}
        </>
      ) : null}
    </section>
  );
}

const BLUE_FIGHTS = JOURNEY_BATTLES.filter((battle) => battle.id.startsWith("blue-"));

function BlueCarousel({
  night,
  selection,
  onFight,
}: {
  night: boolean;
  selection: JourneySelection;
  onFight: (battleId: (typeof JOURNEY_BATTLES)[number]["id"]) => void;
}) {
  const selected = BLUE_FIGHTS.findIndex((battle) => battle.id === selection.battleId);
  const [index, setIndex] = useState(selected >= 0 ? selected : 0);
  const [trackedBattle, setTrackedBattle] = useState(selection.battleId);
  if (trackedBattle !== selection.battleId) {
    setTrackedBattle(selection.battleId);
    if (selected >= 0) setIndex(selected);
  }

  const fight = BLUE_FIGHTS[index];
  if (!fight) return null;
  const pressed = selection.battleId === fight.id;
  const face = pressed
    ? "border-v3-ink bg-v3-gold text-v3-ink"
    : night
      ? "border-v3-cream/25 bg-v3-night text-v3-cream"
      : "border-v3-ink/30 bg-white text-v3-ink";
  const arrow = night
    ? "border-v3-cream/25 bg-v3-night text-v3-cream hover:border-v3-cream"
    : "border-v3-ink/30 bg-white text-v3-ink hover:border-v3-ink";

  function step(direction: -1 | 1) {
    playRetroSelectSound();
    setIndex((current) => (current + direction + BLUE_FIGHTS.length) % BLUE_FIGHTS.length);
  }

  return (
    <div className="basis-full">
      <div className="mt-1 flex items-stretch gap-1.5">
        <button
          type="button"
          aria-label="Luta anterior do Blue"
          onClick={() => step(-1)}
          className={`v3-font-pixel flex min-h-11 w-11 shrink-0 cursor-pointer items-center justify-center border-2 text-[1rem] ${arrow}`}
        >
          ‹
        </button>
        <button
          type="button"
          aria-pressed={pressed}
          onClick={() => onFight(fight.id)}
          className={`v3-font-pixel flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 border-2 px-2.5 py-1.5 text-left text-[0.75rem] font-bold uppercase ${face}`}
        >
          <Image
            src={fight.sprite}
            alt=""
            width={80}
            height={80}
            className="pixelated pointer-events-none h-20 w-20 shrink-0"
          />
          <span className="flex min-w-0 flex-col items-start gap-0.5">
            <span>Blue</span>
            <span className="text-[0.625rem] font-semibold tracking-normal normal-case">
              {fight.detail}
            </span>
            <span className="text-[0.625rem] font-semibold tracking-normal normal-case">
              {index + 1} de {BLUE_FIGHTS.length}
            </span>
            {selection.starterId ? null : (
              <span className="text-[0.625rem] font-semibold tracking-normal normal-case">
                Escolha o inicial para usar esta luta.
              </span>
            )}
          </span>
        </button>
        <button
          type="button"
          aria-label="Próxima luta do Blue"
          onClick={() => step(1)}
          className={`v3-font-pixel flex min-h-11 w-11 shrink-0 cursor-pointer items-center justify-center border-2 text-[1rem] ${arrow}`}
        >
          ›
        </button>
      </div>
    </div>
  );
}

function ChoiceRow({
  label,
  night,
  children,
}: {
  label: string;
  night: boolean;
  children: ReactNode;
}) {
  const arrow = night
    ? "border-v3-cream/25 bg-v3-night text-v3-cream hover:border-v3-cream"
    : "border-v3-ink/30 bg-white text-v3-ink hover:border-v3-ink";
  return (
    <div className="mt-2.5 flex min-w-0 flex-col gap-1.5">
      <span className="v3-caption text-[0.75rem] font-semibold uppercase">{label}</span>
      <FilterCarousel label={label} arrowClassName={arrow}>
        {children}
      </FilterCarousel>
    </div>
  );
}

function ChoiceButton({
  night,
  pressed,
  onClick,
  sprite,
  detail,
  wide = false,
  children,
}: {
  night: boolean;
  pressed: boolean;
  onClick: () => void;
  sprite?: string;
  detail?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  const face = pressed
    ? "border-v3-ink bg-v3-gold text-v3-ink"
    : night
      ? "border-v3-cream/25 bg-v3-night text-v3-cream hover:border-v3-cream"
      : "border-v3-ink/30 bg-white text-v3-ink hover:border-v3-ink";
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`v3-font-pixel flex min-h-11 shrink-0 snap-start cursor-pointer items-center gap-2 rounded-none border-2 px-2.5 py-1.5 text-left text-[0.75rem] font-bold uppercase transition-colors ${sprite || wide ? "min-w-full basis-full" : ""} ${face}`}
    >
      {sprite ? (
        <Image
          src={sprite}
          alt=""
          width={80}
          height={80}
          loading="eager"
          className="pixelated h-20 w-20 shrink-0"
        />
      ) : null}
      <span className="flex flex-col items-start gap-0.5">
        <span>{children}</span>
        {detail ? (
          <span className="text-[0.625rem] font-semibold tracking-normal normal-case">{detail}</span>
        ) : null}
      </span>
    </button>
  );
}
