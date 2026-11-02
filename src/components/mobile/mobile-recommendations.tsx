"use client";

import { useMemo, useState } from "react";
import Image from "@/components/accessible-image";
import {
  ArrowLeft,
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
import { TYPE_COLORS } from "@/features/pokemon/types";
import { getRecommendations, type ScoredPokemon } from "@/features/engine/recommend";
import { type Weights } from "@/features/engine/scoring";
import { type ShareSliders } from "@/features/share/link";
import { type RegionId } from "@/features/pokemon/generations";
import { RegionFilter } from "@/components/region-filter";
import { playRetroConfirmSound, playRetroSelectSound } from "@/features/audio/sound-effects";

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
  onBack: () => void;
  onShare: () => void;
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
  onBack,
  onShare,
}: MobileRecommendationsProps) {
  const [showWeightsDrawer, setShowWeightsDrawer] = useState(false);
  const [expandedCardId, setExpandedCardId] = useState<number | null>(null);
  const [useBox, setUseBox] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("pokesad-box-filter") === "on";
  });

  const toggleUseBox = () => {
    setUseBox((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem("pokesad-box-filter", next ? "on" : "off");
      }
      return next;
    });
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

  const result = useMemo(() => {
    const boxFilter = useBox ? boxIds : null;
    return getRecommendations(
      allyTeam,
      opponentTeam,
      mode,
      normalizedWeights,
      5,
      regions,
      boxFilter,
    );
  }, [allyTeam, opponentTeam, mode, normalizedWeights, regions, useBox, boxIds]);

  const candidates = result.ranking;
  const bestChoice: ScoredPokemon | undefined = candidates[0];
  const otherChoices = candidates.slice(1);
  const allyIds = useMemo(() => new Set(allyTeam.map((p) => p.id)), [allyTeam]);
  const isTeamFull = allyTeam.length >= 6;

  return (
    <div className="flex h-full min-h-0 flex-col bg-background animate-in fade-in duration-200">
      {/* Sticky Header */}
      <div className="sticky top-0 z-20 flex shrink-0 items-center justify-between border-b border-border bg-card/95 px-4 py-3 backdrop-blur-md">
        <button
          type="button"
          onClick={() => {
            playRetroSelectSound();
            onBack();
          }}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted active:scale-95 transition-all cursor-pointer"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Voltar ao time</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              setShowWeightsDrawer(true);
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted active:scale-95 transition-all cursor-pointer"
            aria-label="Ajustar critérios e pesos"
          >
            <SlidersHorizontal className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Critérios</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              onShare();
            }}
            className="flex size-11 cursor-pointer items-center justify-center rounded-xl border border-border bg-background text-foreground hover:bg-muted active:scale-95 transition-all"
            aria-label="Compartilhar análise"
          >
            <Share2 className="size-4" />
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-4 pb-28">
        <div className="mb-4">
          <span className="text-[0.625rem] font-semibold tracking-wider text-muted-foreground uppercase">
            ANÁLISE DE RECOMENDAÇÃO
          </span>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Seu próximo reforço.
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {mode === "opponent"
              ? `Recomendação contra ${opponentTeam.length} oponente(s), buscando vantagem e cobertura.`
              : `Recomendação livre para equilibrar seu time atual de ${allyTeam.length} Pokémon.`}
          </p>
        </div>

        {candidates.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card p-8 text-center text-muted-foreground">
            <Info className="size-8 text-muted-foreground mb-2" />
            <p className="text-sm font-semibold text-foreground">Nenhum Pokémon disponível</p>
            <p className="text-xs text-muted-foreground mt-1 max-w-xs">
              Verifique os filtros de região ou desligue o filtro da Box caso esteja ativo.
            </p>
            <button
              type="button"
              onClick={() => setShowWeightsDrawer(true)}
              className="mt-4 min-h-[44px] rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground cursor-pointer"
            >
              Ajustar filtros
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {/* 1. HERO CARD (1º Colocado) */}
            {bestChoice && (
              <div className="relative flex flex-col rounded-3xl border-2 border-primary/30 bg-card p-5 shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[0.6875rem] font-extrabold text-primary tracking-wide uppercase">
                    Melhor Escolha
                  </span>
                  <span className="text-xs font-mono tabular-nums text-muted-foreground">
                    #{String(bestChoice.pokemon.id).padStart(3, "0")}
                  </span>
                </div>

                {/* Hero Artwork Image */}
                <div className="my-3 flex items-center justify-center rounded-2xl bg-gradient-to-b from-primary/5 to-transparent py-4">
                  <Image
                    src={bestChoice.pokemon.spriteArtwork ?? bestChoice.pokemon.sprite}
                    alt={bestChoice.pokemon.name}
                    width={160}
                    height={150}
                    unoptimized
                    className="max-h-[150px] w-auto object-contain drop-shadow-md"
                  />
                </div>

                {/* Name, Types & Score */}
                <div className="flex items-baseline justify-between gap-2 border-b border-border/50 pb-3">
                  <div>
                    <h3 className="text-xl font-bold capitalize text-foreground">
                      {bestChoice.pokemon.name}
                    </h3>
                    <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                      {bestChoice.pokemon.types.map((type) => {
                        const color = TYPE_COLORS[type.toLowerCase()];
                        return (
                          <span
                            key={type}
                            className={`rounded-md px-2 py-0.5 text-xs font-bold uppercase ${color?.bg ?? "bg-muted"} ${color?.text ?? "text-foreground"}`}
                          >
                            {color?.label ?? type}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-3xl font-black tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {bestChoice.score.toFixed(1)}
                    </span>
                    <span className="text-[0.6875rem] font-semibold text-muted-foreground block">
                      / 100
                    </span>
                  </div>
                </div>

                {/* Reasons List */}
                <div className="my-3">
                  <p className="text-[0.6875rem] font-bold text-muted-foreground uppercase tracking-wider mb-2">
                    Por que ele é o melhor?
                  </p>
                  <ul className="flex flex-col gap-2">
                    {bestChoice.reasons.map((reason, index) => (
                      <li key={index} className="flex items-start gap-2 text-xs leading-snug text-foreground/90">
                        <Check className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Score Breakdown Pills */}
                <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-muted/40 p-2.5 my-1 text-center text-[0.6875rem]">
                  <div>
                    <span className="text-muted-foreground block text-[0.625rem]">Ataque</span>
                    <strong className="text-foreground font-mono">
                      {Math.round(bestChoice.components.attack * 100)}%
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[0.625rem]">Defesa</span>
                    <strong className="text-foreground font-mono">
                      {Math.round(bestChoice.components.defense * 100)}%
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[0.625rem]">Atributos</span>
                    <strong className="text-foreground font-mono">
                      BST {bestChoice.pokemon.bst}
                    </strong>
                  </div>
                </div>

                {/* Primary Action Button */}
                <button
                  type="button"
                  disabled={isTeamFull || allyIds.has(bestChoice.pokemon.id)}
                  onClick={() => {
                    playRetroConfirmSound();
                    onAddPokemonToAlly(bestChoice.pokemon);
                  }}
                  className="mt-3 flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground shadow-md transition-all hover:bg-primary/90 active:scale-98 disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Plus className="size-4" />
                  <span>
                    {allyIds.has(bestChoice.pokemon.id)
                      ? "Já está no seu time"
                      : isTeamFull
                        ? "Seu time está completo (6/6)"
                        : "Adicionar ao meu time"}
                  </span>
                </button>
              </div>
            )}

            {/* 2. DEMAIS CANDIDATOS */}
            {otherChoices.length > 0 && (
              <div className="mt-2 flex flex-col gap-2.5">
                <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider">
                  Outras opções recomendadas
                </h3>

                {otherChoices.map((candidate, rankIndex) => {
                  const isExpanded = expandedCardId === candidate.pokemon.id;
                  const alreadyInTeam = allyIds.has(candidate.pokemon.id);

                  return (
                    <div
                      key={candidate.pokemon.id}
                      className="flex flex-col rounded-2xl border border-border bg-card p-3 shadow-xs transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-[0.6875rem] font-bold text-foreground">
                          {rankIndex + 2}
                        </span>

                        <div className="flex size-14 shrink-0 items-center justify-center">
                          <Image
                            src={candidate.pokemon.sprite}
                            alt=""
                            width={56}
                            height={56}
                            unoptimized
                            className="pixelated size-14 object-contain"
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <h4 className="truncate text-sm font-bold capitalize text-foreground">
                            {candidate.pokemon.name}
                          </h4>
                          <div className="flex items-center gap-1 mt-0.5">
                            {candidate.pokemon.types.map((type) => (
                              <span
                                key={type}
                                className="rounded px-1.5 py-0.2 text-[0.5625rem] font-medium capitalize bg-muted text-muted-foreground"
                              >
                                {TYPE_COLORS[type.toLowerCase()]?.label ?? type}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">
                            {candidate.score.toFixed(1)}
                          </span>
                        </div>

                        <button
                          type="button"
                          disabled={isTeamFull || alreadyInTeam}
                          onClick={() => {
                            playRetroConfirmSound();
                            onAddPokemonToAlly(candidate.pokemon);
                          }}
                          className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-30 disabled:cursor-not-allowed active:scale-95 transition-all"
                          aria-label={`Adicionar ${candidate.pokemon.name} ao time`}
                        >
                          <Plus className="size-4" />
                        </button>
                      </div>

                      {/* Expandable reasons toggle */}
                      <button
                        type="button"
                        onClick={() => setExpandedCardId(isExpanded ? null : candidate.pokemon.id)}
                        className="mt-2 flex w-full cursor-pointer items-center justify-between border-t border-border/50 pt-2 text-[0.6875rem] font-medium text-muted-foreground hover:text-foreground"
                      >
                        <span>{isExpanded ? "Ocultar justificativas" : "Ver justificativas"}</span>
                        {isExpanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                      </button>

                      {isExpanded && (
                        <div className="mt-2 flex flex-col gap-1.5 rounded-xl bg-muted/30 p-2.5 text-xs text-foreground/90 animate-in fade-in">
                          {candidate.reasons.map((reason, idx) => (
                            <div key={idx} className="flex items-start gap-1.5 text-[0.6875rem] leading-snug">
                              <Check className="size-3 shrink-0 text-emerald-500 mt-0.5" />
                              <span>{reason}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Weights and Criteria Modal / Drawer */}
      {showWeightsDrawer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ajustar critérios da análise"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs animate-in fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowWeightsDrawer(false);
          }}
        >
          <div
            className="flex max-h-[85vh] w-full flex-col rounded-t-3xl border-t border-border bg-card p-5 shadow-2xl animate-in slide-in-from-bottom"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <span className="text-[0.625rem] font-semibold text-muted-foreground uppercase">
                  CALIBRAGEM DO MOTOR SAD
                </span>
                <h3 className="text-lg font-bold text-foreground">Critérios da Análise</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowWeightsDrawer(false)}
                className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-muted text-foreground hover:bg-muted/80"
                aria-label="Fechar critérios"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 flex flex-col gap-4">
              {/* Sliders */}
              <div className="flex flex-col gap-3">
                {/* Ataque */}
                <div className="flex flex-col gap-1.5 rounded-xl border border-border p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground">Importância de Ataque</span>
                    <span className="font-mono text-xs font-bold text-primary">{sliders.attack} / 10</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    value={sliders.attack}
                    onChange={(e) => onSlidersChange({ ...sliders, attack: Number(e.target.value) })}
                    className="h-2 w-full cursor-pointer accent-primary"
                    aria-label="Peso do ataque"
                  />
                  <p className="text-[0.625rem] text-muted-foreground">
                    Pontua quem causa dano super efetivo (x2 ou x4).
                  </p>
                </div>

                {/* Defesa */}
                <div className="flex flex-col gap-1.5 rounded-xl border border-border p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground">Importância de Defesa</span>
                    <span className="font-mono text-xs font-bold text-primary">{sliders.defense} / 10</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    value={sliders.defense}
                    onChange={(e) => onSlidersChange({ ...sliders, defense: Number(e.target.value) })}
                    className="h-2 w-full cursor-pointer accent-primary"
                    aria-label="Peso da defesa"
                  />
                  <p className="text-[0.625rem] text-muted-foreground">
                    Pontua quem resiste ou é imune aos tipos adversários.
                  </p>
                </div>

                {/* Atributos Base */}
                <div className="flex flex-col gap-1.5 rounded-xl border border-border p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground">Atributos Base (BST)</span>
                    <span className="font-mono text-xs font-bold text-primary">{sliders.stats} / 10</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    value={sliders.stats}
                    onChange={(e) => onSlidersChange({ ...sliders, stats: Number(e.target.value) })}
                    className="h-2 w-full cursor-pointer accent-primary"
                    aria-label="Peso dos atributos base"
                  />
                  <p className="text-[0.625rem] text-muted-foreground">
                    Prioriza Pokémon com estatísticas brutas mais elevadas.
                  </p>
                </div>
              </div>

              {/* Filtro da Box */}
              <div className="flex items-center justify-between rounded-xl border border-border p-3">
                <div className="flex items-center gap-2">
                  <Archive className="size-4 text-primary" />
                  <div>
                    <span className="text-xs font-bold text-foreground">Recomendar só da minha Box</span>
                    <p className="text-[0.625rem] text-muted-foreground">
                      Restringe candidatos aos {boxIds.length} Pokémon capturados
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={useBox}
                  onChange={toggleUseBox}
                  className="size-5 rounded cursor-pointer accent-primary"
                />
              </div>

              {/* Filtro de Regiões */}
              <div className="flex flex-col gap-2 rounded-xl border border-border p-3">
                <span className="text-xs font-bold text-foreground">Filtro de Gerações / Regiões</span>
                <RegionFilter selected={regions} onChange={onRegionsChange} />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowWeightsDrawer(false)}
              className="mt-2 min-h-[48px] w-full rounded-2xl bg-foreground text-background font-bold text-sm cursor-pointer"
            >
              Aplicar e ver resultado
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
