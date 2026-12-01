"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "@/components/accessible-image";
import { ArrowLeftRight, Check, ChevronDown, Plus, Sliders } from "lucide-react";
import { Button } from "@/components/ui/8bit/button";
import { V3Panel } from "@/components/ui/8bit/v3-panel";
import { ScoreMeter } from "@/components/ui/8bit/score-meter";
import { TypeChip } from "@/components/ui/8bit/type-chip";
import {
  CandidateImpactBadges,
  CandidateImpactDetails,
  ScoreDeltaBadge,
} from "@/components/candidate-impact-badges";
import { SwapMemberSelector } from "@/components/swap-member-selector";
import { REGIONS, type RegionId } from "@/features/pokemon/generations";
import { type Pokemon } from "@/features/pokemon/pool";
import {
  getRecommendations,
  type RecommendationResult,
  type ScoredPokemon,
} from "@/features/engine/recommend";
import {
  evaluateTeamMembers,
  getSwapRecommendations,
  type ScoredSwapCandidate,
  type SwapRecommendationResult,
} from "@/features/engine/swap";
import { type Weights } from "@/features/engine/scoring";
import { type ShareSliders } from "@/features/share/link";
import { allowlistFor, JOURNEY_EMPTY_MESSAGE } from "@/features/journey/journey";
import { useJourney } from "@/features/journey/use-journey";
import { useNoEvolutionPreference } from "@/features/pokemon/use-no-evolution";
import { JourneyPanel } from "@/components/journey-panel";
import { CardAccordion } from "@/components/card-accordion";
import { ArenaDialogs } from "@/components/arena-dialogs";
import { SaveTeamButton } from "@/components/team-save-bar";
import { playRetroConfirmSound, playRetroSelectSound } from "@/features/audio/sound-effects";
import { useTeamLibrary } from "@/features/teams/use-team-library";
import type { OpenTeam, SavedTeam } from "@/features/teams/types";
import type { TeamLibrarySource } from "@/features/teams/library-source";
import { FullTeamSkeleton, RankingSkeleton } from "@/components/loading-skeletons";
import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";

type RecommendationViewProps = {
  allyTeam: Pokemon[];
  opponentTeam: Pokemon[];
  initialMode: "complement" | "opponent";
  onBack: () => void;
  onAddPokemonToAlly: (pokemon: Pokemon) => void;
  onReplacePokemonInAlly: (outgoingId: number, incoming: Pokemon) => void;
  boxIds: readonly number[];
  onOpenBox: () => void;
  sliders: ShareSliders;
  onSlidersChange: (sliders: ShareSliders) => void;
  regions: RegionId[];
  onRegionsChange: (regions: RegionId[]) => void;
  onShare: () => void;
  onApplyOpponent: (team: Pokemon[]) => void;
  onGoToBattle?: () => void;
  openTeam: OpenTeam | null;
  suggestedTeamName?: string | null;
  onOpenTeamChange: (team: OpenTeam | null) => void;
  onApplyTeam: (team: SavedTeam, pokemon: Pokemon[]) => void;
  onAllyTeamChange: (team: Pokemon[]) => void;
  teamSource?: TeamLibrarySource;
};

type SnapshotState = {
  key: string;
  standard: RecommendationResult | null;
  swap: SwapRecommendationResult | null;
};

const PARTY_SIZE = 6;

function CompactPartyCard({
  label,
  team,
  tone,
}: {
  label: string;
  team: Pokemon[];
  tone: "ally" | "opponent";
}) {
  const isAlly = tone === "ally";
  const accentText = isAlly ? "text-v3-blue" : "text-v3-red";
  const filledBorder = isAlly
    ? "border-v3-blue bg-v3-blue-soft/35"
    : "border-v3-red bg-v3-red-soft/35";
  const emptyBorder = isAlly
    ? "border-v3-blue/60 bg-v3-blue-soft/20 text-v3-blue"
    : "border-v3-red/60 bg-v3-red-soft/20 text-v3-red";

  return (
    <V3Panel tone="cream" className="p-3">
      <div className={`mb-2 flex items-baseline justify-between gap-2 ${accentText}`}>
        <span className="v3-font-pixel text-[0.8125rem] font-bold tracking-[0.08em] uppercase">
          {label}
        </span>
        <span className="v3-font-mono text-[0.8125rem] font-semibold tabular-nums">
          {team.length}/{PARTY_SIZE}
        </span>
      </div>

      <ul className="flex flex-wrap items-center gap-1.5">
        {team.map((pokemon, index) => (
          <li
            key={`${pokemon.id}-${index}`}
            className={`flex items-center gap-1.5 rounded-none border-2 px-1.5 py-0.5 ${filledBorder}`}
          >
            <Image
              src={pokemon.sprite}
              alt=""
              width={24}
              height={24}
              unoptimized
              className="pixelated size-6 object-contain"
            />
            <span className="v3-font-pixel text-[0.8125rem] font-bold capitalize text-v3-ink">
              {pokemon.name}
            </span>
          </li>
        ))}
        {Array.from({ length: Math.max(0, PARTY_SIZE - team.length) }, (_, index) => {
          const slotNumber = team.length + index + 1;
          return (
            <li
              key={`vaga-${slotNumber}`}
              title={`Vaga ${slotNumber}`}
              className={`v3-font-mono flex size-7 items-center justify-center rounded-none border-2 border-dashed text-[0.75rem] font-semibold ${emptyBorder}`}
            >
              {slotNumber}
            </li>
          );
        })}
      </ul>
    </V3Panel>
  );
}

export function RecommendationView({
  allyTeam,
  opponentTeam,
  initialMode,
  onBack,
  onAddPokemonToAlly,
  onReplacePokemonInAlly,
  boxIds,
  onOpenBox,
  sliders,
  onSlidersChange,
  regions,
  onRegionsChange,
  onShare,
  onApplyOpponent,
  onGoToBattle,
  openTeam,
  suggestedTeamName = null,
  onOpenTeamChange,
  onApplyTeam,
  onAllyTeamChange,
  teamSource,
}: RecommendationViewProps) {
  const journey = useJourney();
  const allowIds = allowlistFor(journey);
  const mode = initialMode;
  const isSwapMode = allyTeam.length >= PARTY_SIZE;
  const [selectedOutgoingId, setSelectedOutgoingId] = useState<number | null>(null);
  const [showSliders, setShowSliders] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
  const [useBox, setUseBox] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("pokesad-box-filter") === "on";
  });
  const { withoutEvolutions, toggleWithoutEvolutions } = useNoEvolutionPreference();
  const library = useTeamLibrary({
    allyTeam,
    setAllyTeam: onAllyTeamChange,
    openTeam,
    suggestedName: suggestedTeamName,
    onOpenTeamChange,
    onApplyTeam,
    source: teamSource,
  });

  function toggleUseBox() {
    playRetroSelectSound();
    setUseBox((current) => {
      const next = !current;
      window.localStorage.setItem("pokesad-box-filter", next ? "on" : "off");
      return next;
    });
  }

  function toggleNoEvolution() {
    playRetroSelectSound();
    toggleWithoutEvolutions();
  }

  function toggleRegion(id: RegionId) {
    playRetroSelectSound();
    onRegionsChange(
      regions.includes(id)
        ? regions.filter((region) => region !== id)
        : [...regions, id],
    );
  }

  function toggleDetails(id: number) {
    playRetroSelectSound();
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  const normalizedWeights: Weights = useMemo(() => {
    const sum = sliders.attack + sliders.defense + sliders.stats;
    if (sum === 0) {
      return {
        attack: 0.33,
        defense: 0.33,
        stats: 0.34,
        redundancy: sliders.redundancy / 100,
      };
    }
    return {
      attack: sliders.attack / sum,
      defense: sliders.defense / sum,
      stats: sliders.stats / sum,
      redundancy: sliders.redundancy / 100,
    };
  }, [sliders.attack, sliders.defense, sliders.stats, sliders.redundancy]);

  const requestKey = useMemo(
    () =>
      JSON.stringify({
        mode,
        isSwapMode,
        selectedOutgoingId,
        ally: allyTeam.map((pokemon) => pokemon.id),
        opponent: opponentTeam.map((pokemon) => pokemon.id),
        weights: normalizedWeights,
        regions,
        useBox,
        boxIds,
        allowIds,
        withoutEvolutions,
      }),
    [
      mode,
      isSwapMode,
      selectedOutgoingId,
      allyTeam,
      opponentTeam,
      normalizedWeights,
      regions,
      useBox,
      boxIds,
      allowIds,
      withoutEvolutions,
    ],
  );

  const [snapshot, setSnapshot] = useState<SnapshotState | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (isSwapMode) {
        const outgoingOnTeam =
          selectedOutgoingId !== null &&
          allyTeam.some((pokemon) => pokemon.id === selectedOutgoingId);
        const diagnosis = evaluateTeamMembers(
          allyTeam,
          opponentTeam,
          mode,
          normalizedWeights,
        );
        setSnapshot({
          key: requestKey,
          standard: null,
          swap: outgoingOnTeam
            ? getSwapRecommendations(
                allyTeam,
                opponentTeam,
                mode,
                normalizedWeights,
                {
                  outgoingId: selectedOutgoingId,
                  limit: 15,
                  regions,
                  boxIds: useBox ? boxIds : null,
                  allowIds,
                  withoutEvolutions,
                },
              )
            : {
                mode,
                members: diagnosis.members,
                weakestMemberId: diagnosis.weakestMemberId,
                outgoing: null,
                ranking: [],
                hasUpgrade: false,
              },
        });
      } else {
        setSnapshot({
          key: requestKey,
          standard: getRecommendations(
            allyTeam,
            opponentTeam,
            mode,
            normalizedWeights,
            15,
            regions,
            useBox ? boxIds : null,
            allowIds,
            withoutEvolutions,
          ),
          swap: null,
        });
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [
    requestKey,
    isSwapMode,
    selectedOutgoingId,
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

  const missingOpponent = mode === "opponent" && opponentTeam.length === 0;
  const standardResult = snapshot?.standard ?? null;
  const swapResult = snapshot?.swap ?? null;
  const hasResult = isSwapMode ? swapResult !== null : standardResult !== null;
  const swapChoiceOpen =
    isSwapMode &&
    selectedOutgoingId !== null &&
    allyTeam.some((pokemon) => pokemon.id === selectedOutgoingId);
  const ranking: readonly (ScoredPokemon | ScoredSwapCandidate)[] = isSwapMode
    ? swapChoiceOpen
      ? (swapResult?.ranking ?? [])
      : []
    : (standardResult?.ranking ?? []);
  const activeOutgoing =
    swapChoiceOpen && !missingOpponent ? (swapResult?.outgoing ?? null) : null;
  const rankingPending = snapshot?.key !== requestKey;

  return (
    <div className="@container mx-auto flex w-full min-w-0 max-w-[82rem] flex-col gap-4 py-2 pb-10">
      <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {rankingPending
          ? "Atualizando recomendações."
          : isSwapMode && !swapChoiceOpen
            ? "Diagnóstico do time completo. Nenhum membro marcado para sair."
            : isSwapMode && activeOutgoing
            ? `${ranking.length} substitutos disponíveis para ${activeOutgoing.pokemon.name}.${
                ranking[0]
                  ? ` Primeiro colocado: ${ranking[0].pokemon.name}, pontuação ${ranking[0].score.toFixed(1)}.`
                  : ""
              }`
            : missingOpponent
              ? "Nenhum oponente definido."
              : hasResult
                ? `${ranking.length} recomendações disponíveis.${
                    ranking[0]
                      ? ` Primeiro colocado: ${ranking[0].pokemon.name}, pontuação ${ranking[0].score.toFixed(1)}.`
                      : ""
                  }`
                : ""}
      </p>

      {/* Sub-header de ações */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            v3Tone="cream"
            size="sm"
            onClick={onBack}
            aria-label={mode === "opponent" ? "Editar times" : "Editar time"}
          >
            <span aria-hidden="true">◀</span>
            <span>{mode === "opponent" ? "EDITAR TIMES" : "EDITAR TIME"}</span>
          </Button>

          <span
            className={`v3-font-pixel inline-flex items-center rounded-none border-4 border-v3-ink px-3 py-1.5 text-[0.8125rem] font-bold tracking-[0.08em] uppercase text-white ${
              mode === "opponent" ? "bg-v3-red" : "bg-v3-blue"
            }`}
          >
            {mode === "opponent" ? "MODO COUNTER OPONENTE" : "MODO COMPLEMENTAR"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SaveTeamButton
            status={library.status}
            count={allyTeam.length}
            busy={library.busy}
            openName={openTeam?.name ?? null}
            onSave={library.askSave}
          />
          {onGoToBattle && (
            <Button
              type="button"
              v3Tone="night"
              size="sm"
              onClick={onGoToBattle}
              className="border-2 border-v3-ink bg-v3-night text-v3-cream hover:bg-v3-night-2"
            >
              <span>⚔️ BATALHA PVP</span>
            </Button>
          )}
          <Button type="button" v3Tone="cream" size="sm" onClick={onShare}>
            COMPARTILHAR
          </Button>
          <Button
            type="button"
            v3Tone={showSliders ? "gold" : "cream"}
            size="sm"
            aria-expanded={showSliders}
            onClick={() => setShowSliders((prev) => !prev)}
          >
            PESOS
          </Button>
        </div>
      </div>

      {library.barError ? (
        <p
          role="alert"
          className="v3-caption border-2 border-v3-red bg-v3-red-soft px-2 py-1 text-[0.75rem] font-semibold text-v3-red"
        >
          {library.barError}
        </p>
      ) : null}

      {/* Painel retrátil de Pesos */}
      {showSliders && (
        <V3Panel
          data-slot="sliders-card"
          tone="cream"
          headerTone="gold"
          headerTitle="AJUSTE DE PESOS"
          headerRight={
            <span className="v3-font-mono text-[0.75rem] font-semibold uppercase text-v3-ink">
              RECALCULA EM TEMPO REAL
            </span>
          }
        >
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-3 p-4">
            <label className="flex flex-col gap-2 rounded-none border-2 border-v3-ink bg-white p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="v3-font-pixel text-[0.875rem] font-bold uppercase text-v3-red">
                  ATAQUE
                </span>
                <span className="v3-font-mono text-[0.8125rem] font-semibold tabular-nums text-v3-ink">
                  {sliders.attack} ({(normalizedWeights.attack * 100).toFixed(0)}%)
                </span>
              </div>
              <input
                type="range"
                aria-label="Peso do ataque"
                min="0"
                max="10"
                value={sliders.attack}
                onChange={(e) =>
                  onSlidersChange({ ...sliders, attack: Number(e.target.value) })
                }
                className="cursor-pointer accent-v3-red"
              />
              <span className="v3-caption text-[0.75rem] text-v3-ink-2">
                Eficácia contra tipos inimigos
              </span>
            </label>

            <label className="flex flex-col gap-2 rounded-none border-2 border-v3-ink bg-white p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="v3-font-pixel text-[0.875rem] font-bold uppercase text-v3-blue">
                  DEFESA
                </span>
                <span className="v3-font-mono text-[0.8125rem] font-semibold tabular-nums text-v3-ink">
                  {sliders.defense} ({(normalizedWeights.defense * 100).toFixed(0)}%)
                </span>
              </div>
              <input
                type="range"
                aria-label="Peso da defesa"
                min="0"
                max="10"
                value={sliders.defense}
                onChange={(e) =>
                  onSlidersChange({ ...sliders, defense: Number(e.target.value) })
                }
                className="cursor-pointer accent-v3-blue"
              />
              <span className="v3-caption text-[0.75rem] text-v3-ink-2">
                Resistência a ataques inimigos
              </span>
            </label>

            <label className="flex flex-col gap-2 rounded-none border-2 border-v3-ink bg-white p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="v3-font-pixel text-[0.875rem] font-bold uppercase text-v3-green">
                  STATS (BST)
                </span>
                <span className="v3-font-mono text-[0.8125rem] font-semibold tabular-nums text-v3-ink">
                  {sliders.stats} ({(normalizedWeights.stats * 100).toFixed(0)}%)
                </span>
              </div>
              <input
                type="range"
                aria-label="Peso dos atributos de base"
                min="0"
                max="10"
                value={sliders.stats}
                onChange={(e) =>
                  onSlidersChange({ ...sliders, stats: Number(e.target.value) })
                }
                className="cursor-pointer accent-v3-green"
              />
              <span className="v3-caption text-[0.75rem] text-v3-ink-2">
                Soma de atributos base (máx 600)
              </span>
            </label>

            <label className="flex flex-col gap-2 rounded-none border-2 border-v3-ink bg-white p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="v3-font-pixel flex items-center gap-1 text-[0.875rem] font-bold uppercase text-v3-ink">
                  <Sliders className="size-3.5 text-v3-gold" aria-hidden="true" />
                  REDUNDÂNCIA
                </span>
                <span className="v3-font-mono text-[0.8125rem] font-semibold tabular-nums text-v3-ink">
                  {sliders.redundancy}%
                </span>
              </div>
              <input
                type="range"
                aria-label="Penalidade de redundância em porcentagem"
                min="0"
                max="30"
                value={sliders.redundancy}
                onChange={(e) =>
                  onSlidersChange({ ...sliders, redundancy: Number(e.target.value) })
                }
                className="cursor-pointer accent-v3-gold"
              />
              <span className="v3-caption text-[0.75rem] text-v3-ink-2">
                Penaliza tipos repetidos no time
              </span>
            </label>
          </div>
        </V3Panel>
      )}

      {/* Grid principal: Sidebar esquerda + Proposta & Ranking à direita */}
      <div className="grid grid-cols-1 items-start gap-5 @[60rem]:grid-cols-[15.5rem_minmax(0,1fr)]">
        {/* Sidebar Esquerda */}
        <aside className="flex flex-col gap-4">
          <CompactPartyCard label="SEU TIME" team={allyTeam} tone="ally" />

          {mode === "opponent" && (
            <CompactPartyCard label="OPONENTES" team={opponentTeam} tone="opponent" />
          )}

          {/* Filtro de Região + Minha Box */}
          <CardAccordion
            title="Região"
            summary={[
              regions.length === 0
                ? "Todas"
                : regions
                    .flatMap((id) => {
                      const label = REGIONS.find((region) => region.id === id)?.label;
                      return label ? [label] : [];
                    })
                    .join(", "),
              useBox ? "Box" : null,
              withoutEvolutions ? "Sem evoluções" : null,
            ]
              .filter((part): part is string => Boolean(part))
              .join(" · ")}
            className="border-4 border-v3-ink bg-v3-night-2 text-v3-cream v3-bevel-night"
            titleClassName="text-v3-gold"
            summaryClassName="text-v3-cream/80"
          >
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                aria-pressed={regions.length === 0}
                onClick={() => {
                  playRetroSelectSound();
                  onRegionsChange([]);
                }}
                className={`v3-font-pixel shrink-0 snap-start cursor-pointer rounded-none border-2 px-2 py-1.5 text-center text-[0.75rem] font-bold uppercase whitespace-nowrap transition-colors ${
                  regions.length === 0
                    ? "border-v3-ink bg-v3-gold text-v3-ink"
                    : "border-v3-cream/25 bg-v3-night text-v3-cream hover:border-v3-cream"
                }`}
              >
                TODAS
              </button>

              {REGIONS.map((region) => {
                const active = regions.includes(region.id);
                return (
                  <button
                    key={region.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleRegion(region.id)}
                    className={`v3-font-pixel shrink-0 snap-start cursor-pointer rounded-none border-2 px-2 py-1.5 text-center text-[0.75rem] font-bold uppercase whitespace-nowrap transition-colors ${
                      active
                        ? "border-v3-ink bg-v3-gold text-v3-ink"
                        : "border-v3-cream/25 bg-v3-night text-v3-cream hover:border-v3-cream"
                    }`}
                  >
                    {region.gen} {region.label}
                  </button>
                );
              })}
              </div>

              <button
                type="button"
                aria-pressed={useBox}
                onClick={toggleUseBox}
                className={`v3-font-pixel mt-1 cursor-pointer rounded-none border-2 px-2 py-1.5 text-center text-[0.75rem] font-bold uppercase transition-colors ${
                  useBox
                    ? "border-v3-ink bg-v3-blue text-white"
                    : "border-v3-cream/25 bg-v3-night text-v3-cream hover:border-v3-cream"
                }`}
              >
                MINHA BOX ({boxIds.length})
              </button>

              <button
                type="button"
                aria-pressed={withoutEvolutions}
                onClick={toggleNoEvolution}
                title="Só a primeira forma. Charmander entra; Charmeleon e Charizard saem."
                className={`v3-font-pixel cursor-pointer rounded-none border-2 px-2 py-1.5 text-center text-[0.75rem] font-bold uppercase transition-colors ${
                  withoutEvolutions
                    ? "border-v3-ink bg-v3-gold text-v3-ink"
                    : "border-v3-cream/25 bg-v3-night text-v3-cream hover:border-v3-cream"
                }`}
              >
                SEM EVOLUÇÕES
              </button>
            </div>
          </CardAccordion>

          <JourneyPanel tone="night" mode={mode} onApplyBattle={onApplyOpponent} />
        </aside>

        {/* Área Principal Direita */}
        <div className="flex min-w-0 flex-col gap-5">
          {/* Painel PROPOSTA DE TIME (0..5) ou DIAGNÓSTICO DE SUBSTITUIÇÃO (6/6) */}
          {isSwapMode ? (
            missingOpponent ? null : rankingPending && !swapResult ? (
              <FullTeamSkeleton />
            ) : swapResult && swapResult.members.length > 0 ? (
              <SwapMemberSelector
                members={swapResult.members}
                selectedOutgoingId={swapChoiceOpen ? selectedOutgoingId : null}
                onSelectOutgoing={setSelectedOutgoingId}
                hasUpgrade={swapChoiceOpen && swapResult.hasUpgrade}
                bestDelta={
                  swapChoiceOpen ? (swapResult.ranking[0]?.scoreDelta ?? null) : null
                }
              />
            ) : null
          ) : rankingPending && !standardResult ? (
            <FullTeamSkeleton />
          ) : standardResult?.fullTeamPreview && standardResult.fullTeamPreview.length === 6 ? (
            <V3Panel
              tone="cream"
              headerTone="green"
              headerTitle="PROPOSTA DE TIME"
              headerRight={
                <Button
                  type="button"
                  v3Tone="gold"
                  size="sm"
                  onClick={() => {
                    playRetroConfirmSound();
                    for (const poke of standardResult.fullTeamPreview ?? []) {
                      if (!allyTeam.some((member) => member.id === poke.id)) {
                        onAddPokemonToAlly(poke);
                      }
                    }
                  }}
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  <span>ESCOLHER TIME</span>
                </Button>
              }
            >
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-2.5 p-3.5">
                {standardResult.fullTeamPreview.map((poke, pIdx) => {
                  const isOriginal = allyTeam.some((member) => member.id === poke.id);
                  return (
                    <div
                      key={poke.id}
                      className={`relative flex flex-col items-center rounded-none border-2 bg-white p-2.5 text-center ${
                        isOriginal ? "border-v3-blue" : "border-v3-green"
                      }`}
                    >
                      <span className="v3-font-mono self-start text-[0.75rem] font-semibold text-v3-ink-2">
                        #{pIdx + 1}
                      </span>
                      <div className="my-1 flex size-14 items-center justify-center">
                        <Image
                          src={poke.sprite}
                          alt=""
                          width={56}
                          height={56}
                          unoptimized
                          className="pixelated size-14 object-contain"
                        />
                      </div>
                      <span className="v3-font-pixel w-full text-[0.9375rem] leading-tight font-bold capitalize text-v3-ink [overflow-wrap:anywhere]">
                        {poke.name}
                      </span>
                      <span
                        className={`v3-caption mt-0.5 text-[0.75rem] font-semibold [overflow-wrap:anywhere] ${
                          isOriginal ? "text-v3-blue" : "text-v3-green"
                        }`}
                      >
                        {isOriginal ? "Membro atual" : "Recomendado"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </V3Panel>
          ) : null}

          {/* TOP RECOMENDAÇÕES */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="v3-title-panel text-[1.125rem] text-v3-cream sm:text-[1.25rem]">
                {isSwapMode && !swapChoiceOpen
                  ? "DIAGNÓSTICO DO TIME"
                  : isSwapMode && activeOutgoing
                  ? swapResult?.hasUpgrade
                    ? "SUBSTITUTOS RECOMENDADOS"
                    : "SIMULAÇÃO DE TROCA"
                  : "TOP RECOMENDAÇÕES"}
              </h2>
              <span className="v3-caption text-[0.8125rem] text-v3-cream/75">
                {rankingPending && hasResult ? (
                  "Recalculando..."
                ) : isSwapMode && !swapChoiceOpen ? (
                  "Nenhum membro marcado para sair"
                ) : isSwapMode && activeOutgoing ? (
                  <>
                    Substitutos para{" "}
                    <span className="capitalize">{activeOutgoing.pokemon.name}</span>
                    {swapResult?.hasUpgrade
                      ? " · 15 melhores"
                      : " · nenhuma eleva o score do time"}
                  </>
                ) : (
                  "15 melhores"
                )}
              </span>
            </div>

            {rankingPending && hasResult ? (
              <LoadingStatus label="Recalculando recomendações">
                <Skeleton className="h-2 w-full" />
              </LoadingStatus>
            ) : null}

            <div className={`flex flex-col gap-3 ${rankingPending && hasResult ? "opacity-60" : ""}`}>
              {!hasResult ? (
                <RankingSkeleton />
              ) : missingOpponent ? (
                <V3Panel tone="cream" className="p-8 text-center">
                  <p className="v3-title-panel text-[1rem] text-v3-red">
                    NENHUM OPONENTE DEFINIDO
                  </p>
                  <p className="v3-body mx-auto mt-2 max-w-md text-[0.9375rem] text-v3-ink-2">
                    Volte para a arena e adicione pelo menos 1 Pokémon na equipe inimiga para gerar a recomendação de counter.
                  </p>
                  <div className="mt-4">
                    <Button type="button" v3Tone="gold" size="sm" onClick={onBack}>
                      ◀ VOLTAR PARA A ARENA
                    </Button>
                  </div>
                </V3Panel>
              ) : useBox && boxIds.length === 0 ? (
                <V3Panel tone="cream" className="p-8 text-center">
                  <p className="v3-body text-v3-ink-2">Sua box está vazia.</p>
                  <div className="mt-4">
                    <Button
                      type="button"
                      v3Tone="blue"
                      size="sm"
                      onClick={() => {
                        playRetroSelectSound();
                        onOpenBox();
                      }}
                    >
                      ABRIR POKÉ PC
                    </Button>
                  </div>
                </V3Panel>
              ) : swapChoiceOpen && rankingPending && ranking.length === 0 ? (
                <RankingSkeleton />
              ) : isSwapMode && !swapChoiceOpen ? (
                <V3Panel tone="cream" className="p-8 text-center">
                  <p className="v3-body text-v3-ink-2">
                    O time de 6 permanece. Escolha um membro no diagnóstico para simular uma troca.
                  </p>
                </V3Panel>
              ) : ranking.length === 0 && allowIds ? (
                <V3Panel tone="cream" className="p-8 text-center">
                  <p className="v3-body text-v3-ink-2">{JOURNEY_EMPTY_MESSAGE}</p>
                </V3Panel>
              ) : ranking.length === 0 && useBox ? (
                <V3Panel tone="cream" className="p-8 text-center">
                  <p className="v3-body text-v3-ink-2">
                    Nenhum Pokémon da sua box entra nesse ranking.
                  </p>
                </V3Panel>
              ) : ranking.length === 0 && withoutEvolutions ? (
                <V3Panel tone="cream" className="p-8 text-center">
                  <p className="v3-body text-v3-ink-2">
                    Nenhum Pokémon de primeira forma entra nesse ranking.
                  </p>
                </V3Panel>
              ) : ranking.length === 0 ? (
                <V3Panel tone="cream" className="p-8 text-center">
                  <p className="v3-body text-v3-ink-2">Nenhum candidato nessa região.</p>
                </V3Panel>
              ) : (
                ranking.map((item, idx) => {
                  const isLead = idx === 0;
                  const isRecommended =
                    isLead && (!("improvesTeam" in item) || item.improvesTeam);
                  const isExpanded = isLead || Boolean(expandedIds[item.pokemon.id]);

                  return (
                    <article
                      key={item.pokemon.id}
                      data-slot="ranking-card"
                      data-rank={idx + 1}
                      className={`rounded-none bg-v3-cream text-v3-ink ${
                        isRecommended
                          ? "border-4 border-v3-gold ring-4 ring-v3-ink"
                          : "border-4 border-v3-ink v3-bevel-cream"
                      }`}
                    >
                      <div className="flex flex-col gap-3 p-4">
                        {/* Cabeçalho do candidato */}
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex min-w-[min(100%,18rem)] flex-1 flex-wrap items-center gap-3 sm:flex-nowrap">
                            <span
                              data-slot="rank-badge"
                              className={`v3-font-pixel inline-flex min-w-[2.75rem] shrink-0 items-center justify-center rounded-none border-2 border-v3-ink px-2.5 py-1 text-[1.125rem] font-bold ${
                                isRecommended
                                  ? "bg-v3-gold text-v3-ink"
                                  : "bg-v3-night text-v3-cream"
                              }`}
                            >
                              #{idx + 1}
                            </span>

                            <div className="flex size-14 shrink-0 items-center justify-center sm:size-16">
                              <Image
                                src={item.pokemon.sprite}
                                alt={item.pokemon.name}
                                width={64}
                                height={64}
                                unoptimized
                                className="pixelated size-full object-contain"
                              />
                            </div>

                            <div className="min-w-[min(100%,10rem)] flex-1">
                              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                <h3 className="v3-name text-[1.375rem] capitalize text-v3-ink sm:text-[1.625rem]">
                                  {item.pokemon.name}
                                </h3>
                                <span className="v3-font-mono text-[0.875rem] text-v3-ink-2">
                                  #{item.pokemon.id}
                                </span>
                              </div>

                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                {item.pokemon.types.map((t) => (
                                  <TypeChip key={t} type={t} />
                                ))}
                                {"scoreDelta" in item && (
                                  <ScoreDeltaBadge delta={item.scoreDelta} />
                                )}
                                {isLead && (
                                  <span className="v3-font-mono ml-1 text-[0.8125rem] font-semibold text-v3-ink-2">
                                    BST {item.pokemon.bst}
                                  </span>
                                )}
                              </div>

                              <CandidateImpactBadges impact={item.impact} className="mt-2" />
                            </div>
                          </div>

                          {/* Score e Ações */}
                          <div className="flex flex-wrap items-center gap-3">
                            {isLead ? (
                              <div className="text-left sm:text-right">
                                <div className="v3-data text-[2.25rem] text-v3-ink sm:text-[2.75rem]">
                                  {item.score.toFixed(1)}
                                </div>
                                <p className="v3-font-pixel text-[0.75rem] font-bold tracking-[0.08em] uppercase text-v3-ink-2">
                                  SCORE GERAL
                                </p>
                              </div>
                            ) : (
                              <>
                                <span className="v3-font-pixel text-[1.375rem] font-bold tabular-nums text-v3-ink">
                                  {item.score.toFixed(1)}
                                </span>
                                <Button
                                  type="button"
                                  v3Tone="cream"
                                  size="sm"
                                  aria-expanded={isExpanded}
                                  onClick={() => toggleDetails(item.pokemon.id)}
                                >
                                  <span>{isExpanded ? "OCULTAR" : "DETALHES"}</span>
                                  <ChevronDown
                                    aria-hidden="true"
                                    className={`size-4 transition-transform ${
                                      isExpanded ? "rotate-180" : ""
                                    }`}
                                  />
                                </Button>
                              </>
                            )}

                            {!isSwapMode ? (
                              <Button
                                type="button"
                                v3Tone="blue"
                                size="sm"
                                onClick={() => {
                                  playRetroConfirmSound();
                                  onAddPokemonToAlly(item.pokemon);
                                }}
                                aria-label={`Escolher ${item.pokemon.name}`}
                              >
                                <Plus className="size-3.5" aria-hidden="true" />
                                <span>ESCOLHER</span>
                              </Button>
                            ) : activeOutgoing ? (
                              <Button
                                type="button"
                                v3Tone={"improvesTeam" in item && item.improvesTeam ? "blue" : "cream"}
                                size="sm"
                                onClick={() => {
                                  if (rankingPending) return;
                                  playRetroConfirmSound();
                                  onReplacePokemonInAlly(activeOutgoing.pokemon.id, item.pokemon);
                                  setSelectedOutgoingId(null);
                                }}
                                aria-label={`Substituir ${activeOutgoing.pokemon.name} por ${item.pokemon.name}`}
                              >
                                <ArrowLeftRight className="size-3.5" aria-hidden="true" />
                                <span>TROCAR</span>
                              </Button>
                            ) : null}
                          </div>
                        </div>

                        {/* Detalhes expandidos (#1 sempre visível; #2-#15 via DETALHES) */}
                        {isExpanded && (
                          <>
                            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-x-5 gap-y-2.5 border-t-2 border-v3-cream-2 pt-3">
                              <ScoreMeter
                                label="ATAQUE"
                                value={item.components.attack * 100}
                                tone="attack"
                              />
                              <ScoreMeter
                                label="DEFESA"
                                value={item.components.defense * 100}
                                tone="defense"
                              />
                              <ScoreMeter
                                label="STATS"
                                value={item.components.stats * 100}
                                tone="stats"
                              />
                              <ScoreMeter
                                label="REDUND."
                                value={item.components.redundancy * 100}
                                tone="redundancy"
                              />
                            </div>

                            <CandidateImpactDetails impact={item.impact} />

                            <div className="rounded-none border-2 border-v3-ink bg-white p-3">
                              <p className="v3-font-pixel mb-1.5 flex items-center gap-1.5 text-[0.8125rem] font-bold tracking-[0.08em] uppercase text-v3-green">
                                <Check className="size-4 shrink-0" aria-hidden="true" />
                                <span>JUSTIFICATIVAS</span>
                              </p>
                              <ul className="flex flex-col gap-1">
                                {item.reasons.map((reason, rIdx) => (
                                  <li
                                    key={rIdx}
                                    className="v3-body flex items-start gap-2 text-[0.9375rem] leading-snug text-v3-ink"
                                  >
                                    <span aria-hidden="true" className="text-v3-green">
                                      ▸
                                    </span>
                                    <span>{reason}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      <ArenaDialogs library={library} openTeam={openTeam} allyCount={allyTeam.length} />
    </div>
  );
}
