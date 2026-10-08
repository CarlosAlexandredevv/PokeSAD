"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import {
  Swords,
  Shield,
  Zap,
  TrendingUp,
  ArrowLeft,
  Sparkles,
  Sliders,
  CheckCircle2,
  HelpCircle,
  Plus,
  Gamepad2,
} from "lucide-react";
import { Button } from "@/components/ui/8bit/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/8bit/card";
import { Badge } from "@/components/ui/8bit/badge";
import { type Pokemon } from "@/lib/pokemon-pool";
import { TYPE_COLORS } from "@/lib/pokemon-types";
import { getRecommendations, type ScoredPokemon } from "@/lib/engine/recommend";
import { type Weights, DEFAULT_WEIGHTS } from "@/lib/engine/scoring";
import { playRetroConfirmSound, playRetroSelectSound } from "@/lib/sound-effects";

type RecommendationViewProps = {
  allyTeam: Pokemon[];
  opponentTeam: Pokemon[];
  initialMode: "complement" | "opponent";
  onBack: () => void;
  onAddPokemonToAlly: (pokemon: Pokemon) => void;
  onStartBattle?: (battleTeam: Pokemon[]) => void;
};

export function RecommendationView({
  allyTeam,
  opponentTeam,
  initialMode,
  onBack,
  onAddPokemonToAlly,
  onStartBattle,
}: RecommendationViewProps) {
  const [mode, setMode] = useState<"complement" | "opponent">(initialMode);
  const [showSliders, setShowSliders] = useState(false);
  const [weights, setWeights] = useState<Weights>(DEFAULT_WEIGHTS);
  const [selectedCandidate, setSelectedCandidate] = useState<ScoredPokemon | null>(null);

  // Raw weight sliders (0 to 10 for attack, defense, stats; 0 to 30% for redundancy)
  const [sliderAtk, setSliderAtk] = useState(5);
  const [sliderDef, setSliderDef] = useState(5);
  const [sliderStats, setSliderStats] = useState(4);
  const [sliderRedundancy, setSliderRedundancy] = useState(20);

  // Normalize weights whenever sliders change (sum of atk+def+stats normalized to 1)
  const normalizedWeights: Weights = useMemo(() => {
    const sum = sliderAtk + sliderDef + sliderStats;
    if (sum === 0) {
      return { attack: 0.33, defense: 0.33, stats: 0.34, redundancy: sliderRedundancy / 100 };
    }
    return {
      attack: sliderAtk / sum,
      defense: sliderDef / sum,
      stats: sliderStats / sum,
      redundancy: sliderRedundancy / 100,
    };
  }, [sliderAtk, sliderDef, sliderStats, sliderRedundancy]);

  const result = useMemo(() => {
    return getRecommendations(allyTeam, opponentTeam, mode, normalizedWeights, 5);
  }, [allyTeam, opponentTeam, mode, normalizedWeights]);

  const top1 = result.ranking[0];

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col gap-5 p-3 sm:p-6 pb-24 sm:pb-12 animate-in fade-in duration-300">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between gap-3 bg-card p-3 sm:p-4 border-4 border-foreground shadow-xl">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            playRetroSelectSound();
            onBack();
          }}
          className="text-[10px] retro flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="size-3.5" />
          <span>EDITAR TIMES</span>
        </Button>

        <div className="flex items-center gap-2 flex-wrap">
          <Badge
            variant="outline"
            className={`text-[9px] retro uppercase py-1 ${
              mode === "opponent" ? "bg-red-600/10 text-red-600 border-red-600" : "bg-blue-600/10 text-blue-600 border-blue-600"
            }`}
          >
            {mode === "opponent" ? "MODO COUNTER OPONENTE" : "MODO COMPLEMENTAR"}
          </Badge>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              playRetroSelectSound();
              setShowSliders((prev) => !prev);
            }}
            className="text-[10px] retro flex items-center gap-1.5"
          >
            <Sliders className="size-3" />
            <span className="hidden sm:inline">PESOS</span>
          </Button>

          {onStartBattle && (
            <Button
              type="button"
              size="sm"
              onClick={() => {
                playRetroConfirmSound();
                const battleSquad = allyTeam.length > 0 ? allyTeam : (top1 ? [top1.pokemon] : []);
                onStartBattle(battleSquad);
              }}
              className="text-[10px] retro flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white shadow-lg cursor-pointer"
            >
              <Gamepad2 className="size-3.5" />
              <span>TESTAR NA BATALHA</span>
            </Button>
          )}
        </div>
      </div>

      {/* Arena Matchup Context Banner */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-card p-3 sm:p-4 border-2 border-foreground shadow-md">
        {/* Blue Team preview */}
        <div className="flex flex-col gap-1.5 border-b md:border-b-0 md:border-r border-border pb-3 md:pb-0 md:pr-3">
          <div className="flex items-center justify-between text-[10px] retro font-bold text-blue-600 dark:text-blue-400">
            <span>SEU TIME ({allyTeam.length}/6)</span>
            <span className="text-[9px] text-muted-foreground font-normal">ESQUADRÃO ATUAL</span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto py-1">
            {allyTeam.length === 0 ? (
              <span className="text-[10px] text-muted-foreground italic">Time vazio</span>
            ) : (
              allyTeam.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-1 px-1.5 py-0.5 bg-blue-600/10 border border-blue-600/30 shrink-0"
                >
                  <Image
                    src={p.sprite}
                    alt={p.name}
                    width={24}
                    height={24}
                    unoptimized
                    className="pixelated"
                  />
                  <span className="text-[9px] retro capitalize font-bold">{p.name}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Red Team preview */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[10px] retro font-bold text-red-600 dark:text-red-400">
            <span>OPONENTES ({opponentTeam.length}/6)</span>
            <span className="text-[9px] text-muted-foreground font-normal">ALVOS ESTRATÉGICOS</span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto py-1">
            {opponentTeam.length === 0 ? (
              <span className="text-[10px] text-muted-foreground italic">Sem oponentes definidos</span>
            ) : (
              opponentTeam.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-1 px-1.5 py-0.5 bg-red-600/10 border border-red-600/30 shrink-0"
                >
                  <Image
                    src={p.sprite}
                    alt={p.name}
                    width={24}
                    height={24}
                    unoptimized
                    className="pixelated"
                  />
                  <span className="text-[9px] retro capitalize font-bold">{p.name}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Weight Sliders Drawer (Collapsible) */}
      {showSliders && (
        <Card className="border-4 border-yellow-500 bg-card/95 shadow-xl animate-in slide-in-from-top-2">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-xs sm:text-sm retro text-yellow-500 flex items-center gap-2">
              <Sliders className="size-4" />
              AJUSTE DE PESOS DO ALGORITMO (SAD)
            </CardTitle>
            <span className="text-[9px] text-muted-foreground retro">
              RECALCULA EM TEMPO REAL
            </span>
          </CardHeader>
          <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Attack Slider */}
            <div className="flex flex-col gap-1.5 p-2.5 bg-background border border-border">
              <div className="flex items-center justify-between text-[10px] retro">
                <span className="font-bold text-red-500">ATAQUE</span>
                <span>{sliderAtk} ({(normalizedWeights.attack * 100).toFixed(0)}%)</span>
              </div>
              <input
                type="range"
                min="0"
                max="10"
                value={sliderAtk}
                onChange={(e) => setSliderAtk(Number(e.target.value))}
                className="accent-red-500 cursor-pointer"
              />
              <span className="text-[8px] text-muted-foreground">Eficácia contra tipos inimigos</span>
            </div>

            {/* Defense Slider */}
            <div className="flex flex-col gap-1.5 p-2.5 bg-background border border-border">
              <div className="flex items-center justify-between text-[10px] retro">
                <span className="font-bold text-blue-500">DEFESA</span>
                <span>{sliderDef} ({(normalizedWeights.defense * 100).toFixed(0)}%)</span>
              </div>
              <input
                type="range"
                min="0"
                max="10"
                value={sliderDef}
                onChange={(e) => setSliderDef(Number(e.target.value))}
                className="accent-blue-500 cursor-pointer"
              />
              <span className="text-[8px] text-muted-foreground">Resistência a ataques inimigos</span>
            </div>

            {/* Stats BST Slider */}
            <div className="flex flex-col gap-1.5 p-2.5 bg-background border border-border">
              <div className="flex items-center justify-between text-[10px] retro">
                <span className="font-bold text-emerald-500">STATS (BST)</span>
                <span>{sliderStats} ({(normalizedWeights.stats * 100).toFixed(0)}%)</span>
              </div>
              <input
                type="range"
                min="0"
                max="10"
                value={sliderStats}
                onChange={(e) => setSliderStats(Number(e.target.value))}
                className="accent-emerald-500 cursor-pointer"
              />
              <span className="text-[8px] text-muted-foreground">Soma de atributos base (máx 600)</span>
            </div>

            {/* Redundancy Penalty Slider */}
            <div className="flex flex-col gap-1.5 p-2.5 bg-background border border-border">
              <div className="flex items-center justify-between text-[10px] retro">
                <span className="font-bold text-amber-500">PENALIDADE REDUNDÂNCIA</span>
                <span>{sliderRedundancy}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="30"
                value={sliderRedundancy}
                onChange={(e) => setSliderRedundancy(Number(e.target.value))}
                className="accent-amber-500 cursor-pointer"
              />
              <span className="text-[8px] text-muted-foreground">Penaliza tipos repetidos no time</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Ranking View */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-yellow-400" />
            <h2 className="text-sm sm:text-lg retro tracking-wide text-foreground">
              TOP RECOMENDAÇÕES (DECISÃO)
            </h2>
          </div>
          <span className="text-[9px] retro text-muted-foreground">
            5 MELHORES CANDIDATOS
          </span>
        </div>

        {/* Ranking List of Cards */}
        <div className="flex flex-col gap-3">
          {result.ranking.map((item, idx) => {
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
                className={`transition-all border-4 ${
                  isFirst
                    ? "border-yellow-400 shadow-2xl bg-gradient-to-r from-yellow-500/10 via-card to-card"
                    : "border-foreground shadow-md bg-card"
                }`}
              >
                <CardContent className="p-3 sm:p-5 flex flex-col gap-3">
                  {/* Card Header row */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {/* Rank Position */}
                      <div
                        className={`size-8 sm:size-9 retro font-black text-xs sm:text-sm flex items-center justify-center border-2 shrink-0 ${medalColor}`}
                      >
                        #{idx + 1}
                      </div>

                      {/* Pokemon Sprite */}
                      <div className="size-14 sm:size-16 flex items-center justify-center relative shrink-0">
                        <Image
                          src={item.pokemon.sprite}
                          alt={item.pokemon.name}
                          width={60}
                          height={60}
                          unoptimized
                          className="pixelated drop-shadow hover:scale-110 transition-transform"
                        />
                      </div>

                      {/* Name & Types */}
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm sm:text-base retro font-bold capitalize text-foreground">
                            {item.pokemon.name}
                          </h3>
                          <span className="text-[9px] text-muted-foreground retro">
                            #{String(item.pokemon.id).padStart(3, "0")}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 mt-1 flex-wrap">
                          {item.pokemon.types.map((t) => {
                            const cfg = TYPE_COLORS[t] || { bg: "bg-zinc-600", text: "text-white", label: t };
                            return (
                              <span
                                key={t}
                                className={`text-[8px] px-1.5 py-0.5 retro uppercase ${cfg.bg} ${cfg.text}`}
                              >
                                {cfg.label}
                              </span>
                            );
                          })}
                          <span className="text-[9px] text-muted-foreground retro ml-1">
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
                        <span className="text-[8px] text-muted-foreground retro uppercase">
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
                          className="text-[9px] retro flex items-center gap-1 cursor-pointer bg-blue-600 text-white hover:bg-blue-700"
                        >
                          <Plus className="size-3" />
                          <span className="hidden sm:inline">ESCOLHER</span>
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Component Breakdown Progress Bars */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-border">
                    <div className="flex flex-col gap-1 p-1.5 bg-background border border-border/60">
                      <div className="flex items-center justify-between text-[8px] retro">
                        <span className="text-red-500 font-bold">ATAQUE</span>
                        <span>{(item.components.attack * 100).toFixed(0)}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-muted overflow-hidden">
                        <div
                          className="h-full bg-red-500"
                          style={{ width: `${Math.min(100, item.components.attack * 100)}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1 p-1.5 bg-background border border-border/60">
                      <div className="flex items-center justify-between text-[8px] retro">
                        <span className="text-blue-500 font-bold">DEFESA</span>
                        <span>{(item.components.defense * 100).toFixed(0)}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-muted overflow-hidden">
                        <div
                          className="h-full bg-blue-500"
                          style={{ width: `${Math.min(100, item.components.defense * 100)}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1 p-1.5 bg-background border border-border/60">
                      <div className="flex items-center justify-between text-[8px] retro">
                        <span className="text-emerald-500 font-bold">STATS (BST)</span>
                        <span>{(item.components.stats * 100).toFixed(0)}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-muted overflow-hidden">
                        <div
                          className="h-full bg-emerald-500"
                          style={{ width: `${Math.min(100, item.components.stats * 100)}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1 p-1.5 bg-background border border-border/60">
                      <div className="flex items-center justify-between text-[8px] retro">
                        <span className="text-amber-500 font-bold">REDUNDÂNCIA</span>
                        <span>{(item.components.redundancy * 100).toFixed(0)}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-muted overflow-hidden">
                        <div
                          className="h-full bg-amber-500"
                          style={{ width: `${Math.min(100, item.components.redundancy * 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Rule-Based Reasons (RN10: pelo menos 3 justificativas) */}
                  <div className="flex flex-col gap-1.5 bg-muted/40 p-2.5 border border-border/60">
                    <span className="text-[9px] retro font-bold text-foreground flex items-center gap-1">
                      <CheckCircle2 className="size-3 text-emerald-500" />
                      JUSTIFICATIVAS DO SISTEMA DE DECISÃO:
                    </span>
                    <ul className="flex flex-col gap-1 pl-4 list-disc text-[10px] text-muted-foreground leading-relaxed">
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

      {/* Greedy 6-Pokemon Full Squad Recommendation */}
      {result.fullTeamPreview && result.fullTeamPreview.length === 6 && (
        <Card className="border-4 border-emerald-600 bg-card shadow-xl mt-4">
          <CardHeader className="bg-emerald-600/10 border-b-2 border-emerald-600/30 pb-3">
            <CardTitle className="text-xs sm:text-sm retro text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
              <Sparkles className="size-4" />
              PROPOSTA DE TIME COMPLETO (6 POKÉMON)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
              {result.fullTeamPreview.map((poke, pIdx) => {
                const isOriginal = allyTeam.some((a) => a.id === poke.id);
                return (
                  <div
                    key={poke.id}
                    className={`flex flex-col items-center p-2.5 border-2 text-center relative ${
                      isOriginal
                        ? "bg-blue-600/10 border-blue-600/60"
                        : "bg-emerald-600/10 border-emerald-600/80 shadow-md"
                    }`}
                  >
                    <span className="text-[8px] retro absolute top-1 left-1 font-bold">
                      #{pIdx + 1}
                    </span>
                    <div className="size-12 flex items-center justify-center my-1">
                      <Image
                        src={poke.sprite}
                        alt={poke.name}
                        width={48}
                        height={48}
                        unoptimized
                        className="pixelated"
                      />
                    </div>
                    <span className="text-[10px] retro font-bold capitalize truncate w-full">
                      {poke.name}
                    </span>
                    <span className="text-[8px] retro text-muted-foreground">
                      {isOriginal ? "Membro Atual" : "Recomendado"}
                    </span>
                  </div>
                );
              })}
            </div>

            {onStartBattle && (
              <div className="mt-4 flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    playRetroConfirmSound();
                    onStartBattle(result.fullTeamPreview!);
                  }}
                  className="text-[10px] retro flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-md"
                >
                  <Gamepad2 className="size-3.5" />
                  <span>BATALHAR COM ESTE TIME COMPLETO (6)</span>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
