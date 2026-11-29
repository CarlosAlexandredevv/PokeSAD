"use client";

import { useMemo, useState } from "react";
import Image from "@/components/accessible-image";
import {
  Plus,
  ArrowRight,
  ArrowLeft,
  Trash2,
  Bookmark,
  FolderOpen,
  X,
  Archive,
  ChevronRight,
  SlidersHorizontal,
  Share2,
} from "lucide-react";
import { type Pokemon, POKEMON_POOL } from "@/features/pokemon/pool";
import { TypeChip } from "@/components/ui/8bit/type-chip";
import { Button } from "@/components/ui/8bit/button";
import { V3Panel } from "@/components/ui/8bit/v3-panel";
import {
  rollRandomTeam,
  randomSource,
  drawableCount,
  randomDrawBlock,
  randomDrawMessage,
} from "@/features/pokemon/roll-random-team";
import { playRetroConfirmSound, playRetroSelectSound } from "@/features/audio/sound-effects";
import { JourneyPanel } from "@/components/journey-panel";
import type { OpenTeam } from "@/features/teams/types";
import { useToast } from "@/components/ui/retro-toast";

export type MobileGuidedBuilderProps = {
  userName: string;
  mode: "complement" | "opponent";
  onModeChange: (mode: "complement" | "opponent") => void;
  allyTeam: Pokemon[];
  opponentTeam: Pokemon[];
  onAllyTeamChange: (team: Pokemon[]) => void;
  onOpponentTeamChange: (team: Pokemon[]) => void;
  onOpenSearch: (target: { grid: "ally" | "opponent"; mode: "add" | "replace"; index?: number }) => void;
  onAdvanceToDecision: () => void;
  boxIds: readonly number[];
  openTeam: OpenTeam | null;
  onOpenSavedTeams: () => void;
  onSaveCurrentTeam: () => void;
  onShareTeam?: () => void;
};

export function MobileGuidedBuilder({
  userName,
  mode,
  onModeChange,
  allyTeam,
  opponentTeam,
  onAllyTeamChange,
  onOpponentTeamChange,
  onOpenSearch,
  onAdvanceToDecision,
  boxIds,
  openTeam,
  onOpenSavedTeams,
  onSaveCurrentTeam,
  onShareTeam,
}: MobileGuidedBuilderProps) {
  const toast = useToast();
  const [selectedMember, setSelectedMember] = useState<{
    pokemon: Pokemon;
    index: number;
    side: "ally" | "opponent";
  } | null>(null);
  const [teamOptionsOpen, setTeamOptionsOpen] = useState(false);
  const [randomCount, setRandomCount] = useState(3);
  const [randomFromBox, setRandomFromBox] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("pokesad-random-box") === "on";
  });

  const toggleRandomFromBox = () => {
    setRandomFromBox((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem("pokesad-random-box", next ? "on" : "off");
        window.dispatchEvent(new Event("pokesad-random-box"));
      }
      return next;
    });
  };

  const moveMember = (index: number, direction: "prev" | "next", side: "ally" | "opponent") => {
    playRetroSelectSound();
    const team = side === "ally" ? [...allyTeam] : [...opponentTeam];
    const targetIdx = direction === "prev" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= team.length) return;

    const temp = team[index];
    team[index] = team[targetIdx];
    team[targetIdx] = temp;

    if (side === "ally") {
      onAllyTeamChange(team);
    } else {
      onOpponentTeamChange(team);
    }
    setSelectedMember(null);
  };

  const removeMember = (index: number, side: "ally" | "opponent") => {
    playRetroSelectSound();
    if (side === "ally") {
      onAllyTeamChange(allyTeam.filter((_, i) => i !== index));
    } else {
      onOpponentTeamChange(opponentTeam.filter((_, i) => i !== index));
    }
    setSelectedMember(null);
  };

  const handleRandomize = (replace: boolean) => {
    playRetroConfirmSound();
    const source = randomSource(POKEMON_POOL, randomFromBox ? boxIds : null);
    const drawable = drawableCount(allyTeam, replace, source);
    const block = randomDrawBlock(randomFromBox, source.length, drawable);

    if (block) {
      toast.info(randomDrawMessage(block, randomFromBox));
      return;
    }

    const next = rollRandomTeam(allyTeam, randomCount, replace, 6, source);
    onAllyTeamChange(next);
    setTeamOptionsOpen(false);
  };

  const canAdvance = useMemo(() => {
    if (mode === "opponent") {
      return opponentTeam.length > 0;
    }
    return allyTeam.length > 0;
  }, [mode, opponentTeam.length, allyTeam.length]);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-x-clip overflow-y-auto pt-[min(1rem,3.5vw)] pr-[4.25rem] pb-6 pl-[min(1rem,3.5vw)] text-v3-cream">
      {/* Cabeçalho */}
      <div className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="v3-font-pixel text-[0.75rem] font-bold tracking-[0.12em] uppercase text-v3-gold">
            PREPARAR ANÁLISE
          </span>
          <div className="flex min-w-0 items-center gap-2">
            <span className="v3-font-mono truncate text-[0.75rem] font-semibold text-v3-cream/85">
              {userName}
            </span>
            <span className="v3-font-pixel flex size-7 shrink-0 items-center justify-center rounded-none border-2 border-v3-ink bg-v3-cream text-[0.8125rem] font-bold text-v3-ink">
              {userName.charAt(0).toUpperCase()}
            </span>
          </div>
        </div>
        <h1 className="v3-title-panel mt-1.5 text-[min(1.125rem,6vw)] leading-snug text-v3-cream">
          Vamos montar seu próximo time?
        </h1>
        <p className="v3-caption mt-1 text-v3-cream/75">
          Uma decisão por vez.
        </p>
      </div>

      {/* Abas de Modo */}
      <div className="mb-5 grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-[4px] rounded-none border-4 border-v3-ink bg-v3-ink">
        <button
          type="button"
          onClick={() => {
            playRetroSelectSound();
            onModeChange("opponent");
          }}
          aria-pressed={mode === "opponent"}
          className={`v3-font-pixel min-h-11 cursor-pointer px-2 py-2 text-center text-[0.8125rem] font-bold tracking-[0.04em] uppercase [overflow-wrap:anywhere] transition-colors ${
            mode === "opponent"
              ? "bg-v3-red text-white"
              : "bg-v3-cream text-v3-ink hover:bg-v3-cream-2"
          }`}
        >
          MODO OPONENTE
        </button>
        <button
          type="button"
          onClick={() => {
            playRetroSelectSound();
            onModeChange("complement");
          }}
          aria-pressed={mode === "complement"}
          className={`v3-font-pixel min-h-11 cursor-pointer px-2 py-2 text-center text-[0.8125rem] font-bold tracking-[0.04em] uppercase [overflow-wrap:anywhere] transition-colors ${
            mode === "complement"
              ? "bg-v3-blue text-white"
              : "bg-v3-cream text-v3-ink hover:bg-v3-cream-2"
          }`}
        >
          COMPLEMENTAR
        </button>
      </div>

      <div className="flex flex-col gap-5">
        {/* ETAPA 1: SEU TIME */}
        <V3Panel
          tone="cream"
          headerTone="blue"
          headerTitle="1 · SEU TIME"
          headerRight={
            <span className="v3-font-mono text-[0.875rem] font-semibold tabular-nums text-white">
              {allyTeam.length}/6
            </span>
          }
        >
          <div className="p-[min(0.875rem,3vw)]">
            {openTeam && (
              <p className="v3-font-pixel mb-2 text-[0.75rem] font-bold uppercase text-v3-blue [overflow-wrap:anywhere]">
                Time aberto: {openTeam.name}
              </p>
            )}

            <div className="mb-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,5.75rem),1fr))] gap-2">
              {allyTeam.map((pokemon, idx) => (
                <button
                  key={`${pokemon.id}-${idx}`}
                  type="button"
                  onClick={() => {
                    playRetroSelectSound();
                    setSelectedMember({ pokemon, index: idx, side: "ally" });
                  }}
                  className="flex min-h-[5.5rem] cursor-pointer flex-col items-center justify-center rounded-none border-2 border-v3-blue bg-white p-1.5 text-v3-ink hover:bg-v3-blue-soft/35"
                  title={`${pokemon.name} (toque para opções)`}
                  aria-label={`${pokemon.name}, posição ${idx + 1}. Toque para opções.`}
                >
                  <Image
                    src={pokemon.sprite}
                    alt=""
                    width={48}
                    height={48}
                    unoptimized
                    className="pixelated size-[48px] object-contain"
                  />
                  <span className="v3-font-pixel mt-0.5 w-full text-center text-[0.75rem] leading-tight font-bold capitalize [overflow-wrap:anywhere]">
                    {pokemon.name}
                  </span>
                </button>
              ))}

              {Array.from({ length: Math.max(0, 6 - allyTeam.length) }).map((_, i) => (
                <button
                  key={`empty-${i}`}
                  type="button"
                  onClick={() => {
                    playRetroSelectSound();
                    onOpenSearch({ grid: "ally", mode: "add" });
                  }}
                  aria-label={`Adicionar Pokémon no slot ${allyTeam.length + i + 1}`}
                  className="v3-font-mono flex min-h-[5.5rem] cursor-pointer flex-col items-center justify-center rounded-none border-2 border-dashed border-v3-blue/70 bg-v3-blue-soft/50 text-[0.8125rem] font-semibold text-v3-blue hover:bg-v3-blue-soft"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>#{allyTeam.length + i + 1}</span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                v3Tone="blue"
                size="sm"
                disabled={allyTeam.length >= 6}
                onClick={() => onOpenSearch({ grid: "ally", mode: "add" })}
                className="min-h-11 min-w-[min(100%,9rem)] flex-1"
              >
                <Plus className="size-4" aria-hidden="true" />
                <span>Adicionar Pokémon</span>
              </Button>

              {onShareTeam && (
                <Button
                  type="button"
                  v3Tone="cream"
                  size="sm"
                  disabled={allyTeam.length === 0}
                  onClick={onShareTeam}
                  title="Compartilhar time"
                  aria-label="Compartilhar time"
                  className="min-h-11 px-3"
                >
                  <Share2 className="size-4" aria-hidden="true" />
                </Button>
              )}

              <Button
                type="button"
                v3Tone="cream"
                size="sm"
                onClick={() => setTeamOptionsOpen(true)}
                title="Opções do time (sortear, salvar, abrir)"
                aria-label="Opções do time"
                className="min-h-11 px-3"
              >
                <SlidersHorizontal className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </V3Panel>

        <JourneyPanel
          tone="cream"
          mode={mode}
          onApplyBattle={(team) => {
            onModeChange("opponent");
            onOpponentTeamChange(team);
          }}
        />

        {/* ETAPA 2: EQUIPE INIMIGA */}
        {mode === "opponent" && (
          <V3Panel
            tone="cream"
            headerTone="red"
            headerTitle="2 · EQUIPE INIMIGA"
            headerRight={
              <span className="v3-font-mono text-[0.875rem] font-semibold tabular-nums text-white">
                {opponentTeam.length}/6
              </span>
            }
          >
            <div className="p-[min(0.875rem,3vw)]">
              <div className="mb-3 flex flex-col gap-2">
                {opponentTeam.length === 0 ? (
                  <div className="rounded-none border-2 border-dashed border-v3-red bg-v3-red-soft/60 p-4 text-center">
                    <p className="v3-font-pixel text-[0.875rem] font-bold uppercase text-v3-red">
                      Nenhum adversário escolhido
                    </p>
                    <p className="v3-caption mt-1 text-v3-ink-2">
                      Adicione de 1 a 6 oponentes para calcular vantagens.
                    </p>
                  </div>
                ) : (
                  opponentTeam.map((foe, index) => (
                    <div
                      key={`${foe.id}-${index}`}
                      className="flex flex-col gap-2 rounded-none border-2 border-v3-red bg-white p-2.5 text-v3-ink"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <Image
                          src={foe.sprite}
                          alt=""
                          width={48}
                          height={48}
                          unoptimized
                          className="pixelated size-[48px] shrink-0 object-contain"
                        />
                        <div className="min-w-0 flex-1">
                          <h3 className="v3-font-pixel text-[0.9375rem] leading-tight font-bold capitalize text-v3-ink [overflow-wrap:anywhere]">
                            {foe.name}
                          </h3>
                          <div className="mt-1 flex flex-wrap items-center gap-1">
                            {foe.types.map((type) => (
                              <TypeChip key={type} type={type} />
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            playRetroSelectSound();
                            onOpenSearch({ grid: "opponent", mode: "replace", index });
                          }}
                          className="v3-font-pixel min-h-11 cursor-pointer rounded-none border-2 border-v3-ink bg-v3-cream px-2.5 py-1 text-[0.75rem] font-bold uppercase text-v3-ink hover:bg-v3-cream-2"
                        >
                          Trocar
                        </button>
                        <button
                          type="button"
                          onClick={() => removeMember(index, "opponent")}
                          className="v3-font-pixel flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-none border-2 border-v3-red bg-white px-2.5 text-[0.75rem] font-bold uppercase text-v3-red hover:bg-v3-red-soft"
                          aria-label={`Remover ${foe.name}`}
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                          Remover
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {opponentTeam.length < 6 && (
                <Button
                  type="button"
                  v3Tone="red"
                  size="sm"
                  onClick={() => onOpenSearch({ grid: "opponent", mode: "add" })}
                  className="min-h-11 w-full"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>
                    {opponentTeam.length === 0
                      ? "ADICIONAR PRIMEIRO ADVERSÁRIO"
                      : "ADICIONAR OUTRO ADVERSÁRIO"}
                  </span>
                </Button>
              )}
            </div>
          </V3Panel>
        )}

        {/* ETAPA 3: AVANÇAR */}
        <div className="rounded-none border-4 border-v3-ink bg-v3-night-2 p-4 text-v3-cream v3-bevel-night">
          <p className="v3-font-pixel text-[0.875rem] font-bold uppercase text-v3-gold">
            {mode === "opponent" ? "3 · RECOMENDAÇÃO" : "2 · RECOMENDAÇÃO"}
          </p>
          <p className="v3-caption mt-1 text-v3-cream/85">
            {canAdvance
              ? mode === "opponent"
                ? `Pronto para calcular as melhores opções contra ${opponentTeam.length} oponente(s).`
                : allyTeam.length >= 6
                  ? "Time completo (6/6): pronto para analisar substituições recomendadas."
                  : `Pronto para analisar opções para completar seu time de ${allyTeam.length} Pokémon.`
              : mode === "opponent"
                ? "Adicione pelo menos 1 Pokémon adversário para continuar."
                : "Adicione pelo menos 1 Pokémon ao seu time para continuar."}
          </p>

          <Button
            type="button"
            v3Tone="gold"
            size="lg"
            disabled={!canAdvance}
            onClick={() => {
              playRetroConfirmSound();
              onAdvanceToDecision();
            }}
            className="mt-3 min-h-12 w-full"
          >
            <span>VER RECOMENDAÇÕES</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Sheet de ações do membro */}
      {selectedMember && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Ações para ${selectedMember.pokemon.name}`}
          className="fixed inset-0 z-50 flex items-end justify-center bg-v3-ink/80 p-0"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedMember(null);
          }}
        >
          <div
            data-slot="v3-panel"
            className="flex max-h-[85dvh] w-full flex-col rounded-none border-t-4 border-v3-ink bg-v3-cream p-[min(1.25rem,4vw)] text-v3-ink"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-2 border-v3-cream-2 pb-3">
              <div className="flex min-w-0 items-center gap-3">
                <Image
                  src={selectedMember.pokemon.sprite}
                  alt=""
                  width={48}
                  height={48}
                  unoptimized
                  className="pixelated size-[48px] shrink-0 object-contain"
                />
                <div className="min-w-0">
                  <h3 className="v3-font-pixel text-[1.125rem] font-bold capitalize text-v3-ink [overflow-wrap:anywhere]">
                    {selectedMember.pokemon.name}
                  </h3>
                  <span className="v3-font-mono text-[0.75rem] text-v3-ink-2">
                    Posição {selectedMember.index + 1} de{" "}
                    {selectedMember.side === "ally" ? allyTeam.length : opponentTeam.length}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                aria-label="Fechar opções"
                className="flex size-[40px] shrink-0 cursor-pointer items-center justify-center rounded-none border-2 border-v3-ink bg-white text-v3-ink"
              >
                <X className="size-[18px]" />
              </button>
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto py-4">
              <button
                type="button"
                onClick={() => {
                  playRetroSelectSound();
                  const target = {
                    grid: selectedMember.side,
                    mode: "replace" as const,
                    index: selectedMember.index,
                  };
                  setSelectedMember(null);
                  onOpenSearch(target);
                }}
                className="v3-font-pixel flex min-h-11 shrink-0 cursor-pointer items-center justify-between gap-2 rounded-none border-2 border-v3-ink bg-white px-3.5 py-2.5 text-left text-[0.875rem] leading-snug font-bold uppercase text-v3-ink hover:bg-v3-cream-2"
              >
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">Substituir este Pokémon</span>
                <ChevronRight className="size-[18px] shrink-0" />
              </button>

              <button
                type="button"
                disabled={selectedMember.index === 0}
                onClick={() => moveMember(selectedMember.index, "prev", selectedMember.side)}
                className="v3-font-pixel flex min-h-11 shrink-0 cursor-pointer items-center justify-between gap-2 rounded-none border-2 border-v3-ink bg-white px-3.5 py-2.5 text-left text-[0.875rem] leading-snug font-bold uppercase text-v3-ink hover:bg-v3-cream-2 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">Mover para a esquerda</span>
                <ArrowLeft className="size-[18px] shrink-0" />
              </button>

              <button
                type="button"
                disabled={
                  selectedMember.index ===
                  (selectedMember.side === "ally" ? allyTeam.length : opponentTeam.length) - 1
                }
                onClick={() => moveMember(selectedMember.index, "next", selectedMember.side)}
                className="v3-font-pixel flex min-h-11 shrink-0 cursor-pointer items-center justify-between gap-2 rounded-none border-2 border-v3-ink bg-white px-3.5 py-2.5 text-left text-[0.875rem] leading-snug font-bold uppercase text-v3-ink hover:bg-v3-cream-2 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">Mover para a direita</span>
                <ArrowRight className="size-[18px] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => removeMember(selectedMember.index, selectedMember.side)}
                className="v3-font-pixel flex min-h-11 shrink-0 cursor-pointer items-center justify-between gap-2 rounded-none border-2 border-v3-red bg-v3-red-soft px-3.5 py-2.5 text-left text-[0.875rem] leading-snug font-bold uppercase text-v3-red"
              >
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">Remover do time</span>
                <Trash2 className="size-[18px] shrink-0" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Drawer de Opções do Time */}
      {teamOptionsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Opções do Time"
          className="fixed inset-0 z-50 flex items-end justify-center bg-v3-ink/80 p-0"
          onClick={(e) => {
            if (e.target === e.currentTarget) setTeamOptionsOpen(false);
          }}
        >
          <div
            data-slot="v3-panel"
            className="flex max-h-[85dvh] w-full flex-col rounded-none border-t-4 border-v3-ink bg-v3-cream p-[min(1.25rem,4vw)] text-v3-ink"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-2 border-v3-cream-2 pb-3">
              <div className="min-w-0 flex-1">
                <span className="v3-font-pixel text-[0.75rem] font-bold uppercase text-v3-blue">
                  GERENCIAMENTO
                </span>
                <h3 className="v3-title-panel text-[min(1rem,5.2vw)] text-v3-ink">Opções do Time</h3>
              </div>
              <button
                type="button"
                onClick={() => setTeamOptionsOpen(false)}
                aria-label="Fechar opções do time"
                className="flex size-[40px] shrink-0 cursor-pointer items-center justify-center rounded-none border-2 border-v3-ink bg-white text-v3-ink"
              >
                <X className="size-[18px]" />
              </button>
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto py-4">
              <button
                type="button"
                onClick={() => {
                  playRetroSelectSound();
                  setTeamOptionsOpen(false);
                  onSaveCurrentTeam();
                }}
                className="v3-font-pixel flex min-h-11 shrink-0 cursor-pointer items-center justify-between gap-2 rounded-none border-2 border-v3-ink bg-white px-3.5 py-2.5 text-left text-[0.875rem] leading-snug font-bold uppercase text-v3-ink hover:bg-v3-cream-2"
              >
                <span className="flex min-w-0 flex-1 items-center gap-2.5">
                  <Bookmark className="size-[18px] shrink-0 text-v3-blue" />
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">Salvar time atual</span>
                </span>
                <ChevronRight className="size-[18px] shrink-0" />
              </button>

              {onShareTeam && (
                <button
                  type="button"
                  disabled={allyTeam.length === 0}
                  onClick={() => {
                    playRetroSelectSound();
                    setTeamOptionsOpen(false);
                    onShareTeam();
                  }}
                  className="v3-font-pixel flex min-h-11 shrink-0 cursor-pointer items-center justify-between gap-2 rounded-none border-2 border-v3-ink bg-white px-3.5 py-2.5 text-left text-[0.875rem] leading-snug font-bold uppercase text-v3-ink hover:bg-v3-cream-2 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span className="flex min-w-0 flex-1 items-center gap-2.5">
                    <Share2 className="size-[18px] shrink-0 text-v3-blue" />
                    <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">Compartilhar time</span>
                  </span>
                  <ChevronRight className="size-[18px] shrink-0" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  playRetroSelectSound();
                  setTeamOptionsOpen(false);
                  onOpenSavedTeams();
                }}
                className="v3-font-pixel flex min-h-11 shrink-0 cursor-pointer items-center justify-between gap-2 rounded-none border-2 border-v3-ink bg-white px-3.5 py-2.5 text-left text-[0.875rem] leading-snug font-bold uppercase text-v3-ink hover:bg-v3-cream-2"
              >
                <span className="flex min-w-0 flex-1 items-center gap-2.5">
                  <FolderOpen className="size-[18px] shrink-0 text-v3-gold" />
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">Meus times salvos</span>
                </span>
                <ChevronRight className="size-[18px] shrink-0" />
              </button>

              <div className="flex shrink-0 flex-col gap-2.5 rounded-none border-2 border-v3-ink bg-white p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="v3-font-pixel text-[0.875rem] font-bold uppercase text-v3-ink">
                    Sorteio Aleatório
                  </span>
                  <label className="v3-font-mono flex items-center gap-2 text-[0.8125rem] text-v3-ink-2">
                    <span>Qtd:</span>
                    <select
                      value={randomCount}
                      onChange={(e) => setRandomCount(Number(e.target.value))}
                      className="rounded-none border-2 border-v3-ink bg-v3-cream px-2 py-1 font-bold text-v3-ink"
                    >
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="flex cursor-pointer items-center justify-between gap-2 pt-1">
                  <span className="v3-caption flex items-center gap-2 text-v3-ink">
                    <Archive className="size-4 shrink-0 text-v3-blue" />
                    <span>Sortear apenas da minha Box</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={randomFromBox}
                    onChange={toggleRandomFromBox}
                    className="size-4 shrink-0 cursor-pointer accent-v3-blue"
                  />
                </label>

                <div className="mt-1 grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-2">
                  <Button
                    type="button"
                    v3Tone="cream"
                    size="sm"
                    onClick={() => handleRandomize(false)}
                  >
                    Completar
                  </Button>
                  <Button
                    type="button"
                    v3Tone="blue"
                    size="sm"
                    onClick={() => handleRandomize(true)}
                  >
                    Substituir
                  </Button>
                </div>
              </div>

              <button
                type="button"
                disabled={allyTeam.length === 0}
                onClick={() => {
                  playRetroSelectSound();
                  onAllyTeamChange([]);
                  setTeamOptionsOpen(false);
                }}
                className="v3-font-pixel flex min-h-11 shrink-0 cursor-pointer items-center justify-between gap-2 rounded-none border-2 border-v3-red bg-v3-red-soft px-3.5 py-2.5 text-left text-[0.875rem] leading-snug font-bold uppercase text-v3-red disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="flex min-w-0 flex-1 items-center gap-2.5">
                  <Trash2 className="size-[18px] shrink-0" />
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">Limpar todo o time</span>
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
