"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "@/components/accessible-image";
import {
  ArrowLeft,
  Sparkles,
  Sliders,
  Share2,
  CheckCircle2,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/8bit/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/8bit/card";
import { Badge } from "@/components/ui/8bit/badge";
import { type RegionId } from "@/features/pokemon/generations";
import { type Pokemon } from "@/features/pokemon/pool";
import { RegionFilter } from "@/components/region-filter";
import { TYPE_COLORS } from "@/features/pokemon/types";
import { getRecommendations } from "@/features/engine/recommend";
import { type Weights } from "@/features/engine/scoring";
import { type ShareSliders } from "@/features/share/link";
import { playRetroConfirmSound, playRetroSelectSound } from "@/features/audio/sound-effects";
import { FullTeamSkeleton, RankingSkeleton } from "@/components/loading-skeletons";
import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";
import type { RecommendationResult } from "@/features/engine/recommend";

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

// Tamanho máximo do time Pokémon para recomendação
const PARTY_SIZE = 6;

const partyTone = {
  ally: {
    title: "text-blue-600 dark:text-blue-400",
    filled: "border-blue-600/50 bg-blue-600/10",
    empty: "border-dashed border-blue-600/35 bg-blue-600/5 text-blue-600/50",
  },
  opponent: {
    title: "text-red-600 dark:text-red-400",
    filled: "border-red-600/50 bg-red-600/10",
    empty: "border-dashed border-red-600/35 bg-red-600/5 text-red-600/50",
  },
} as const;

function PartyStrip({
  label,
  team,
  tone,
}: {
  label: string;
  team: Pokemon[];
  tone: keyof typeof partyTone;
}) {
  const styles = partyTone[tone];
  const openSlots = PARTY_SIZE - team.length;

  return (
    <div className="min-w-0">
      <div className={`mb-1.5 flex items-baseline justify-between gap-2 text-[0.625rem] retro font-bold ${styles.title}`}>
        <span>{label}</span>
        <span>
          {team.length}/{PARTY_SIZE}
        </span>
      </div>
      <ul className="flex min-h-8 flex-wrap items-center gap-1">
        {team.map((pokemon) => (
          <li
            key={pokemon.id}
            className={`flex items-center gap-1 border py-0.5 pr-1.5 pl-0.5 ${styles.filled}`}
          >
            <Image
              src={pokemon.sprite}
              alt=""
              width={24}
              height={24}
              unoptimized
              className="pixelated size-6 object-contain"
            />
            <span className="text-[0.5625rem] leading-none retro font-bold capitalize text-foreground">
              {pokemon.name}
            </span>
          </li>
        ))}
        {Array.from({ length: openSlots }, (_, index) => (
          <li
            key={`vaga-${team.length + index + 1}`}
            title={`Vaga ${team.length + index + 1}`}
            className={`flex size-7 items-center justify-center border text-[0.5rem] retro ${styles.empty}`}
          >
            {team.length + index + 1}
          </li>
        ))}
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

  // Normalize weights whenever sliders change (sum of atk+def+stats normalized to 1)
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
    <div className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-4 px-0 py-1 pb-8 sm:gap-5 sm:p-6 sm:pb-12 animate-in fade-in duration-300">
      <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {rankingPending ? "Atualizando recomendações." : result ? `${result.ranking.length} recomendações disponíveis.${result.ranking[0] ? ` Primeiro colocado: ${result.ranking[0].pokemon.name}, pontuação ${result.ranking[0].score.toFixed(1)}.` : ""}` : ""}
      </p>
      <section className="border-4 border-foreground bg-card shadow-xl">
        <div className="flex flex-wrap items-center gap-2 border-b-2 border-foreground p-2 sm:gap-3 sm:p-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              playRetroSelectSound();
              onBack();
            }}
            aria-label={mode === "opponent" ? "Editar times" : "Editar time"}
            className="h-9 shrink-0 cursor-pointer gap-1.5 px-2 text-[0.5625rem] retro sm:text-[0.625rem]"
          >
            <ArrowLeft className="size-3.5" />
            <span className="sm:hidden">VOLTAR</span>
            <span className="hidden sm:inline">{mode === "opponent" ? "EDITAR TIMES" : "EDITAR TIME"}</span>
          </Button>

          <Badge
            variant="outline"
            className={`max-w-full min-w-0 truncate text-[0.5rem] retro uppercase py-1 sm:text-[0.5625rem] ${
              mode === "opponent"
                ? "bg-red-600/10 text-red-600 border-red-600"
                : "bg-blue-600/10 text-blue-600 border-blue-600"
            }`}
          >
            <span className="sm:hidden">{mode === "opponent" ? "COUNTER" : "COMPLEMENTAR"}</span>
            <span className="hidden sm:inline">
              {mode === "opponent" ? "MODO COUNTER OPONENTE" : "MODO COMPLEMENTAR"}
            </span>
          </Badge>

          <div className="ml-auto flex shrink-0 items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onShare}
              aria-label="Compartilhar"
              className="text-[0.625rem] retro flex items-center gap-1.5"
            >
              <Share2 className="size-3" />
              <span className="hidden sm:inline">COMPARTILHAR</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                playRetroSelectSound();
                setShowSliders((prev) => !prev);
              }}
              className="text-[0.625rem] retro flex items-center gap-1.5"
            >
              <Sliders className="size-3" />
              <span className="hidden sm:inline">PESOS</span>
            </Button>
          </div>
        </div>

        <div
          className={`grid grid-cols-1 gap-3 p-2 sm:p-3 ${
            mode === "opponent" ? "md:grid-cols-2 md:gap-4" : ""
          }`}
        >
          <PartyStrip label="SEU TIME" team={allyTeam} tone="ally" />
          {mode === "opponent" && (
            <div className="md:border-l md:border-border md:pl-4">
              <PartyStrip label="OPONENTES" team={opponentTeam} tone="opponent" />
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t-2 border-foreground px-2 py-2 sm:px-3">
          <RegionFilter selected={regions} onChange={onRegionsChange} />
          <button
            type="button"
            onClick={toggleUseBox}
            className={`px-2 py-1 border-2 cursor-pointer whitespace-nowrap shrink-0 uppercase text-[0.5rem] sm:text-[0.5625rem] retro ${
              useBox
                ? "bg-foreground text-background border-foreground font-bold"
                : "bg-background text-muted-foreground border-border hover:text-foreground"
            }`}
          >
            Minha box ({boxIds.length})
          </button>
        </div>
      </section>

      {/* Weight Sliders Drawer (Collapsible) */}
      {showSliders && (
        <Card data-slot="sliders-card" className="border-4 border-yellow-500 bg-card/95 shadow-xl animate-in slide-in-from-top-2">
          <CardHeader className="flex flex-col items-start gap-1 pb-2 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="flex min-w-0 items-start gap-2 text-[0.625rem] leading-relaxed text-yellow-500 retro sm:text-sm">
              <Sliders className="mt-0.5 size-4 shrink-0" />
              AJUSTE DE PESOS
            </CardTitle>
            <span className="shrink-0 text-[0.5rem] text-muted-foreground retro sm:text-[0.5625rem]">
              RECALCULA EM TEMPO REAL
            </span>
          </CardHeader>
          <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Attack Slider */}
            <div className="flex flex-col gap-1.5 p-2.5 bg-background border border-border">
              <div className="flex items-center justify-between text-[0.625rem] retro">
                <span className="font-bold text-red-500">ATAQUE</span>
                <span>{sliders.attack} ({(normalizedWeights.attack * 100).toFixed(0)}%)</span>
              </div>
              <input
                type="range"
                aria-label="Peso do ataque"
                min="0"
                max="10"
                value={sliders.attack}
                onChange={(e) => onSlidersChange({ ...sliders, attack: Number(e.target.value) })}
                className="accent-red-500 cursor-pointer"
              />
              <span className="text-[0.5rem] text-muted-foreground">Eficácia contra tipos inimigos</span>
            </div>

            {/* Defense Slider */}
            <div className="flex flex-col gap-1.5 p-2.5 bg-background border border-border">
              <div className="flex items-center justify-between text-[0.625rem] retro">
                <span className="font-bold text-blue-500">DEFESA</span>
                <span>{sliders.defense} ({(normalizedWeights.defense * 100).toFixed(0)}%)</span>
              </div>
              <input
                type="range"
                aria-label="Peso da defesa"
                min="0"
                max="10"
                value={sliders.defense}
                onChange={(e) => onSlidersChange({ ...sliders, defense: Number(e.target.value) })}
                className="accent-blue-500 cursor-pointer"
              />
              <span className="text-[0.5rem] text-muted-foreground">Resistência a ataques inimigos</span>
            </div>

            {/* Stats BST Slider */}
            <div className="flex flex-col gap-1.5 p-2.5 bg-background border border-border">
              <div className="flex items-center justify-between text-[0.625rem] retro">
                <span className="font-bold text-emerald-500">STATS (BST)</span>
                <span>{sliders.stats} ({(normalizedWeights.stats * 100).toFixed(0)}%)</span>
              </div>
              <input
                type="range"
                aria-label="Peso dos atributos de base"
                min="0"
                max="10"
                value={sliders.stats}
                onChange={(e) => onSlidersChange({ ...sliders, stats: Number(e.target.value) })}
                className="accent-emerald-500 cursor-pointer"
              />
              <span className="text-[0.5rem] text-muted-foreground">Soma de atributos base (máx 600)</span>
            </div>

            {/* Redundancy Penalty Slider */}
            <div className="flex flex-col gap-1.5 p-2.5 bg-background border border-border">
              <div className="flex items-center justify-between text-[0.625rem] retro">
                <span className="font-bold text-amber-500">PENALIDADE REDUNDÂNCIA</span>
                <span>{sliders.redundancy}%</span>
              </div>
              <input
                type="range"
                aria-label="Penalidade de redundância em porcentagem"
                min="0"
                max="30"
                value={sliders.redundancy}
                onChange={(e) => onSlidersChange({ ...sliders, redundancy: Number(e.target.value) })}
                className="accent-amber-500 cursor-pointer"
              />
              <span className="text-[0.5rem] text-muted-foreground">Penaliza tipos repetidos no time</span>
            </div>
          </CardContent>
        </Card>
      )}

      {rankingPending && !result && allyTeam.length < 6 ? (
        <FullTeamSkeleton />
      ) : result?.fullTeamPreview && result.fullTeamPreview.length === 6 ? (
        <Card className="border-4 border-emerald-600 bg-card shadow-xl">
          <CardHeader className="flex flex-col items-start gap-2 border-b-2 border-emerald-600/30 bg-emerald-600/10 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="flex min-w-0 items-start gap-2 text-[0.625rem] leading-relaxed text-emerald-600 retro sm:text-sm dark:text-emerald-400">
              <Sparkles className="mt-0.5 size-4 shrink-0" />
              PROPOSTA DE TIME COMPLETO
            </CardTitle>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                playRetroConfirmSound();
                for (const poke of result.fullTeamPreview ?? []) {
                  if (!allyTeam.some((member) => member.id === poke.id)) {
                    onAddPokemonToAlly(poke);
                  }
                }
              }}
              className="h-9 shrink-0 cursor-pointer gap-1 bg-emerald-600 text-[0.5625rem] text-white retro hover:bg-emerald-700"
            >
              <Plus className="size-3" />
              ESCOLHER TIME
            </Button>
          </CardHeader>
          <CardContent className="p-3 sm:p-4">
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {result.fullTeamPreview.map((poke, pIdx) => {
                const isOriginal = allyTeam.some((member) => member.id === poke.id);
                return (
                  <div
                    key={poke.id}
                    className={`relative flex flex-col items-center border-2 p-2 text-center ${
                      isOriginal
                        ? "bg-blue-600/10 border-blue-600/60"
                        : "bg-emerald-600/10 border-emerald-600/80 shadow-md"
                    }`}
                  >
                    <span className="absolute top-1 left-1 text-[0.5rem] retro font-bold">
                      #{pIdx + 1}
                    </span>
                    <div className="my-1 flex h-12 w-full shrink-0 items-center justify-center overflow-hidden">
                      <Image
                        src={poke.sprite}
                        alt=""
                        width={48}
                        height={48}
                        unoptimized
                        className="pixelated max-h-12 max-w-full object-contain"
                      />
                    </div>
                    <span className="flex min-h-8 w-full shrink-0 items-start justify-center break-words text-center text-[0.5625rem] leading-tight retro font-bold capitalize">
                      {poke.name}
                    </span>
                    <span className="text-[0.5rem] retro text-muted-foreground">
                      {isOriginal ? "Membro Atual" : "Recomendado"}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Main Ranking View */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
          <div className="flex min-w-0 items-start gap-2">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-yellow-400" />
            <h2 className="min-w-0 text-[0.6875rem] leading-relaxed tracking-wide text-foreground retro sm:text-lg">
              TOP RECOMENDAÇÕES
            </h2>
          </div>
          <span className="text-[0.5rem] retro text-muted-foreground sm:text-[0.5625rem]">
            {rankingPending && result ? "RECALCULANDO" : "5 MELHORES"}
          </span>
        </div>

        {rankingPending && result ? (
          <LoadingStatus label="Recalculando recomendações">
            <Skeleton className="h-3 w-full" />
          </LoadingStatus>
        ) : null}

        {/* Ranking List of Cards */}
        <div className={`flex flex-col gap-3 ${rankingPending && result ? "opacity-60" : ""}`}>
          {!result ? (
            <RankingSkeleton />
          ) : mode === "opponent" && opponentTeam.length === 0 ? (
            <div className="border-2 border-dashed border-red-500/50 bg-red-500/10 py-10 px-4 text-center">
              <p className="text-[0.625rem] retro text-red-600 dark:text-red-400 font-bold">NENHUM OPONENTE DEFINIDO</p>
              <p className="text-[0.5625rem] retro text-muted-foreground mt-2 max-w-sm mx-auto">
                Volte para a arena e adicione pelo menos 1 Pokémon na equipe inimiga para gerar a recomendação de counter.
              </p>
              <button
                type="button"
                onClick={onBack}
                className="mt-4 border-2 border-red-600 bg-background px-3 py-1.5 text-[0.625rem] retro font-bold text-red-600 dark:text-red-400 cursor-pointer"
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
                className="mt-3 border-2 border-foreground bg-background px-3 py-1.5 text-[0.625rem] retro font-bold text-foreground cursor-pointer"
              >
                Cadastrar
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
          ) : result.ranking.map((item, idx) => {
            const isFirst = idx === 0;
            const medalColor =
              idx === 0
                ? "bg-yellow-400 text-zinc-950 border-yellow-600"
                : idx === 1
                ? "bg-slate-300 text-zinc-950 border-slate-500"
                : idx === 2
                ? "bg-amber-600 text-white border-amber-800"
                : "bg-background text-muted-foreground border-border";

            return (
              <Card
                key={item.pokemon.id}
                data-slot="ranking-card"
                data-rank={idx + 1}
                className={`transition-all border-4 ${
                  isFirst
                    ? "border-yellow-400 shadow-2xl bg-gradient-to-r from-yellow-500/10 via-card to-card"
                    : "border-foreground shadow-md bg-card"
                }`}
              >
                <CardContent className="p-3 sm:p-5 flex flex-col gap-3">
                  {/* Card Header row */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                      {/* Rank Position */}
                      <div
                        data-slot="rank-badge"
                        className={`size-8 sm:size-9 retro font-black text-xs sm:text-sm flex items-center justify-center border-2 shrink-0 ${medalColor}`}
                      >
                        #{idx + 1}
                      </div>

                      {/* Pokemon Sprite */}
                      <div className="size-14 sm:size-16 shrink-0 overflow-hidden flex items-center justify-center relative">
                        <Image
                          src={item.pokemon.sprite}
                          alt={item.pokemon.name}
                          width={60}
                          height={60}
                          unoptimized
                          className="pixelated size-full object-contain drop-shadow hover:scale-110 transition-transform"
                        />
                      </div>

                      {/* Name & Types */}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                          <h3 className="text-[0.8125rem] leading-snug font-bold capitalize text-foreground retro sm:text-base">
                            {item.pokemon.name}
                          </h3>
                          <span className="text-[0.5625rem] text-muted-foreground retro">
                            #{String(item.pokemon.id).padStart(3, "0")}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 mt-1 flex-wrap">
                          {item.pokemon.types.map((t) => {
                            const cfg = TYPE_COLORS[t] || { bg: "bg-zinc-600", text: "text-white", label: t };
                            return (
                              <span
                                key={t}
                                className={`text-[0.5rem] px-1.5 py-0.5 retro uppercase ${cfg.bg} ${cfg.text}`}
                              >
                                {cfg.label}
                              </span>
                            );
                          })}
                          <span className="text-[0.5625rem] text-muted-foreground retro ml-1">
                            BST {item.pokemon.bst}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Overall Score & Add Button */}
                    <div className="flex items-center gap-3 self-end sm:self-auto">
                      <div className="text-right">
                        <div className="text-lg sm:text-2xl font-black retro text-foreground">
                          {item.score.toFixed(1)}
                        </div>
                        <span className="text-[0.5rem] text-muted-foreground retro uppercase">
                          Score Geral
                        </span>
                      </div>

                      {allyTeam.length < 6 && (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            playRetroConfirmSound();
                            onAddPokemonToAlly(item.pokemon);
                          }}
                          aria-label={`Escolher ${item.pokemon.name}`}
                          className="h-9 cursor-pointer gap-1 bg-blue-600 text-[0.5625rem] text-white retro hover:bg-blue-700"
                        >
                          <Plus className="size-3" />
                          <span className="hidden sm:inline">ESCOLHER</span>
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Component Breakdown Progress Bars */}
                  <div className="grid grid-cols-2 gap-2 border-t border-border pt-2 sm:grid-cols-4">
                    <div className="flex min-w-0 flex-col gap-1 border border-border/60 bg-background p-1.5">
                      <div className="flex min-w-0 items-center justify-between gap-1 text-[0.4375rem] retro sm:text-[0.5rem]">
                        <span data-slot="score-label" className="min-w-0 truncate font-bold text-red-500">ATAQUE</span>
                        <span className="shrink-0">{(item.components.attack * 100).toFixed(0)}%</span>
                      </div>
                      <div data-slot="score-meter" className="w-full h-1.5 bg-muted overflow-hidden">
                        <div
                          data-slot="score-meter-fill"
                          className="h-full bg-red-500"
                          style={{ width: `${Math.min(100, item.components.attack * 100)}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex min-w-0 flex-col gap-1 border border-border/60 bg-background p-1.5">
                      <div className="flex min-w-0 items-center justify-between gap-1 text-[0.4375rem] retro sm:text-[0.5rem]">
                        <span data-slot="score-label" className="min-w-0 truncate font-bold text-blue-500">DEFESA</span>
                        <span className="shrink-0">{(item.components.defense * 100).toFixed(0)}%</span>
                      </div>
                      <div data-slot="score-meter" className="w-full h-1.5 bg-muted overflow-hidden">
                        <div
                          data-slot="score-meter-fill"
                          className="h-full bg-blue-500"
                          style={{ width: `${Math.min(100, item.components.defense * 100)}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex min-w-0 flex-col gap-1 border border-border/60 bg-background p-1.5">
                      <div className="flex min-w-0 items-center justify-between gap-1 text-[0.4375rem] retro sm:text-[0.5rem]">
                        <span data-slot="score-label" className="min-w-0 truncate font-bold text-emerald-500" title="Stats (BST)">STATS</span>
                        <span className="shrink-0">{(item.components.stats * 100).toFixed(0)}%</span>
                      </div>
                      <div data-slot="score-meter" className="w-full h-1.5 bg-muted overflow-hidden">
                        <div
                          data-slot="score-meter-fill"
                          className="h-full bg-emerald-500"
                          style={{ width: `${Math.min(100, item.components.stats * 100)}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex min-w-0 flex-col gap-1 border border-border/60 bg-background p-1.5">
                      <div className="flex min-w-0 items-center justify-between gap-1 text-[0.4375rem] retro sm:text-[0.5rem]">
                        <span data-slot="score-label" className="min-w-0 truncate font-bold text-amber-500" title="Redundância">REDUND.</span>
                        <span className="shrink-0">{(item.components.redundancy * 100).toFixed(0)}%</span>
                      </div>
                      <div data-slot="score-meter" className="w-full h-1.5 bg-muted overflow-hidden">
                        <div
                          data-slot="score-meter-fill"
                          className="h-full bg-amber-500"
                          style={{ width: `${Math.min(100, item.components.redundancy * 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Rule-Based Reasons (RN10: pelo menos 3 justificativas) */}
                  <div className="flex flex-col gap-1.5 bg-muted/40 p-2.5 border border-border/60">
                    <span className="flex items-start gap-1 text-[0.5625rem] leading-relaxed font-bold text-foreground retro">
                      <CheckCircle2 className="mt-0.5 size-3 shrink-0 text-emerald-500" />
                      <span className="min-w-0">JUSTIFICATIVAS</span>
                    </span>
                    <ul className="flex flex-col gap-1 pl-4 list-disc text-[0.625rem] text-muted-foreground leading-relaxed">
                      {item.reasons.map((reason, rIdx) => (
                        <li key={rIdx}>{reason}</li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

    </div>
  );
}
