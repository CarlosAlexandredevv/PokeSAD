"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Image from "@/components/accessible-image";
import { V3Panel } from "@/components/ui/8bit/v3-panel";
import { Button } from "@/components/ui/8bit/button";
import { TypeChip } from "@/components/ui/8bit/type-chip";
import { useToast } from "@/components/ui/retro-toast";
import { getBattleStateAction, submitBattleActionAction } from "@/actions/battle/actions";
import { battlePerspective, preferNewerBattleState } from "@/features/battle/view-state";
import type { BattleAction, BattlePokemon, BattleState } from "@/features/battle/types";
import { playRetroSelectSound } from "@/features/audio/sound-effects";

export type BattleArenaProps = {
  matchId: string;
  myUserId?: string;
  onExit: () => void;
};

function HpBar({ current, max }: { current: number; max: number }) {
  const percent = Math.max(0, Math.min(100, Math.round((current / max) * 100)));
  const fill = percent > 50 ? "bg-v3-green" : percent > 20 ? "bg-v3-gold" : "bg-v3-red";

  return (
    <div className="flex w-full flex-col gap-1">
      <div className="flex items-center justify-between">
        <span className="v3-font-pixel text-[0.75rem] font-bold text-v3-red">HP</span>
        <span className="v3-font-mono text-[0.75rem] font-bold text-v3-ink tabular-nums">
          {current}/{max}
        </span>
      </div>
      <div
        className="h-3 w-full border-2 border-v3-ink bg-v3-night"
        role="meter"
        aria-valuenow={current}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-label={`HP ${percent}%`}
      >
        <div className={`h-full ${fill}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

function PartyPips({ team }: { team: BattlePokemon[] }) {
  return (
    <div className="flex gap-1" aria-label="Pokémon do time">
      {team.map((poke, index) => (
        <span
          key={`${poke.id}-${index}`}
          title={`${poke.name}: ${poke.fainted ? "desmaiado" : "pronto"}`}
          className={`size-3 border border-v3-ink ${poke.fainted ? "pvp-ball-fainted" : "pvp-ball"}`}
        />
      ))}
    </div>
  );
}

function FighterSprite({
  pokemon,
  shaking,
  large,
}: {
  pokemon: BattlePokemon;
  shaking: boolean;
  large?: boolean;
}) {
  return (
    <div className={`flex shrink-0 flex-col items-center ${large ? "w-36 sm:w-44" : "w-28 sm:w-36"}`}>
      <Image
        src={pokemon.sprite}
        alt={pokemon.name}
        width={large ? 144 : 112}
        height={large ? 144 : 112}
        className={`pixelated object-contain ${large ? "size-32 sm:size-40" : "size-24 sm:size-32"} ${
          shaking ? "pvp-shake" : ""
        } ${pokemon.fainted ? "opacity-40 grayscale" : ""}`}
      />
      <div className="pvp-platform -mt-2 w-full" aria-hidden="true" />
    </div>
  );
}

export function BattleArena({ matchId, myUserId, onExit }: BattleArenaProps) {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const [state, setState] = useState<BattleState | null>(null);
  const [isSolo, setIsSolo] = useState(false);
  const [isWaitingOpponent, setIsWaitingOpponent] = useState(false);
  const [viewMode, setViewMode] = useState<"moves" | "switch" | "logs">("moves");
  const [shakeTarget, setShakeTarget] = useState<"player" | "enemy" | null>(null);
  const stateRef = useRef<BattleState | null>(null);

  const publishState = useCallback((incoming: BattleState, waiting: boolean) => {
    const next = preferNewerBattleState(stateRef.current, incoming);
    if (stateRef.current && next === stateRef.current && incoming !== stateRef.current) return;
    if (stateRef.current && incoming.turn > stateRef.current.turn) {
      setShakeTarget("enemy");
      setTimeout(() => setShakeTarget(null), 500);
    }
    stateRef.current = next;
    setState(next);
    setIsWaitingOpponent(waiting);
  }, []);

  // Sync state & Polling loop
  useEffect(() => {
    let active = true;

    async function fetchState() {
      try {
        const res = await getBattleStateAction(matchId);
        if (!active || !res.ok) return;
        publishState(res.state, Boolean(res.isWaitingForOpponent));
        setIsSolo(Boolean(res.isSolo));
      } catch {
        // silencioso
      }
    }

    void fetchState();
    const interval = setInterval(() => {
      if (stateRef.current?.status !== "finished") {
        void fetchState();
      }
    }, 1500);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [matchId, publishState]);

  if (!state) {
    return (
      <div className="flex h-96 w-full flex-col items-center justify-center p-8">
        <div className="size-10 animate-spin border-4 border-v3-cream border-t-v3-gold" />
        <p className="v3-font-pixel mt-4 text-center text-[0.875rem] text-v3-cream uppercase">
          Conectando à arena...
        </p>
      </div>
    );
  }

  const perspective = battlePerspective(state, myUserId);
  if (!perspective) {
    return (
      <div className="mx-auto flex min-h-80 w-full max-w-lg flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="v3-font-pixel text-[0.875rem] text-v3-cream uppercase">
          Não foi possível identificar seu treinador nesta batalha.
        </p>
        <Button type="button" v3Tone="cream" className="min-h-11" onClick={onExit}>
          Sair
        </Button>
      </div>
    );
  }

  const player = perspective === "host" ? state.host : state.guest;
  const opponent = perspective === "host" ? state.guest : state.host;

  const playerActive = player.team[player.activeIndex] || player.team[0];
  const opponentActive = opponent.team[opponent.activeIndex] || opponent.team[0];

  const isFinished = state.status === "finished";
  const isWinner = state.winnerUserId === player.userId;

  function handleAction(action: BattleAction) {
    if (isPending || isWaitingOpponent || isFinished) return;
    playRetroSelectSound();

    startTransition(async () => {
      const res = await submitBattleActionAction({ matchId, action });
      if (res.ok) {
        publishState(res.state, !res.turnExecuted);
        if (!res.turnExecuted) {
          toast.info("Ação registrada! Aguardando oponente...");
        } else {
          setShakeTarget("player");
          setTimeout(() => setShakeTarget(null), 500);
        }
      } else {
        toast.error(res.error);
      }
    });
  }

  function leaveBattle() {
    if (stateRef.current?.status === "finished") {
      onExit();
      return;
    }
    startTransition(async () => {
      await submitBattleActionAction({ matchId, action: { type: "forfeit" } });
      onExit();
    });
  }

  const prompt = isWaitingOpponent
    ? "Aguardando a decisão do adversário."
    : state.logs.at(-1)?.text ?? `O que ${playerActive.name.toUpperCase()} deve fazer?`;

  const resultTitle = isWinner ? "Vitória" : state.winnerUserId ? "Derrota" : "Empate";
  const resultCopy = isWinner
    ? `${player.trainerName}, o time ficou de pé.`
    : state.winnerUserId
      ? "O oponente levou esta luta."
      : "Os dois times caíram juntos.";

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 p-2 sm:p-4">
      <header className="flex flex-wrap items-center justify-between gap-2 border-4 border-v3-ink bg-v3-night px-3 py-2 text-v3-cream">
        <div className="flex min-w-0 items-center gap-2">
          <Button type="button" v3Tone="cream" size="sm" className="min-h-11" onClick={leaveBattle}>
            Sair
          </Button>
          <p className="v3-font-pixel truncate text-[0.75rem] text-v3-gold uppercase sm:text-[0.875rem]">
            Turno {state.turn}
            <span className="text-v3-cream"> · {isSolo ? "Treino" : "Duelo"}</span>
          </p>
        </div>
        <Button
          type="button"
          v3Tone="night"
          size="sm"
          className="min-h-11"
          onClick={() => setViewMode(viewMode === "logs" ? "moves" : "logs")}
        >
          {viewMode === "logs" ? "Campo" : "Histórico"}
        </Button>
      </header>

      <section className="pvp-field relative flex min-h-[22rem] flex-col justify-between gap-6 overflow-hidden border-4 border-v3-ink p-3 sm:min-h-[26rem] sm:p-6">
        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="w-full border-4 border-v3-ink bg-v3-cream p-3 text-v3-ink sm:max-w-xs">
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <p className="v3-font-pixel truncate text-[0.875rem] font-bold uppercase">{opponentActive.name}</p>
              <span className="v3-font-mono shrink-0 text-[0.75rem] font-bold">Nv.50</span>
            </div>
            <div className="mb-2 flex flex-wrap gap-1">
              {opponentActive.types.map((type) => (
                <TypeChip key={type} type={type} />
              ))}
            </div>
            <HpBar current={opponentActive.currentHp} max={opponentActive.maxHp} />
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="v3-caption truncate text-v3-ink">{opponent.trainerName}</span>
              <PartyPips team={opponent.team} />
            </div>
          </div>
          <FighterSprite pokemon={opponentActive} shaking={shakeTarget === "enemy"} />
        </div>

        <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-end sm:justify-between">
          <FighterSprite pokemon={playerActive} shaking={shakeTarget === "player"} large />
          <div className="w-full border-4 border-v3-ink bg-v3-cream p-3 text-v3-ink sm:max-w-sm">
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <p className="v3-font-pixel truncate text-[1rem] font-bold uppercase">{playerActive.name}</p>
              <span className="v3-font-mono shrink-0 text-[0.75rem] font-bold">Nv.50</span>
            </div>
            <div className="mb-2 flex flex-wrap gap-1">
              {playerActive.types.map((type) => (
                <TypeChip key={type} type={type} />
              ))}
            </div>
            <HpBar current={playerActive.currentHp} max={playerActive.maxHp} />
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="v3-caption truncate text-v3-ink">{player.trainerName} · você</span>
              <PartyPips team={player.team} />
            </div>
          </div>
        </div>
      </section>

      {isFinished ? (
        <section
          className={`border-4 border-v3-ink p-5 text-center ${
            isWinner ? "bg-v3-gold text-v3-ink" : state.winnerUserId ? "bg-v3-night text-v3-cream" : "bg-v3-cream text-v3-ink"
          }`}
        >
          <h2 className="v3-font-pixel text-[1.25rem] uppercase">{resultTitle}</h2>
          <p className="v3-body mt-2 text-[0.9375rem]">{resultCopy}</p>
          <Button type="button" v3Tone={isWinner ? "night" : "gold"} className="mt-4 min-h-11" onClick={leaveBattle}>
            Voltar ao saguão
          </Button>
        </section>
      ) : (
        <V3Panel tone="cream">
          {viewMode === "logs" ? (
            <div className="flex flex-col gap-3 p-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="v3-font-pixel text-[0.875rem] font-bold text-v3-ink uppercase">Histórico</h2>
                <Button type="button" v3Tone="night" size="sm" className="min-h-11" onClick={() => setViewMode("moves")}>
                  Voltar
                </Button>
              </div>
              <div className="flex max-h-64 flex-col gap-1.5 overflow-y-auto border-4 border-v3-ink bg-v3-night p-3">
                {state.logs.map((log) => (
                  <p
                    key={log.id}
                    className={`v3-caption leading-relaxed ${
                      log.tone === "super"
                        ? "font-bold text-v3-gold"
                        : log.tone === "critical" || log.tone === "faint"
                          ? "font-bold text-v3-red"
                          : log.tone === "switch"
                            ? "text-v3-blue-soft"
                            : log.tone === "immune"
                              ? "text-v3-cream/70"
                              : "text-v3-cream"
                    }`}
                  >
                    {log.text}
                  </p>
                ))}
              </div>
            </div>
          ) : viewMode === "switch" ? (
            <div className="flex flex-col gap-3 p-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="v3-font-pixel text-[0.875rem] font-bold text-v3-ink uppercase">Banco</h2>
                <Button type="button" v3Tone="night" size="sm" className="min-h-11" onClick={() => setViewMode("moves")}>
                  Ataques
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {player.team.map((poke, index) => {
                  const isCurrent = index === player.activeIndex;
                  const canSwitch = !isCurrent && !poke.fainted && poke.currentHp > 0;
                  return (
                    <div
                      key={`${poke.id}-${index}`}
                      className={`flex items-center justify-between gap-2 border-4 border-v3-ink p-2 ${
                        isCurrent ? "bg-v3-gold" : poke.fainted ? "bg-v3-cream-2 opacity-60" : "bg-v3-cream"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <Image
                          src={poke.sprite}
                          alt=""
                          width={40}
                          height={40}
                          className="pixelated size-10"
                        />
                        <div className="min-w-0">
                          <p className="v3-font-pixel truncate text-[0.8125rem] font-bold text-v3-ink uppercase">
                            {poke.name}
                            {isCurrent ? " · em campo" : ""}
                          </p>
                          <p className="v3-font-mono text-[0.75rem] text-v3-ink tabular-nums">
                            {poke.currentHp}/{poke.maxHp}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        v3Tone={canSwitch ? "blue" : "cream"}
                        size="sm"
                        disabled={!canSwitch || isPending}
                        className="min-h-11 shrink-0"
                        onClick={() => {
                          handleAction({ type: "switch", switchIndex: index });
                          setViewMode("moves");
                        }}
                      >
                        {isCurrent ? "Ativo" : poke.fainted ? "Nocaute" : "Trocar"}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3 p-3">
              <p className="v3-caption min-h-12 border-4 border-v3-ink bg-v3-night px-3 py-2 text-v3-gold" aria-live="polite">
                {prompt}
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {playerActive.moves.map((move, index) => (
                  <button
                    key={move.id}
                    type="button"
                    disabled={isPending || isWaitingOpponent || playerActive.fainted}
                    onClick={() => handleAction({ type: "attack", moveIndex: index })}
                    className="flex min-h-11 cursor-pointer flex-col gap-1 border-4 border-v3-ink bg-v3-cream-2 p-3 text-left text-v3-ink transition-colors hover:bg-v3-gold/30 active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="v3-font-pixel text-[0.875rem] font-bold uppercase">{move.name}</span>
                      <TypeChip type={move.type} />
                    </span>
                    <span className="v3-font-mono text-[0.75rem] text-v3-ink">
                      Poder {move.power} · Precisão {move.accuracy}%
                    </span>
                    <span className="v3-caption line-clamp-2 text-v3-ink-2">{move.description}</span>
                  </button>
                ))}
              </div>
              <div className="flex flex-col gap-2 border-t-4 border-v3-ink/15 pt-3 sm:flex-row sm:justify-between">
                <Button type="button" v3Tone="night" className="min-h-11" onClick={() => setViewMode("switch")}>
                  Trocar Pokémon
                </Button>
                <Button type="button" v3Tone="red" className="min-h-11" onClick={leaveBattle}>
                  Desistir
                </Button>
              </div>
            </div>
          )}
        </V3Panel>
      )}
    </div>
  );
}
