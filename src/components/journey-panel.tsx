"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { CardAccordion } from "@/components/card-accordion";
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

  const gameLabel = selection.gameId
    ? JOURNEY_GAMES.find((game) => game.id === selection.gameId)?.label
    : "Nenhum";
  const starterLabel = JOURNEY_STARTERS.find((starter) => starter.id === selection.starterId)?.label;
  const checkpointLabel = selection.checkpointId
    ? JOURNEY_CHECKPOINTS.find((checkpoint) => checkpoint.id === selection.checkpointId)?.label
    : selection.gameId
      ? "Pokédex inteira"
      : null;
  const battle = JOURNEY_BATTLES.find((item) => item.id === selection.battleId);
  const journeySummary = [
    gameLabel,
    starterLabel,
    checkpointLabel,
    mode === "opponent" ? (battle ? `${battle.label} · ${battle.detail}` : "Montar na mão") : null,
  ]
    .filter((part): part is string => Boolean(part))
    .join(" · ");

  return (
    <CardAccordion
      title="Jornada"
      summary={journeySummary}
      className={
        night
          ? "border-4 border-v3-ink bg-v3-night-2 text-v3-cream v3-bevel-night"
          : "border-4 border-v3-ink bg-v3-cream text-v3-ink"
      }
      titleClassName={night ? "text-v3-gold" : "text-v3-ink"}
      summaryClassName={night ? "text-v3-cream/80" : "text-v3-ink-2"}
    >
      <ChoiceRow label="Jogo">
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
          <ChoiceRow label="Meu inicial">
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
          <ChoiceRow label="Onde eu estou">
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
            <AgainstAccordion
              night={night}
              summary={battle ? `${battle.label} · ${battle.detail}` : "Montar na mão"}
            >
              <ChoiceButton
                night={night}
                pressed={selection.battleId === null}
                onClick={() => choose(clearBattle(selection))}
              >
                Montar na mão
              </ChoiceButton>
              <div className={BATTLE_GRID_CLASS}>
                {JOURNEY_BATTLES.filter((item) => !item.id.startsWith("blue-")).map((item) => (
                  <ChoiceButton
                    key={item.id}
                    night={night}
                    pressed={selection.battleId === item.id}
                    onClick={() => chooseBattle(item.id)}
                    sprite={item.sprite}
                    detail={item.detail}
                  >
                    {item.label}
                  </ChoiceButton>
                ))}
              </div>
              <BlueAccordion night={night} selection={selection} onFight={chooseBattle} />
            </AgainstAccordion>
          ) : null}
        </>
      ) : null}
    </CardAccordion>
  );
}

const BLUE_FIGHTS = JOURNEY_BATTLES.filter((battle) => battle.id.startsWith("blue-"));
const BATTLE_GRID_CLASS =
  "grid grid-cols-1 gap-1.5 @[18rem]:grid-cols-2 @[34rem]:grid-cols-3 @[46rem]:grid-cols-4";
const BATTLE_SPRITE_CLASS = "pixelated size-12 shrink-0 @[34rem]:size-16";

function AgainstAccordion({
  night,
  summary,
  children,
}: {
  night: boolean;
  summary: string;
  children: ReactNode;
}) {
  const face = night
    ? "border-v3-cream/25 bg-v3-night text-v3-cream"
    : "border-v3-ink/30 bg-white text-v3-ink";
  return (
    <details className="@container group/against mt-2.5">
      <summary
        onClick={() => playRetroSelectSound()}
        className={`flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 border-2 px-2.5 py-1.5 [&::-webkit-details-marker]:hidden ${face}`}
      >
        <span className="min-w-0">
          <span className="v3-caption block text-[0.75rem] font-semibold uppercase">Contra quem</span>
          <span className="v3-font-pixel block truncate text-[0.75rem] font-bold uppercase">{summary}</span>
        </span>
        <span aria-hidden="true" className="v3-font-pixel shrink-0 group-open/against:hidden">▾</span>
        <span aria-hidden="true" className="v3-font-pixel hidden shrink-0 group-open/against:inline">▴</span>
      </summary>
      <div className="mt-1.5 flex flex-col gap-1.5">{children}</div>
    </details>
  );
}

function BlueAccordion({
  night,
  selection,
  onFight,
}: {
  night: boolean;
  selection: JourneySelection;
  onFight: (battleId: (typeof JOURNEY_BATTLES)[number]["id"]) => void;
}) {
  const fight = BLUE_FIGHTS.find((battle) => battle.id === selection.battleId) ?? BLUE_FIGHTS[0];
  if (!fight) return null;
  const selected = selection.battleId === fight.id;
  const face = selected
    ? "border-v3-ink bg-v3-gold text-v3-ink"
    : night
      ? "border-v3-cream/25 bg-v3-night text-v3-cream"
      : "border-v3-ink/30 bg-white text-v3-ink";

  return (
    <details className="group/blue">
      <summary
        onClick={() => playRetroSelectSound()}
        className={`flex min-h-11 cursor-pointer list-none items-center gap-2 border-2 px-2.5 py-1.5 [&::-webkit-details-marker]:hidden ${face}`}
      >
        <Image
          src={fight.sprite}
          alt=""
          width={64}
          height={64}
          loading="eager"
          className={`pointer-events-none ${BATTLE_SPRITE_CLASS}`}
        />
        <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
          <span className="v3-font-pixel text-[0.75rem] font-bold uppercase">Blue</span>
          <span className="text-[0.625rem] font-semibold tracking-normal normal-case">{fight.detail}</span>
          {selection.starterId ? null : (
            <span className="text-[0.625rem] font-semibold tracking-normal normal-case">
              Escolha o inicial para usar esta luta.
            </span>
          )}
        </span>
        <span aria-hidden="true" className="v3-font-pixel shrink-0 group-open/blue:hidden">▾</span>
        <span aria-hidden="true" className="v3-font-pixel hidden shrink-0 group-open/blue:inline">▴</span>
      </summary>
      <div className={`mt-1.5 ${BATTLE_GRID_CLASS}`}>
        {BLUE_FIGHTS.map((item) => (
          <ChoiceButton
            key={item.id}
            night={night}
            pressed={selection.battleId === item.id}
            onClick={() => onFight(item.id)}
            sprite={item.sprite}
            detail={item.detail}
          >
            Blue
          </ChoiceButton>
        ))}
      </div>
    </details>
  );
}

function ChoiceRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mt-2.5 flex flex-col gap-1.5">
      <span className="v3-caption text-[0.75rem] font-semibold uppercase">{label}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function ChoiceButton({
  night,
  pressed,
  onClick,
  sprite,
  detail,
  children,
}: {
  night: boolean;
  pressed: boolean;
  onClick: () => void;
  sprite?: string;
  detail?: string;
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
      className={`v3-font-pixel flex min-h-11 cursor-pointer items-center gap-1.5 rounded-none border-2 px-2 py-1.5 text-left text-[0.75rem] font-bold uppercase transition-colors @[34rem]:gap-2 @[34rem]:px-2.5 ${sprite ? "w-full" : ""} ${face}`}
    >
      {sprite ? (
        <Image
          src={sprite}
          alt=""
          width={64}
          height={64}
          loading="eager"
          className={BATTLE_SPRITE_CLASS}
        />
      ) : null}
      <span className="flex min-w-0 flex-col items-start gap-0.5">
        <span>{children}</span>
        {detail ? (
          <span className="text-[0.625rem] leading-tight font-semibold tracking-normal normal-case">
            {detail}
          </span>
        ) : null}
      </span>
    </button>
  );
}
