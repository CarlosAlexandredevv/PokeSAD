"use client";

import { useMemo, useState } from "react";
import Image from "@/components/accessible-image";
import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  Plus,
  Share2,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  X,
  Archive,
  Info,
} from "lucide-react";
import { type Pokemon } from "@/features/pokemon/pool";
import { TypeChip } from "@/components/ui/8bit/type-chip";
import { ScoreMeter } from "@/components/ui/8bit/score-meter";
import { Button } from "@/components/ui/8bit/button";
import {
  CandidateImpactBadges,
  CandidateImpactDetails,
  ScoreDeltaBadge,
} from "@/components/candidate-impact-badges";
import { SwapMemberSelector } from "@/components/swap-member-selector";
import { getRecommendations, type ScoredPokemon } from "@/features/engine/recommend";
import {
  evaluateTeamMembers,
  getSwapRecommendations,
  type ScoredSwapCandidate,
} from "@/features/engine/swap";
import { type Weights } from "@/features/engine/scoring";
import { type ShareSliders } from "@/features/share/link";
import { type RegionId } from "@/features/pokemon/generations";
import { RegionFilter } from "@/components/region-filter";
import { JourneyPanel } from "@/components/journey-panel";
import { allowlistFor, JOURNEY_EMPTY_MESSAGE } from "@/features/journey/journey";
import { useJourney } from "@/features/journey/use-journey";
import { useNoEvolutionPreference } from "@/features/pokemon/use-no-evolution";
import { playRetroConfirmSound, playRetroSelectSound } from "@/features/audio/sound-effects";
import { SaveTeamButton } from "@/components/team-save-bar";
import type { TeamEditorStatus } from "@/features/teams/editor";

export type MobileRecommendationsProps = {
  allyTeam: Pokemon[];
  opponentTeam: Pokemon[];
  mode: "complement" | "opponent";
  boxIds: readonly number[];
  sliders: ShareSliders;
  onSlidersChange: (sliders: ShareSliders) => void;
  regions: RegionId[];
  onRegionsChange: (regions: RegionId[]) => void;
  onAddPokemonToAlly: (pokemon: Pokemon) => void;
  onReplacePokemonInAlly: (outgoingId: number, incoming: Pokemon) => void;
  onBack: () => void;
  onShare: () => void;
  onApplyOpponent: (team: Pokemon[]) => void;
  saveStatus: TeamEditorStatus;
  saveBusy: boolean;
  saveError?: string | null;
  openTeamName?: string | null;
  onSaveTeam: () => void;
};

export function MobileRecommendations({
  allyTeam,
  opponentTeam,
  mode,
  boxIds,
  sliders,
  onSlidersChange,
  regions,
  onRegionsChange,
  onAddPokemonToAlly,
  onReplacePokemonInAlly,
  onBack,
  onShare,
  onApplyOpponent,
  saveStatus,
  saveBusy,
  saveError = null,
  openTeamName = null,
  onSaveTeam,
}: MobileRecommendationsProps) {
  const journey = useJourney();
  const allowIds = allowlistFor(journey);
  const [showWeightsDrawer, setShowWeightsDrawer] = useState(false);
  const [expandedCardId, setExpandedCardId] = useState<number | null>(null);
  const [selectedOutgoingId, setSelectedOutgoingId] = useState<number | null>(null);
  const [useBox, setUseBox] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("pokesad-box-filter") === "on";
  });

  const { withoutEvolutions, toggleWithoutEvolutions } = useNoEvolutionPreference();

  const toggleUseBox = () => {
    setUseBox((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem("pokesad-box-filter", next ? "on" : "off");
      }
      return next;
    });
  };

  const toggleNoEvolution = () => {
    playRetroSelectSound();
    toggleWithoutEvolutions();
  };

  const normalizedWeights: Weights = useMemo(() => {
    const sum = sliders.attack + sliders.defense + sliders.stats;
    if (sum === 0) {
      return { attack: 0.33, defense: 0.33, stats: 0.34, redundancy: sliders.redundancy / 100 };
    }
    return {
      attack: sliders.attack / sum,
      defense: sliders.defense / sum,
      stats: sliders.stats / sum,
      redundancy: sliders.redundancy / 100,
    };
  }, [sliders.attack, sliders.defense, sliders.stats, sliders.redundancy]);

  const isTeamFull = allyTeam.length >= 6;
  const missingOpponent = mode === "opponent" && opponentTeam.length === 0;

  const standardResult = useMemo(() => {
    if (isTeamFull || missingOpponent) return null;
    return getRecommendations(
      allyTeam,
      opponentTeam,
      mode,
      normalizedWeights,
      15,
      regions,
      useBox ? boxIds : null,
      allowIds,
      withoutEvolutions,
    );
  }, [
    isTeamFull,
    missingOpponent,
    allyTeam,
    opponentTeam,
    mode,
    normalizedWeights,
    regions,
    useBox,
    boxIds,
    allowIds,
    withoutEvolutions,
  ]);

  const swapChoiceOpen =
    isTeamFull &&
    selectedOutgoingId !== null &&
    allyTeam.some((pokemon) => pokemon.id === selectedOutgoingId);

  const swapResult = useMemo(() => {
    if (!isTeamFull || missingOpponent) return null;
    if (!swapChoiceOpen || selectedOutgoingId === null) {
      const diagnosis = evaluateTeamMembers(allyTeam, opponentTeam, mode, normalizedWeights);
      return {
        mode,
        members: diagnosis.members,
        weakestMemberId: diagnosis.weakestMemberId,
        outgoing: null,
        ranking: [],
        hasUpgrade: false,
      };
    }
    return getSwapRecommendations(allyTeam, opponentTeam, mode, normalizedWeights, {
      outgoingId: selectedOutgoingId,
      limit: 15,
      regions,
      boxIds: useBox ? boxIds : null,
      allowIds,
      withoutEvolutions,
    });
  }, [
    isTeamFull,
    missingOpponent,
    swapChoiceOpen,
    allyTeam,
    opponentTeam,
    mode,
    normalizedWeights,
    selectedOutgoingId,
    regions,
    useBox,
    boxIds,
    allowIds,
    withoutEvolutions,
  ]);

  const candidates: readonly (ScoredPokemon | ScoredSwapCandidate)[] = isTeamFull
    ? swapChoiceOpen
      ? (swapResult?.ranking ?? [])
      : []
    : (standardResult?.ranking ?? []);
  const activeOutgoing =
    swapChoiceOpen && !missingOpponent ? (swapResult?.outgoing ?? null) : null;
  const bestChoice = candidates[0];
  const otherChoices = candidates.slice(1);
  const allyIds = useMemo(() => new Set(allyTeam.map((p) => p.id)), [allyTeam]);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-x-clip overflow-y-auto text-v3-cream">
      <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {missingOpponent
          ? "Nenhum oponente definido."
          : isTeamFull && !swapChoiceOpen
            ? "Diagnóstico do time completo. Nenhum membro marcado para sair."
            : isTeamFull && activeOutgoing
            ? `${candidates.length} substitutos disponíveis para ${activeOutgoing.pokemon.name}.${
                bestChoice
                  ? ` Primeiro colocado: ${bestChoice.pokemon.name}, pontuação ${bestChoice.score.toFixed(1)}.`
                  : ""
              }`
            : `${candidates.length} recomendações disponíveis.${
                bestChoice
                  ? ` Primeiro colocado: ${bestChoice.pokemon.name}, pontuação ${bestChoice.score.toFixed(1)}.`
                  : ""
              }`}
      </p>

      {/* Barra de ações (rola junto com o conteúdo para preservar altura útil em 200%) */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-4 border-v3-ink bg-v3-night p-[min(0.875rem,3vw)]">
        <Button type="button" v3Tone="cream" size="sm" onClick={onBack}>
          <ArrowLeft className="size-[16px] shrink-0" aria-hidden="true" />
          <span>EDITAR</span>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <SaveTeamButton
            status={saveStatus}
            count={allyTeam.length}
            busy={saveBusy}
            openName={openTeamName}
            onSave={onSaveTeam}
          />
          <Button
            type="button"
            v3Tone="cream"
            size="sm"
            onClick={() => setShowWeightsDrawer(true)}
            aria-label="Ajustar critérios e pesos"
          >
            <SlidersHorizontal className="size-[16px] shrink-0" aria-hidden="true" />
            <span>PESOS</span>
          </Button>

          <Button
            type="button"
            v3Tone="cream"
            size="sm"
            onClick={onShare}
            aria-label="Compartilhar análise"
          >
            <Share2 className="size-[16px] shrink-0" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {saveError ? (
        <p
          role="alert"
          className="v3-caption border-b-2 border-v3-red bg-v3-red-soft px-3 py-1 text-[0.75rem] font-semibold text-v3-red"
        >
          {saveError}
        </p>
      ) : null}

      {/* Conteúdo */}
      <div className="flex-1 p-[min(1rem,3.5vw)] pb-20">
        <div className="mb-4">
          <span className="v3-font-pixel text-[0.75rem] font-bold tracking-[0.12em] uppercase text-v3-gold">
            PASSO 2 · DECISÃO
          </span>
          <h1 className="v3-title-panel mt-1 text-[min(1.125rem,5.2vw)] text-v3-cream">
            {isTeamFull && !swapChoiceOpen
              ? "DIAGNÓSTICO DO TIME"
              : isTeamFull && activeOutgoing
              ? swapResult?.hasUpgrade
                ? "SUBSTITUTOS RECOMENDADOS"
                : "SIMULAÇÃO DE TROCA"
              : "TOP RECOMENDAÇÕES"}
          </h1>
          <p className="v3-caption mt-1 text-v3-cream/80 [overflow-wrap:anywhere]">
            {isTeamFull && !swapChoiceOpen ? (
              "O time de 6 permanece. Toque em um membro para simular uma troca."
            ) : isTeamFull && activeOutgoing ? (
              <>
                Substituir{" "}
                <span className="capitalize">{activeOutgoing.pokemon.name}</span> no time
                completo (6/6).
              </>
            ) : mode === "opponent" ? (
              `Recomendação contra ${opponentTeam.length} oponente(s).`
            ) : (
              `Recomendação para completar seu time de ${allyTeam.length} Pokémon.`
            )}
          </p>
        </div>

        <JourneyPanel tone="cream" mode={mode} onApplyBattle={onApplyOpponent} />

        {missingOpponent ? (
          <div className="flex flex-col items-center justify-center rounded-none border-4 border-v3-ink bg-v3-cream p-6 text-center text-v3-ink">
            <p className="v3-font-pixel text-[1rem] font-bold uppercase text-v3-red [overflow-wrap:anywhere]">
              Nenhum oponente definido
            </p>
            <p className="v3-caption mt-1 max-w-xs text-v3-ink-2">
              Volte para a arena e adicione pelo menos 1 Pokémon na equipe inimiga para gerar a
              recomendação de counter.
            </p>
            <Button
              type="button"
              v3Tone="gold"
              size="sm"
              className="mt-4"
              onClick={onBack}
            >
              ◀ VOLTAR PARA A ARENA
            </Button>
          </div>
        ) : (
          <>
            {isTeamFull && swapResult && swapResult.members.length > 0 && (
              <div className="mb-4">
                <SwapMemberSelector
                  members={swapResult.members}
                  selectedOutgoingId={swapChoiceOpen ? selectedOutgoingId : null}
                  onSelectOutgoing={setSelectedOutgoingId}
                  hasUpgrade={swapChoiceOpen && swapResult.hasUpgrade}
                  bestDelta={
                    swapChoiceOpen ? (swapResult.ranking[0]?.scoreDelta ?? null) : null
                  }
                />
              </div>
            )}

            {isTeamFull && !swapChoiceOpen ? null : candidates.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-none border-4 border-v3-ink bg-v3-cream p-6 text-center text-v3-ink">
                <Info className="mb-2 size-8 text-v3-blue" />
                <p className="v3-font-pixel text-[1rem] font-bold uppercase">
                  Nenhum Pokémon disponível
                </p>
                <p className="v3-caption mt-1 max-w-xs text-v3-ink-2">
                  {allowIds
                    ? JOURNEY_EMPTY_MESSAGE
                    : withoutEvolutions
                      ? "Nenhum Pokémon de primeira forma entra nesse ranking."
                      : "Verifique os filtros de região ou desligue o filtro da Box."}
                </p>
                <Button
                  type="button"
                  v3Tone="gold"
                  size="sm"
                  className="mt-4"
                  onClick={() => setShowWeightsDrawer(true)}
                >
                  AJUSTAR FILTROS
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {/* #1 Destaque Ouro */}
                {bestChoice && (
                  <article
                    data-slot="ranking-card"
                    data-rank={1}
                    className={`flex flex-col gap-3 rounded-none border-4 bg-v3-cream p-[min(1rem,3vw)] text-v3-ink ${
                      !("improvesTeam" in bestChoice) || bestChoice.improvesTeam
                        ? "border-v3-gold ring-4 ring-v3-ink"
                        : "border-v3-ink"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        data-slot="rank-badge"
                        className={`v3-font-pixel rounded-none border-2 border-v3-ink px-2.5 py-0.5 text-[0.875rem] font-bold uppercase [overflow-wrap:anywhere] ${
                          !("improvesTeam" in bestChoice) || bestChoice.improvesTeam
                            ? "bg-v3-gold text-v3-ink"
                            : "bg-v3-night text-v3-cream"
                        }`}
                      >
                        {!("improvesTeam" in bestChoice) || bestChoice.improvesTeam
                          ? "#1 MELHOR ESCOLHA"
                          : "#1 SIMULAÇÃO"}
                      </span>
                      <span className="v3-font-mono text-[0.8125rem] font-semibold tabular-nums text-v3-ink-2">
                        #{bestChoice.pokemon.id} · BST {bestChoice.pokemon.bst}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex min-w-[min(100%,11rem)] flex-1 flex-wrap items-center gap-2.5">
                        <Image
                          src={bestChoice.pokemon.sprite}
                          alt={bestChoice.pokemon.name}
                          width={64}
                          height={64}
                          unoptimized
                          className="pixelated size-[56px] shrink-0 object-contain"
                        />
                        <div className="min-w-[min(100%,7rem)] flex-1">
                          <h2 className="v3-name text-[1.375rem] capitalize text-v3-ink [overflow-wrap:anywhere]">
                            {bestChoice.pokemon.name}
                          </h2>
                          <div className="mt-1 flex flex-wrap items-center gap-1">
                            {bestChoice.pokemon.types.map((type) => (
                              <TypeChip key={type} type={type} />
                            ))}
                            {"scoreDelta" in bestChoice && (
                              <ScoreDeltaBadge delta={bestChoice.scoreDelta} />
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 text-left sm:text-right">
                        <span className="v3-data text-[2.25rem] text-v3-ink">
                          {bestChoice.score.toFixed(1)}
                        </span>
                        <span className="v3-font-pixel block text-[0.75rem] font-bold uppercase text-v3-ink-2">
                          SCORE
                        </span>
                      </div>
                    </div>

                    <CandidateImpactBadges impact={bestChoice.impact} />

                    <div className="flex flex-col gap-2 border-t-2 border-v3-cream-2 pt-3">
                      <ScoreMeter label="ATAQUE" value={bestChoice.components.attack * 100} tone="attack" />
                      <ScoreMeter label="DEFESA" value={bestChoice.components.defense * 100} tone="defense" />
                      <ScoreMeter label="STATS" value={bestChoice.components.stats * 100} tone="stats" />
                      <ScoreMeter label="REDUND." value={bestChoice.components.redundancy * 100} tone="redundancy" />
                    </div>

                    <CandidateImpactDetails impact={bestChoice.impact} />

                    <div className="rounded-none border-2 border-v3-ink bg-white p-[min(0.75rem,2.5vw)]">
                      <p className="v3-font-pixel mb-1.5 flex flex-wrap items-center gap-1.5 text-[0.8125rem] font-bold uppercase text-v3-green [overflow-wrap:anywhere]">
                        <Check className="size-[16px] shrink-0" aria-hidden="true" />
                        <span className="min-w-0 [overflow-wrap:anywhere]">JUSTIFICATIVAS</span>
                      </p>
                      <ul className="flex flex-col gap-1">
                        {bestChoice.reasons.map((reason, index) => (
                          <li key={index} className="v3-body flex items-start gap-2 text-[0.875rem] leading-snug text-v3-ink [overflow-wrap:anywhere]">
                            <span aria-hidden="true" className="shrink-0 text-v3-green">▸</span>
                            <span className="min-w-0">{reason}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {isTeamFull && activeOutgoing ? (
                      <Button
                        type="button"
                        v3Tone={
                          "improvesTeam" in bestChoice && bestChoice.improvesTeam ? "blue" : "cream"
                        }
                        size="lg"
                        aria-label={`Substituir ${activeOutgoing.pokemon.name} por ${bestChoice.pokemon.name}`}
                        onClick={() => {
                          playRetroConfirmSound();
                          onReplacePokemonInAlly(activeOutgoing.pokemon.id, bestChoice.pokemon);
                          setSelectedOutgoingId(null);
                        }}
                        className="w-full"
                      >
                        <ArrowLeftRight className="size-4 shrink-0" aria-hidden="true" />
                        <span className="min-w-0 [overflow-wrap:anywhere]">
                          TROCAR {activeOutgoing.pokemon.name.toUpperCase()}
                        </span>
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        v3Tone="blue"
                        size="lg"
                        disabled={isTeamFull || allyIds.has(bestChoice.pokemon.id)}
                        onClick={() => {
                          playRetroConfirmSound();
                          onAddPokemonToAlly(bestChoice.pokemon);
                        }}
                        className="w-full"
                      >
                        <Plus className="size-4" aria-hidden="true" />
                        <span>
                          {allyIds.has(bestChoice.pokemon.id)
                            ? "JÁ ESTÁ NO TIME"
                            : isTeamFull
                              ? "TIME COMPLETO (6/6)"
                              : "ESCOLHER PARA O TIME"}
                        </span>
                      </Button>
                    )}
                  </article>
                )}

                {/* #2 a #15 */}
                {otherChoices.length > 0 && (
                  <div className="flex flex-col gap-3">
                    <h3 className="v3-font-pixel text-[0.875rem] font-bold tracking-[0.08em] uppercase text-v3-cream/85">
                      Outras opções recomendadas
                    </h3>

                    {otherChoices.map((candidate, rankIndex) => {
                      const isExpanded = expandedCardId === candidate.pokemon.id;
                      const alreadyInTeam = allyIds.has(candidate.pokemon.id);

                      return (
                        <article
                          key={candidate.pokemon.id}
                          data-slot="ranking-card"
                          data-rank={rankIndex + 2}
                          className="flex flex-col rounded-none border-4 border-v3-ink bg-v3-cream p-[min(0.875rem,3vw)] text-v3-ink v3-bevel-cream"
                        >
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span
                              data-slot="rank-badge"
                              className="v3-font-pixel inline-flex min-w-[2.25rem] shrink-0 items-center justify-center rounded-none border-2 border-v3-ink bg-v3-night px-2 py-1 text-[0.875rem] font-bold text-v3-cream"
                            >
                              #{rankIndex + 2}
                            </span>

                            <Image
                              src={candidate.pokemon.sprite}
                              alt=""
                              width={48}
                              height={48}
                              unoptimized
                              className="pixelated size-[48px] shrink-0 object-contain"
                            />

                            <div className="min-w-[min(100%,8rem)] flex-1">
                              <h4 className="v3-font-pixel text-[1rem] leading-tight font-bold capitalize text-v3-ink [overflow-wrap:anywhere]">
                                {candidate.pokemon.name}
                              </h4>
                              <div className="mt-0.5 flex flex-wrap gap-1">
                                {candidate.pokemon.types.map((type) => (
                                  <TypeChip key={type} type={type} />
                                ))}
                              </div>
                            </div>

                            <div className="ml-auto flex shrink-0 items-center gap-2">
                              <span className="v3-font-pixel shrink-0 text-[1.25rem] font-bold tabular-nums text-v3-ink">
                                {candidate.score.toFixed(1)}
                              </span>

                              {isTeamFull && activeOutgoing ? (
                                <Button
                                  type="button"
                                  v3Tone={
                                    "improvesTeam" in candidate && candidate.improvesTeam
                                      ? "blue"
                                      : "cream"
                                  }
                                  size="sm"
                                  onClick={() => {
                                    playRetroConfirmSound();
                                    onReplacePokemonInAlly(
                                      activeOutgoing.pokemon.id,
                                      candidate.pokemon,
                                    );
                                    setSelectedOutgoingId(null);
                                  }}
                                  aria-label={`Substituir ${activeOutgoing.pokemon.name} por ${candidate.pokemon.name}`}
                                  className="px-2.5"
                                >
                                  <ArrowLeftRight className="size-4" aria-hidden="true" />
                                </Button>
                              ) : (
                                <Button
                                  type="button"
                                  v3Tone="blue"
                                  size="sm"
                                  disabled={isTeamFull || alreadyInTeam}
                                  onClick={() => {
                                    playRetroConfirmSound();
                                    onAddPokemonToAlly(candidate.pokemon);
                                  }}
                                  aria-label={`Adicionar ${candidate.pokemon.name} ao time`}
                                  className="px-2.5"
                                >
                                  <Plus className="size-4" aria-hidden="true" />
                                </Button>
                              )}
                            </div>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {"scoreDelta" in candidate && (
                              <ScoreDeltaBadge delta={candidate.scoreDelta} />
                            )}
                            <CandidateImpactBadges impact={candidate.impact} className="contents" />
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              playRetroSelectSound();
                              setExpandedCardId(isExpanded ? null : candidate.pokemon.id);
                            }}
                            className="v3-font-pixel mt-2.5 flex w-full cursor-pointer items-center justify-between border-t-2 border-v3-cream-2 pt-2 text-[0.8125rem] font-bold uppercase text-v3-ink-2 hover:text-v3-ink"
                          >
                            <span>{isExpanded ? "Ocultar detalhes" : "Ver detalhes"}</span>
                            {isExpanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                          </button>

                          {isExpanded && (
                            <div className="mt-2 flex flex-col gap-2.5 border-t-2 border-v3-cream-2 pt-2.5">
                              <ScoreMeter label="ATAQUE" value={candidate.components.attack * 100} tone="attack" />
                              <ScoreMeter label="DEFESA" value={candidate.components.defense * 100} tone="defense" />
                              <ScoreMeter label="STATS" value={candidate.components.stats * 100} tone="stats" />
                              <ScoreMeter label="REDUND." value={candidate.components.redundancy * 100} tone="redundancy" />

                              <CandidateImpactDetails impact={candidate.impact} />

                              <div className="rounded-none border-2 border-v3-ink bg-white p-2.5">
                                {candidate.reasons.map((reason, idx) => (
                                  <div key={idx} className="v3-body flex items-start gap-2 text-[0.8125rem] leading-snug text-v3-ink [overflow-wrap:anywhere]">
                                    <span aria-hidden="true" className="shrink-0 text-v3-green">▸</span>
                                    <span className="min-w-0">{reason}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Sheet de Pesos & Filtros */}
      {showWeightsDrawer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ajustar critérios da análise"
          className="fixed inset-0 z-50 flex items-end justify-center bg-v3-ink/80 p-0"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowWeightsDrawer(false);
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
                  CALIBRAGEM DO MOTOR SAD
                </span>
                <h3 className="v3-title-panel text-[min(1rem,5.2vw)] text-v3-ink">
                  Critérios da Análise
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowWeightsDrawer(false)}
                className="flex size-[40px] shrink-0 cursor-pointer items-center justify-center rounded-none border-2 border-v3-ink bg-white text-v3-ink"
                aria-label="Fechar critérios"
              >
                <X className="size-[18px]" />
              </button>
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto py-4">
              <label className="flex shrink-0 flex-col gap-1.5 rounded-none border-2 border-v3-ink bg-white p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="v3-font-pixel text-[0.875rem] font-bold uppercase text-v3-red">
                    Ataque
                  </span>
                  <span className="v3-font-mono text-[0.8125rem] font-bold text-v3-ink">
                    {sliders.attack} / 10
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  value={sliders.attack}
                  onChange={(e) => onSlidersChange({ ...sliders, attack: Number(e.target.value) })}
                  className="cursor-pointer accent-v3-red"
                  aria-label="Peso do ataque"
                />
              </label>

              <label className="flex shrink-0 flex-col gap-1.5 rounded-none border-2 border-v3-ink bg-white p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="v3-font-pixel text-[0.875rem] font-bold uppercase text-v3-blue">
                    Defesa
                  </span>
                  <span className="v3-font-mono text-[0.8125rem] font-bold text-v3-ink">
                    {sliders.defense} / 10
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  value={sliders.defense}
                  onChange={(e) => onSlidersChange({ ...sliders, defense: Number(e.target.value) })}
                  className="cursor-pointer accent-v3-blue"
                  aria-label="Peso da defesa"
                />
              </label>

              <label className="flex shrink-0 flex-col gap-1.5 rounded-none border-2 border-v3-ink bg-white p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="v3-font-pixel text-[0.875rem] font-bold uppercase text-v3-green">
                    Atributos Base (BST)
                  </span>
                  <span className="v3-font-mono text-[0.8125rem] font-bold text-v3-ink">
                    {sliders.stats} / 10
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  value={sliders.stats}
                  onChange={(e) => onSlidersChange({ ...sliders, stats: Number(e.target.value) })}
                  className="cursor-pointer accent-v3-green"
                  aria-label="Peso dos atributos base"
                />
              </label>

              <label className="flex shrink-0 cursor-pointer flex-wrap items-center justify-between gap-2 rounded-none border-2 border-v3-ink bg-white p-3">
                <div className="flex min-w-[min(100%,10rem)] flex-1 items-center gap-2">
                  <Archive className="size-[18px] shrink-0 text-v3-blue" />
                  <div className="min-w-0">
                    <span className="v3-font-pixel block text-[0.875rem] font-bold uppercase text-v3-ink">
                      Só da minha Box
                    </span>
                    <span className="v3-caption text-[0.75rem] text-v3-ink-2">
                      {boxIds.length} Pokémon capturados
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={useBox}
                  onChange={toggleUseBox}
                  className="size-5 shrink-0 cursor-pointer accent-v3-blue"
                />
              </label>

              <label className="flex min-h-11 shrink-0 cursor-pointer flex-wrap items-center justify-between gap-2 rounded-none border-2 border-v3-ink bg-white p-3">
                <div className="min-w-[min(100%,10rem)] flex-1">
                  <span className="v3-font-pixel block text-[0.875rem] font-bold uppercase text-v3-ink">
                    Sem evoluções
                  </span>
                  <span className="v3-caption text-[0.75rem] text-v3-ink-2">
                    Só a primeira forma
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={withoutEvolutions}
                  onChange={toggleNoEvolution}
                  className="size-5 shrink-0 cursor-pointer accent-v3-gold"
                />
              </label>

              <div className="shrink-0 rounded-none border-2 border-v3-ink bg-white p-3">
                <RegionFilter selected={regions} onChange={onRegionsChange} surface="cream" />
              </div>
            </div>

            <Button
              type="button"
              v3Tone="gold"
              size="lg"
              onClick={() => setShowWeightsDrawer(false)}
              className="w-full shrink-0"
            >
              APLICAR E VER RESULTADO
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
