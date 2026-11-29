"use client";

import type { ReactNode } from "react";
import { pokemonFromIds } from "@/features/teams/use-team-library";
import type { Pokemon } from "@/features/pokemon/pool";
import {
  BROCK_TEAM_IDS,
  JOURNEY_BATTLES,
  JOURNEY_CHECKPOINTS,
  JOURNEY_GAMES,
  JOURNEY_NONE,
  clearBattle,
  selectBattle,
  selectCheckpoint,
  selectGame,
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
  const brock = JOURNEY_BATTLES[0];
  const forest = JOURNEY_CHECKPOINTS[0];

  function choose(next: JourneySelection) {
    playRetroSelectSound();
    writeJourney(next);
  }

  function chooseBrock() {
    playRetroConfirmSound();
    writeJourney(selectBattle("brock"));
    onApplyBattle(pokemonFromIds(BROCK_TEAM_IDS));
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
              choose(selectGame(game.id));
            }}
          >
            {game.label}
          </ChoiceButton>
        ))}
      </ChoiceRow>

      {selection.gameId ? (
        <>
          <ChoiceRow label="Onde eu estou">
            <ChoiceButton
              night={night}
              pressed={selection.checkpointId === null}
              onClick={() => choose(selectCheckpoint(selection, null))}
            >
              Pokédex inteira
            </ChoiceButton>
            <ChoiceButton
              night={night}
              pressed={selection.checkpointId === forest.id}
              onClick={() => choose(selectCheckpoint(selection, forest.id))}
            >
              {forest.label}
            </ChoiceButton>
          </ChoiceRow>
          {mode === "opponent" ? (
            <ChoiceRow label="Contra quem">
              <ChoiceButton
                night={night}
                pressed={selection.battleId === null}
                onClick={() => choose(clearBattle(selection))}
              >
                Montar na mão
              </ChoiceButton>
              <ChoiceButton night={night} pressed={selection.battleId === brock.id} onClick={chooseBrock}>
                {brock.label} · {brock.detail}
              </ChoiceButton>
            </ChoiceRow>
          ) : null}
        </>
      ) : null}
    </section>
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
  children,
}: {
  night: boolean;
  pressed: boolean;
  onClick: () => void;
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
      className={`v3-font-pixel min-h-11 cursor-pointer rounded-none border-2 px-2.5 py-1.5 text-left text-[0.75rem] font-bold uppercase transition-colors ${face}`}
    >
      {children}
    </button>
  );
}
