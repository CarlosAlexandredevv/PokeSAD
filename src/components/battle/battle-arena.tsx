"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Image from "@/components/accessible-image";
import { V3Panel } from "@/components/ui/8bit/v3-panel";
import { Button } from "@/components/ui/8bit/button";
import { Badge } from "@/components/ui/8bit/badge";
import { TypeChip } from "@/components/ui/8bit/type-chip";
import { useToast } from "@/components/ui/retro-toast";
import { getBattleStateAction, submitBattleActionAction } from "@/actions/battle/actions";
import { battlePerspective, preferNewerBattleState } from "@/features/battle/view-state";
import type { BattleAction, BattlePokemon, BattleState } from "@/features/battle/types";
import { playRetroSelectSound, playRetroHopSound } from "@/features/audio/sound-effects";
import { Swords, ArrowLeft, RotateCcw, Shield, Heart, Zap, Award } from "lucide-react";

export type BattleArenaProps = {
  matchId: string;
  myUserId?: string;
  onExit: () => void;
};

function HpBar({ current, max }: { current: number; max: number }) {
  const percent = Math.max(0, Math.min(100, Math.round((current / max) * 100)));
  const color =
    percent > 50
      ? "bg-v3-green text-white"
      : percent > 20
        ? "bg-v3-gold text-v3-ink"
        : "bg-v3-red text-white";

  return (
    <div className="flex flex-col gap-1 w-full">
      <div className="relative h-4 w-full border-2 border-v3-ink bg-v3-night-2 overflow-hidden">
        <div
          className={`h-full transition-all duration-500 ease-out ${color}`}
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="flex justify-between items-center text-[10px] v3-font-mono font-bold">
        <span className="text-v3-ink/80">HP</span>
        <span className="text-v3-ink">
          {current} / {max} ({percent}%)
        </span>
      </div>
    </div>
  );
}

function PokeballsRemaining({ team }: { team: BattlePokemon[] }) {
  return (
    <div className="flex items-center gap-1">
      {team.map((poke, i) => (
        <span
          key={i}
          title={`${poke.name}: ${poke.fainted ? "Desmaiado" : "Pronto"}`}
          className={`size-3 rounded-full border border-v3-ink ${
            poke.fainted ? "bg-v3-ink/30" : "bg-v3-red"
          }`}
        />
      ))}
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
        <div className="size-10 animate-spin border-4 border-v3-ink border-t-v3-gold" />
        <p className="v3-font-pixel text-sm uppercase text-v3-ink mt-4">
          Conectando à arena de batalha...
        </p>
      </div>
    );
  }

  const perspective = battlePerspective(state, myUserId);
  if (!perspective) {
    return (
      <div className="flex h-96 w-full flex-col items-center justify-center gap-4 p-8">
        <p className="v3-font-pixel text-sm uppercase text-v3-ink text-center">
          Não foi possível identificar seu treinador nesta batalha.
        </p>
        <Button variant="outline" onClick={onExit} className="v3-font-pixel text-xs uppercase">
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

  return (
    <div className="flex w-full flex-col gap-4 p-2 sm:p-4 max-w-5xl mx-auto">
      {/* Top Header Navigation */}
      <div className="flex items-center justify-between border-2 border-v3-ink bg-v3-night px-4 py-2 text-v3-cream">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={leaveBattle}
            className="v3-font-pixel text-[11px] uppercase bg-v3-night-2"
          >
            <ArrowLeft className="size-3.5 mr-1" />
            Sair
          </Button>
          <span className="v3-font-pixel text-xs text-v3-gold uppercase">
            Turno #{state.turn} {isSolo ? "· Treino Solo (IA)" : "· PVP Online"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setViewMode(viewMode === "logs" ? "moves" : "logs")}
            className="v3-font-pixel text-[10px] uppercase"
          >
            {viewMode === "logs" ? "Voltar ao Combate" : "Histórico de Turnos"}
          </Button>
        </div>
      </div>

      {/* Main Stadium Battlefield */}
      <div className="relative border-4 border-v3-ink bg-gradient-to-b from-v3-night to-v3-cream-2 p-4 sm:p-6 overflow-hidden min-h-[380px] flex flex-col justify-between">
        {/* Opponent Platform (Top Right) */}
        <div className="flex flex-col sm:flex-row items-end sm:items-start justify-end gap-4">
          {/* Opponent HUD */}
          <div className="w-full sm:w-64 border-2 border-v3-ink bg-v3-cream p-3 shadow-md">
            <div className="flex items-center justify-between mb-1">
              <span className="v3-font-pixel text-xs font-bold uppercase text-v3-ink truncate">
                {opponentActive.name}
              </span>
              <span className="v3-font-pixel text-[10px] text-v3-ink/80">Nv. 50</span>
            </div>
            <div className="flex items-center gap-1 mb-2">
              {opponentActive.types.map((t) => (
                <TypeChip key={t} type={t} className="text-[9px] py-0 px-1" />
              ))}
            </div>
            <HpBar current={opponentActive.currentHp} max={opponentActive.maxHp} />
            <div className="mt-2 flex items-center justify-between">
              <span className="v3-font-pixel text-[10px] text-v3-ink/70">
                {opponent.trainerName}
              </span>
              <PokeballsRemaining team={opponent.team} />
            </div>
          </div>

          {/* Opponent Sprite */}
          <div
            className={`relative size-28 sm:size-36 shrink-0 flex items-center justify-center transition-transform ${
              shakeTarget === "enemy" ? "animate-wiggle" : ""
            }`}
          >
            <div className="absolute -bottom-2 w-28 h-6 bg-v3-ink/20 rounded-full blur-[2px]" />
            <Image
              src={opponentActive.sprite}
              alt={opponentActive.name}
              width={120}
              height={120}
              className={`pixelated size-full object-contain ${
                opponentActive.fainted ? "opacity-30 grayscale" : ""
              }`}
            />
          </div>
        </div>

        {/* Player Platform (Bottom Left) */}
        <div className="flex flex-col-reverse sm:flex-row items-start justify-start gap-4 mt-6">
          {/* Player Sprite */}
          <div
            className={`relative size-32 sm:size-40 shrink-0 flex items-center justify-center transition-transform ${
              shakeTarget === "player" ? "animate-wiggle" : ""
            }`}
          >
            <div className="absolute -bottom-2 w-32 h-6 bg-v3-ink/20 rounded-full blur-[2px]" />
            <Image
              src={playerActive.sprite}
              alt={playerActive.name}
              width={140}
              height={140}
              className={`pixelated size-full object-contain ${
                playerActive.fainted ? "opacity-30 grayscale" : ""
              }`}
            />
          </div>

          {/* Player HUD */}
          <div className="w-full sm:w-72 border-2 border-v3-ink bg-v3-cream p-3 shadow-md">
            <div className="flex items-center justify-between mb-1">
              <span className="v3-font-pixel text-sm font-bold uppercase text-v3-ink truncate">
                {playerActive.name}
              </span>
              <span className="v3-font-pixel text-[10px] text-v3-ink/80">Nv. 50</span>
            </div>
            <div className="flex items-center gap-1 mb-2">
              {playerActive.types.map((t) => (
                <TypeChip key={t} type={t} className="text-[9px] py-0 px-1" />
              ))}
            </div>
            <HpBar current={playerActive.currentHp} max={playerActive.maxHp} />
            <div className="mt-2 flex items-center justify-between">
              <span className="v3-font-pixel text-[10px] text-v3-ink/70">
                {player.trainerName} (Você)
              </span>
              <PokeballsRemaining team={player.team} />
            </div>
          </div>
        </div>
      </div>

      {/* Result Card overlay if finished */}
      {isFinished && (
        <div className="border-4 border-v3-ink bg-v3-gold p-6 text-center text-v3-ink shadow-xl">
          <Award className="size-12 mx-auto mb-2 text-v3-ink animate-bounce" />
          <h2 className="v3-font-pixel text-xl sm:text-2xl font-bold uppercase">
            {isWinner ? "🏆 VITÓRIA ACACHAPANTE!" : "BATALHA ENCERRADA"}
          </h2>
          <p className="v3-font-pixel text-xs sm:text-sm mt-1">
            {isWinner
              ? `Parabéns, ${player.trainerName}! Seu time triunfou com maestria na arena!`
              : `${state.winnerUserId ? "O oponente levou a melhor desta vez." : "Empate acirrado!"} Reajuste seus tipos e tente novamente!`}
          </p>
          <div className="mt-4 flex justify-center gap-3">
            <Button
              variant="default"
              onClick={leaveBattle}
              className="v3-font-pixel text-xs uppercase bg-v3-night text-v3-cream hover:bg-v3-night-2"
            >
              Voltar ao Saguão de Duelos
            </Button>
          </div>
        </div>
      )}

      {/* Command & Control Center */}
      {!isFinished && (
        <V3Panel tone="cream">
          {viewMode === "logs" ? (
            /* Historical Logs View */
            <div className="p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="v3-font-pixel text-xs font-bold uppercase text-v3-ink">
                  Relatório Completo de Ações
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setViewMode("moves")}
                  className="v3-font-pixel text-[10px] uppercase"
                >
                  Voltar
                </Button>
              </div>
              <div className="max-h-60 overflow-y-auto flex flex-col gap-1.5 p-2 border-2 border-v3-ink bg-v3-night text-v3-cream v3-font-pixel text-xs">
                {state.logs.map((log) => (
                  <div
                    key={log.id}
                    className={`leading-relaxed ${
                      log.tone === "super"
                        ? "text-v3-gold font-bold"
                        : log.tone === "critical"
                          ? "text-v3-red font-bold"
                          : log.tone === "faint"
                            ? "text-v3-red"
                            : log.tone === "switch"
                              ? "text-v3-blue"
                              : "text-v3-cream"
                    }`}
                  >
                    ▶ {log.text}
                  </div>
                ))}
              </div>
            </div>
          ) : viewMode === "switch" ? (
            /* Switch Pokemon View */
            <div className="p-3">
              <div className="flex items-center justify-between mb-3">
                <span className="v3-font-pixel text-xs font-bold uppercase text-v3-ink">
                  Trocar Pokémon Ativo ({player.team.length} no Time)
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setViewMode("moves")}
                  className="v3-font-pixel text-[10px] uppercase"
                >
                  Voltar aos Ataques
                </Button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {player.team.map((poke, idx) => {
                  const isCurrent = idx === player.activeIndex;
                  const canSwitch = !isCurrent && !poke.fainted && poke.currentHp > 0;

                  return (
                    <div
                      key={poke.id}
                      className={`flex items-center justify-between p-2 border-2 border-v3-ink ${
                        isCurrent
                          ? "bg-v3-gold/30 border-v3-gold"
                          : poke.fainted
                            ? "bg-v3-cream/40 opacity-50"
                            : "bg-v3-cream-2"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Image
                          src={poke.sprite}
                          alt={poke.name}
                          width={36}
                          height={36}
                          className="pixelated size-9"
                        />
                        <div>
                          <div className="v3-font-pixel text-xs font-bold uppercase text-v3-ink">
                            {poke.name} {isCurrent && "(Em Campo)"}
                          </div>
                          <div className="v3-font-mono text-[10px] text-v3-ink/80">
                            {poke.currentHp} / {poke.maxHp} HP
                          </div>
                        </div>
                      </div>

                      <Button
                        variant={canSwitch ? "default" : "secondary"}
                        size="sm"
                        disabled={!canSwitch || isPending}
                        onClick={() => {
                          handleAction({ type: "switch", switchIndex: idx });
                          setViewMode("moves");
                        }}
                        className="v3-font-pixel text-[10px] uppercase"
                      >
                        {isCurrent ? "Ativo" : poke.fainted ? "Nocaute" : "Trocar"}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Moves View (Default) */
            <div className="p-3">
              {/* Retro Message Dialogue Box */}
              <div className="border-2 border-v3-ink bg-v3-night p-3 mb-3 min-h-[52px] flex items-center">
                <span className="v3-font-pixel text-xs sm:text-sm text-v3-gold">
                  {isWaitingOpponent
                    ? "⏳ Aguardando a decisão do adversário..."
                    : state.logs.length > 0
                      ? state.logs[state.logs.length - 1].text
                      : `O que ${playerActive.name.toUpperCase()} deve fazer?`}
                </span>
              </div>

              {/* Action Buttons: 4 Attacks + Switch Mode Button */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {playerActive.moves.map((move, idx) => (
                  <button
                    key={move.id}
                    type="button"
                    disabled={isPending || isWaitingOpponent || playerActive.fainted}
                    onClick={() => handleAction({ type: "attack", moveIndex: idx })}
                    className="flex flex-col justify-between p-2.5 border-2 border-v3-ink bg-v3-cream-2 hover:bg-v3-gold/20 active:translate-y-0.5 text-left transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <div className="flex items-center justify-between w-full mb-1">
                      <span className="v3-font-pixel text-xs sm:text-sm font-bold uppercase text-v3-ink">
                        {move.name}
                      </span>
                      <TypeChip type={move.type} className="text-[9px] py-0 px-1" />
                    </div>
                    <div className="flex items-center justify-between w-full text-[10px] v3-font-mono text-v3-ink/80">
                      <span>Poder: {move.power}</span>
                      <span>Precisão: {move.accuracy}%</span>
                    </div>
                    <p className="v3-font-pixel text-[10px] text-v3-ink/60 mt-1 line-clamp-1">
                      {move.description}
                    </p>
                  </button>
                ))}
              </div>

              {/* Secondary Options */}
              <div className="mt-3 flex items-center justify-between pt-2 border-t border-v3-ink/20">
                <Button
                  variant="outline"
                  onClick={() => setViewMode("switch")}
                  className="v3-font-pixel text-xs uppercase"
                >
                  <RotateCcw className="size-3.5 mr-1" />
                  Trocar Pokémon
                </Button>

                <Button
                  variant="destructive"
                  onClick={leaveBattle}
                  className="v3-font-pixel text-xs uppercase"
                >
                  Fugir / Desistir
                </Button>
              </div>
            </div>
          )}
        </V3Panel>
      )}
    </div>
  );
}
