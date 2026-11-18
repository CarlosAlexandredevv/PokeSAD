"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "@/components/accessible-image";
import {
  ChevronLeft,
  Sliders,
  Share2,
  CheckCircle2,
  Plus,
} from "lucide-react";
import { AccessibilityLauncher } from "@/components/accessibility-toolbar";
import { Button } from "@/components/ui/8bit/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/8bit/card";
import { Badge } from "@/components/ui/8bit/badge";
import { ScoreRing } from "@/components/score-ring";
import { type RegionId } from "@/features/pokemon/generations";
import { type Pokemon } from "@/features/pokemon/pool";
import { RegionFilter } from "@/components/region-filter";
import { TYPE_COLORS } from "@/features/pokemon/types";
import { getRecommendations, type RecommendationResult } from "@/features/engine/recommend";
import { type Weights } from "@/features/engine/scoring";
import { type ShareSliders } from "@/features/share/link";
import { playRetroConfirmSound, playRetroSelectSound } from "@/features/audio/sound-effects";
import { FullTeamSkeleton, RankingSkeleton } from "@/components/loading-skeletons";
import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";

type RecommendationViewProps = {
  allyTeam: Pokemon[];
  opponentTeam: Pokemon[];
  initialMode: "complement" | "opponent";
  onBack: () => void;
  onAddPokemonToAlly: (pokemon: Pokemon) => void;
  boxIds: readonly number[];
  onOpenBox: () => void;
  sliders: ShareSliders;
  onSlidersChange: (sliders: ShareSliders) => void;
  regions: RegionId[];
  onRegionsChange: (regions: RegionId[]) => void;
  onShare: () => void;
};

const PARTY_SIZE = 6;

const NUMBER_WORDS: Record<number, string> = {
  1: "uma",
  2: "duas",
  3: "três",
  4: "quatro",
  5: "cinco",
  6: "seis",
};

function capitalize(text: string): string {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

function fullTeamSubtitle(allyTeam: readonly Pokemon[]): string {
  const missing = PARTY_SIZE - allyTeam.length;
  const slotsWord = missing === 1 ? "outra vaga" : `outras ${NUMBER_WORDS[missing] ?? missing} vagas`;
  if (allyTeam.length === 0) {
    return "O sistema monta as seis vagas ideais para o confronto.";
  }
  if (allyTeam.length === 1) {
    return `${capitalize(allyTeam[0].name)} fica e o sistema completa as ${slotsWord}.`;
  }
  return `Seus ${allyTeam.length} Pokémon ficam e o sistema completa as ${slotsWord}.`;
}

function CompactPartyStrip({
  label,
  team,
  tone,
}: {
  label: string;
  team: Pokemon[];
  tone: "ally" | "opponent";
}) {
  const openSlots = Math.max(0, PARTY_SIZE - team.length);

  return (
    <div
      data-slot="decision-strip"
      className={`flex flex-wrap items-center gap-3 px-4 py-3.5 text-white sm:px-6 ${
        tone === "ally" ? "bg-[#0B5FD0]" : "bg-[#C42A44]"
      }`}
    >
      <span className="shrink-0 text-base font-bold tracking-wide retro text-white sm:text-lg">
        {label}
      </span>

      <ul className="flex min-w-0 flex-wrap items-center gap-2">
        {team.map((pokemon) => (
          <li
            key={pokemon.id}
            className="inline-flex h-8 items-center gap-1.5 border-2 border-[#1A1F36] bg-white px-2.5 text-[#1A1F36] shadow-xs"
          >
            <Image
              src={pokemon.sprite}
              alt=""
              width={22}
              height={22}
              unoptimized
              className="pixelated size-5 shrink-0 object-contain"
            />
            <span className="text-[0.5625rem] leading-none font-bold capitalize retro text-[#1A1F36]">
              {pokemon.name}
            </span>
          </li>
        ))}
        {Array.from({ length: openSlots }, (_, index) => {
          const slotNumber = team.length + index + 1;
          return (
            <li
              key={`vaga-${slotNumber}`}
              title={`Vaga ${slotNumber}`}
              className="flex size-8 items-center justify-center border-2 border-dashed border-white/75 bg-white/10 text-[0.5625rem] font-bold retro text-white"
            >
              {slotNumber}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function RecommendationView({
  allyTeam,
  opponentTeam,
  initialMode,
  onBack,
  onAddPokemonToAlly,
  boxIds,
  onOpenBox,
  sliders,
  onSlidersChange,
  regions,
  onRegionsChange,
  onShare,
}: RecommendationViewProps) {
  const mode = initialMode;
  const [showSliders, setShowSliders] = useState(false);
  const [useBox, setUseBox] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("pokesad-box-filter") === "on";
  });

  function toggleUseBox() {
    playRetroSelectSound();
    setUseBox((current) => {
      const next = !current;
      window.localStorage.setItem("pokesad-box-filter", next ? "on" : "off");
      return next;
    });
  }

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

  const requestKey = useMemo(
    () =>
      JSON.stringify({
        mode,
        ally: allyTeam.map((pokemon) => pokemon.id),
        opponent: opponentTeam.map((pokemon) => pokemon.id),
        weights: normalizedWeights,
        regions,
        useBox,
        boxIds,
      }),
    [mode, allyTeam, opponentTeam, normalizedWeights, regions, useBox, boxIds],
  );

  const [snapshot, setSnapshot] = useState<{ key: string; result: RecommendationResult } | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSnapshot({
        key: requestKey,
        result: getRecommendations(
          allyTeam,
          opponentTeam,
          mode,
          normalizedWeights,
          5,
          regions,
          useBox ? boxIds : null,
        ),
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [requestKey, allyTeam, opponentTeam, mode, normalizedWeights, regions, useBox, boxIds]);

  const result = snapshot?.result ?? null;
  const rankingPending = snapshot?.key !== requestKey;

  return (
    <div className="flex min-h-full w-full min-w-0 flex-1 flex-col bg-background text-foreground animate-in fade-in duration-300">
      <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {rankingPending
          ? "Atualizando recomendações."
          : result
            ? `${result.ranking.length} recomendações disponíveis.${
                result.ranking[0]
                  ? ` Primeiro colocado: ${result.ranking[0].pokemon.name}, pontuação ${result.ranking[0].score.toFixed(1)}.`
                  : ""
              }`
            : ""}
      </p>

      {/* Top Stage Header Bar (Page 4) */}
      <header
        data-slot="arena-stage"
        className="w-full shrink-0 border-b-4 border-foreground bg-[#1A1F36] text-white shadow-md"
      >
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <Image
                src="/pokeball-pixel.svg"
                alt="PokeSAD"
                width={24}
                height={24}
                className="pixelated size-5 shrink-0 sm:size-6"
              />
              <span className="text-sm font-bold tracking-wider retro text-white sm:text-base">
                PokeSAD
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                playRetroSelectSound();
                onBack();
              }}
              aria-label={mode === "opponent" ? "Editar times" : "Editar time"}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1 border-2 border-white/30 bg-white/10 px-2.5 py-1.5 text-[0.5625rem] retro text-white transition-colors hover:bg-white/20 sm:px-3 sm:text-[0.625rem]"
            >
              <ChevronLeft className="size-3.5 shrink-0" />
              <span>{mode === "opponent" ? "Editar times" : "Editar time"}</span>
            </button>

            <span className="inline-flex min-h-8 items-center border-2 border-[#1A1F36] bg-[#FFC93C] px-3 py-1 text-[0.5rem] font-bold retro text-[#1A1F36] sm:text-[0.5625rem]">
              {mode === "opponent" ? "Modo counter oponente" : "Modo complementar"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onShare}
              aria-label="Compartilhar"
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 border-2 border-white/30 bg-white/10 px-2.5 py-1.5 text-[0.5625rem] retro text-white transition-colors hover:bg-white/20 sm:px-3 sm:text-[0.625rem]"
            >
              <Share2 className="size-3.5 shrink-0" />
              <span>Compartilhar</span>
            </button>

            <button
              type="button"
              aria-pressed={showSliders}
              onClick={() => {
                playRetroSelectSound();
                setShowSliders((prev) => !prev);
              }}
              className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 border-2 px-2.5 py-1.5 text-[0.5625rem] retro transition-colors sm:px-3 sm:text-[0.625rem] ${
                showSliders
                  ? "border-[#FFC93C] bg-[#FFC93C] font-bold text-[#1A1F36]"
                  : "border-white/30 bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              <Sliders className="size-3.5 shrink-0" />
              <span>Pesos</span>
            </button>

            <AccessibilityLauncher />
          </div>
        </div>
      </header>

      {/* Full-Bleed Split Compact Party Strip (Você vs Eles) */}
      <section
        className={`grid w-full shrink-0 grid-cols-1 border-b-4 border-foreground ${
          mode === "opponent" ? "lg:grid-cols-2" : "bg-[#0B5FD0]"
        }`}
      >
        <div className={mode === "opponent" ? "lg:border-r-2 lg:border-foreground" : "mx-auto w-full max-w-7xl"}>
          <CompactPartyStrip label="Você" team={allyTeam} tone="ally" />
        </div>
        {mode === "opponent" && (
          <div>
            <CompactPartyStrip label="Eles" team={opponentTeam} tone="opponent" />
          </div>
        )}
      </section>

      {/* Main Sheet Content */}
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 pb-12 sm:px-6">
        {/* Region + Minha box Filter Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <RegionFilter selected={regions} onChange={onRegionsChange} />
          <button
            type="button"
            aria-pressed={useBox}
            onClick={toggleUseBox}
            className={`min-h-8 shrink-0 cursor-pointer border-2 px-2.5 py-1 text-[0.5rem] whitespace-nowrap retro sm:text-[0.5625rem] ${
              useBox
                ? "border-foreground bg-foreground font-bold text-background"
                : "border-border bg-muted/60 text-foreground hover:border-foreground"
            }`}
          >
            Minha box ({boxIds.length})
          </button>
        </div>

        {/* Weight Sliders Drawer (Collapsible) */}
        {showSliders && (
          <Card
            data-slot="sliders-card"
            className="border-[#FFC93C] bg-card shadow-xl animate-in slide-in-from-top-2 dark:border-[#FFC93C]"
          >
            <CardHeader className="flex flex-col items-start gap-1 pb-2 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle className="flex min-w-0 items-start gap-2 text-[0.625rem] leading-relaxed text-foreground retro sm:text-sm">
                <Sliders className="mt-0.5 size-4 shrink-0 text-[#FFC93C]" />
                Ajuste de pesos
              </CardTitle>
              <span className="shrink-0 text-[0.5rem] text-muted-foreground retro sm:text-[0.5625rem]">
                Recalcula em tempo real
              </span>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="flex flex-col gap-1.5 border-2 border-border bg-background p-2.5">
                <div className="flex items-center justify-between text-[0.625rem] retro">
                  <span className="font-bold text-[#C42A44] dark:text-red-400">Ataque</span>
                  <span>
                    {sliders.attack} ({(normalizedWeights.attack * 100).toFixed(0)}%)
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Peso do ataque"
                  min="0"
                  max="10"
                  value={sliders.attack}
                  onChange={(e) => onSlidersChange({ ...sliders, attack: Number(e.target.value) })}
                  className="cursor-pointer accent-[#C42A44]"
                />
                <span className="text-[0.5rem] text-muted-foreground">
                  Eficácia contra tipos inimigos
                </span>
              </div>

              <div className="flex flex-col gap-1.5 border-2 border-border bg-background p-2.5">
                <div className="flex items-center justify-between text-[0.625rem] retro">
                  <span className="font-bold text-[#0B5FD0] dark:text-blue-400">Defesa</span>
                  <span>
                    {sliders.defense} ({(normalizedWeights.defense * 100).toFixed(0)}%)
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Peso da defesa"
                  min="0"
                  max="10"
                  value={sliders.defense}
                  onChange={(e) => onSlidersChange({ ...sliders, defense: Number(e.target.value) })}
                  className="cursor-pointer accent-[#0B5FD0]"
                />
                <span className="text-[0.5rem] text-muted-foreground">
                  Resistência a ataques inimigos
                </span>
              </div>

              <div className="flex flex-col gap-1.5 border-2 border-border bg-background p-2.5">
                <div className="flex items-center justify-between text-[0.625rem] retro">
                  <span className="font-bold text-[#0A7C52] dark:text-emerald-400">Stats (BST)</span>
                  <span>
                    {sliders.stats} ({(normalizedWeights.stats * 100).toFixed(0)}%)
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Peso dos atributos de base"
                  min="0"
                  max="10"
                  value={sliders.stats}
                  onChange={(e) => onSlidersChange({ ...sliders, stats: Number(e.target.value) })}
                  className="cursor-pointer accent-[#0A7C52]"
                />
                <span className="text-[0.5rem] text-muted-foreground">
                  Soma de atributos base (máx 600)
                </span>
              </div>

              <div className="flex flex-col gap-1.5 border-2 border-border bg-background p-2.5">
                <div className="flex items-center justify-between text-[0.625rem] retro">
                  <span className="font-bold text-amber-600 dark:text-amber-400">Redundância</span>
                  <span>{sliders.redundancy}%</span>
                </div>
                <input
                  type="range"
                  aria-label="Penalidade de redundância em porcentagem"
                  min="0"
                  max="30"
                  value={sliders.redundancy}
                  onChange={(e) => onSlidersChange({ ...sliders, redundancy: Number(e.target.value) })}
                  className="cursor-pointer accent-amber-500"
                />
                <span className="text-[0.5rem] text-muted-foreground">
                  Penaliza tipos repetidos no time
                </span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Full Team Proposal (Page 4 Green Box) */}
        {rankingPending && !result && allyTeam.length < 6 ? (
          <FullTeamSkeleton />
        ) : result?.fullTeamPreview && result.fullTeamPreview.length === 6 && allyTeam.length < 6 ? (
          <section
            data-slot="full-team-proposal"
            className="border-4 border-[#0A7C52] bg-[#0A7C52]/10 p-4 shadow-md sm:p-5"
          >
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <h2 className="text-xs font-bold leading-relaxed retro text-[#0A7C52] sm:text-sm dark:text-emerald-400">
                  Proposta de time completo
                </h2>
                <p className="mt-1 text-[0.625rem] text-[#0A7C52]/90 retro dark:text-emerald-300/90">
                  {fullTeamSubtitle(allyTeam)}
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  playRetroConfirmSound();
                  for (const poke of result.fullTeamPreview ?? []) {
                    if (!allyTeam.some((member) => member.id === poke.id)) {
                      onAddPokemonToAlly(poke);
                    }
                  }
                }}
                className="h-9 shrink-0 cursor-pointer gap-1.5 bg-[#0A7C52] px-4 text-[0.5625rem] font-bold text-white retro hover:bg-[#086342] dark:bg-[#0A7C52] dark:text-white dark:hover:bg-[#0c9160]"
              >
                <Plus className="size-3.5" />
                <span>Escolher time</span>
              </Button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {result.fullTeamPreview.map((poke, pIdx) => {
                const isOriginal = allyTeam.some((member) => member.id === poke.id);
                return (
                  <div
                    key={poke.id}
                    className={`flex flex-col items-center gap-2 border-[3px] bg-card p-3 text-center shadow-xs ${
                      isOriginal ? "border-[#0B5FD0]" : "border-[#0A7C52]"
                    }`}
                  >
                    <span className="w-full text-left text-[0.5rem] font-bold retro text-muted-foreground">
                      #{pIdx + 1}
                    </span>
                    <div className="flex size-16 shrink-0 items-center justify-center border-2 border-dashed border-border bg-background/80 p-1.5">
                      <Image
                        src={poke.sprite}
                        alt=""
                        width={52}
                        height={52}
                        unoptimized
                        className="pixelated size-full object-contain"
                      />
                    </div>
                    <span className="w-full truncate text-center text-[0.5625rem] font-bold capitalize retro text-foreground">
                      {poke.name}
                    </span>
                    <span
                      className={`text-[0.5rem] font-bold retro ${
                        isOriginal
                          ? "text-[#0B5FD0] dark:text-blue-400"
                          : "text-[#0A7C52] dark:text-emerald-400"
                      }`}
                    >
                      {isOriginal ? "Membro atual" : "Recomendado"}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* Top Recommendations Grid (Page 4) */}
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-bold tracking-wide retro text-foreground sm:text-base">
              Top recomendações
            </h2>
            <span className="text-[0.5625rem] retro text-muted-foreground">
              {rankingPending && result ? "Recalculando..." : `${result?.ranking.length ?? 5} melhores`}
            </span>
          </div>

          {rankingPending && result ? (
            <LoadingStatus label="Recalculando recomendações">
              <Skeleton className="h-3 w-full" />
            </LoadingStatus>
          ) : null}

          <div className={rankingPending && result ? "opacity-60" : ""}>
            {!result ? (
              <RankingSkeleton />
            ) : mode === "opponent" && opponentTeam.length === 0 ? (
              <div className="border-2 border-dashed border-[#C42A44]/50 bg-[#C42A44]/10 px-4 py-10 text-center">
                <p className="text-[0.625rem] font-bold retro text-[#C42A44] dark:text-red-400">
                  Nenhum oponente definido
                </p>
                <p className="mx-auto mt-2 max-w-sm text-[0.5625rem] retro text-muted-foreground">
                  Volte para a arena e adicione pelo menos 1 Pokémon na equipe inimiga para gerar a recomendação de counter.
                </p>
                <button
                  type="button"
                  onClick={onBack}
                  className="mt-4 cursor-pointer border-2 border-[#C42A44] bg-background px-3 py-1.5 text-[0.625rem] font-bold retro text-[#C42A44] dark:text-red-400"
                >
                  Voltar para a Arena
                </button>
              </div>
            ) : useBox && boxIds.length === 0 ? (
              <div className="border-2 border-dashed border-border py-10 text-center">
                <p className="text-[0.625rem] retro text-muted-foreground">Sua box está vazia</p>
                <button
                  type="button"
                  onClick={() => {
                    playRetroSelectSound();
                    onOpenBox();
                  }}
                  className="mt-3 cursor-pointer border-2 border-foreground bg-background px-3 py-1.5 text-[0.625rem] font-bold retro text-foreground"
                >
                  Abrir Poké PC
                </button>
              </div>
            ) : result.ranking.length === 0 && useBox ? (
              <p className="border-2 border-dashed border-border py-10 text-center text-[0.625rem] retro text-muted-foreground">
                Nenhum Pokémon da sua box entra nesse ranking.
              </p>
            ) : result.ranking.length === 0 ? (
              <p className="border-2 border-dashed border-border py-10 text-center text-[0.625rem] retro text-muted-foreground">
                Nenhum candidato nessa região.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {result.ranking.map((item, idx) => {
                  const isFirst = idx === 0;

                  return (
                    <Card
                      key={item.pokemon.id}
                      data-slot="ranking-card"
                      data-rank={idx + 1}
                      className={
                        isFirst
                          ? "border-[#FFC93C] shadow-xl dark:border-[#FFC93C]"
                          : "border-foreground/50 shadow-sm dark:border-ring"
                      }
                    >
                      <CardContent
                        className={`flex flex-1 flex-col gap-3.5 p-4 ${
                          isFirst ? "bg-[#FFF9E6] dark:bg-[#FFC93C]/10" : ""
                        }`}
                      >
                        {/* Top Row: Rank Badge + Dashed Sprite + Score Ring */}
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <Badge
                              data-slot="rank-badge"
                              className={`px-2 py-0.5 text-[0.5625rem] font-black ${
                                isFirst
                                  ? "border-[#1A1F36] bg-[#FFC93C] text-[#1A1F36]"
                                  : "border-foreground bg-[#1A1F36] text-white dark:bg-foreground dark:text-background"
                              }`}
                            >
                              #{idx + 1}
                            </Badge>

                            <div className="flex size-16 shrink-0 items-center justify-center border-2 border-dashed border-foreground/30 bg-background/85 p-1.5">
                              <Image
                                src={item.pokemon.sprite}
                                alt={item.pokemon.name}
                                width={56}
                                height={56}
                                unoptimized
                                className="pixelated size-full object-contain drop-shadow"
                              />
                            </div>
                          </div>

                          <ScoreRing score={item.score} highlight={isFirst} />
                        </div>

                        {/* Name, Dex # & Types + BST */}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <h3 className="text-sm leading-snug font-bold capitalize retro text-foreground">
                              {item.pokemon.name}
                            </h3>
                            <span className="text-[0.5625rem] retro text-muted-foreground">
                              #{String(item.pokemon.id).padStart(3, "0")}
                            </span>
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {item.pokemon.types.map((t) => {
                              const cfg = TYPE_COLORS[t] || {
                                bg: "bg-zinc-600",
                                text: "text-white",
                                label: t,
                              };
                              return (
                                <span
                                  key={t}
                                  data-slot="type-chip"
                                  className={`px-2 py-0.5 text-[0.5rem] font-bold uppercase retro ${cfg.bg} ${cfg.text}`}
                                >
                                  {cfg.label}
                                </span>
                              );
                            })}
                            <span className="ml-1 text-[0.5rem] retro text-muted-foreground">
                              BST {item.pokemon.bst}
                            </span>
                          </div>
                        </div>

                        {/* 4 Component Progress Bars */}
                        <div className="flex flex-col gap-2.5 border-t border-border pt-3">
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center justify-between gap-1 text-[0.5rem] retro">
                              <span data-slot="score-label" className="font-bold text-foreground">
                                Ataque
                              </span>
                              <span className="font-bold tabular-nums">
                                {(item.components.attack * 100).toFixed(0)}%
                              </span>
                            </div>
                            <div data-slot="score-meter" className="h-2.5 w-full overflow-hidden bg-muted">
                              <div
                                data-slot="score-meter-fill"
                                className="h-full bg-[#C42A44]"
                                style={{ width: `${Math.min(100, item.components.attack * 100)}%` }}
                              />
                            </div>
                          </div>

                          <div className="flex flex-col gap-1">
                            <div className="flex items-center justify-between gap-1 text-[0.5rem] retro">
                              <span data-slot="score-label" className="font-bold text-foreground">
                                Defesa
                              </span>
                              <span className="font-bold tabular-nums">
                                {(item.components.defense * 100).toFixed(0)}%
                              </span>
                            </div>
                            <div data-slot="score-meter" className="h-2.5 w-full overflow-hidden bg-muted">
                              <div
                                data-slot="score-meter-fill"
                                className="h-full bg-[#0B5FD0]"
                                style={{ width: `${Math.min(100, item.components.defense * 100)}%` }}
                              />
                            </div>
                          </div>

                          <div className="flex flex-col gap-1">
                            <div className="flex items-center justify-between gap-1 text-[0.5rem] retro">
                              <span data-slot="score-label" className="font-bold text-foreground">
                                Stats
                              </span>
                              <span className="font-bold tabular-nums">
                                {(item.components.stats * 100).toFixed(0)}%
                              </span>
                            </div>
                            <div data-slot="score-meter" className="h-2.5 w-full overflow-hidden bg-muted">
                              <div
                                data-slot="score-meter-fill"
                                className="h-full bg-[#0A7C52]"
                                style={{ width: `${Math.min(100, item.components.stats * 100)}%` }}
                              />
                            </div>
                          </div>

                          <div className="flex flex-col gap-1">
                            <div className="flex items-center justify-between gap-1 text-[0.5rem] retro">
                              <span data-slot="score-label" className="font-bold text-foreground">
                                Redundância
                              </span>
                              <span className="font-bold tabular-nums">
                                {(item.components.redundancy * 100).toFixed(0)}%
                              </span>
                            </div>
                            <div data-slot="score-meter" className="h-2.5 w-full overflow-hidden bg-muted">
                              <div
                                data-slot="score-meter-fill"
                                className="h-full bg-amber-500"
                                style={{ width: `${Math.min(100, item.components.redundancy * 100)}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Rule-Based Reasons (RN10: pelo menos 3 justificativas) */}
                        <div className="flex flex-col gap-1.5 border border-border/80 bg-background/70 p-2.5">
                          <span className="flex items-start gap-1.5 text-[0.5rem] leading-relaxed font-bold retro text-foreground">
                            <CheckCircle2 className="mt-0.5 size-3 shrink-0 text-[#0A7C52] dark:text-emerald-400" />
                            <span>Justificativas</span>
                          </span>
                          <ul className="flex list-disc flex-col gap-1 pl-4 text-xs leading-relaxed text-muted-foreground">
                            {item.reasons.map((reason, rIdx) => (
                              <li key={rIdx}>{reason}</li>
                            ))}
                          </ul>
                        </div>

                        {allyTeam.length < 6 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              playRetroConfirmSound();
                              onAddPokemonToAlly(item.pokemon);
                            }}
                            aria-label={`Escolher ${item.pokemon.name}`}
                            className={`mt-auto h-9 w-full cursor-pointer gap-1.5 text-[0.5625rem] font-bold retro ${
                              isFirst
                                ? "bg-[#1A1F36] text-white hover:bg-[#2a3152] dark:bg-[#FFC93C] dark:text-[#1A1F36] dark:hover:bg-[#ffd45e]"
                                : "bg-[#0B5FD0] text-white hover:bg-[#094eb0] dark:bg-[#0B5FD0] dark:text-white dark:hover:bg-[#196fe3]"
                            }`}
                          >
                            <Plus className="size-3.5" />
                            <span>Escolher</span>
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
