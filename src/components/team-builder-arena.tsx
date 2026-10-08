"use client";

import { useState } from "react";
import Image from "next/image";
import { Plus, Trash2, Swords, Sparkles, ChevronRight, LogOut } from "lucide-react";
import { Button } from "@/components/ui/8bit/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/8bit/card";
import { Badge } from "@/components/ui/8bit/badge";
import { PokemonSearchModal } from "@/components/pokemon-search-modal";
import { TrainerSprite } from "@/components/trainer-sprite";
import { type Pokemon, getPokemonById } from "@/lib/pokemon-pool";
import { TYPE_COLORS } from "@/lib/pokemon-types";
import { type Trainer } from "@/lib/trainers";
import { authClient } from "@/lib/auth-client";
import { playRetroConfirmSound, playRetroSelectSound } from "@/lib/sound-effects";

type TeamBuilderArenaProps = {
  userName: string;
  trainer: Trainer;
  onAdvanceToDecision?: (data: {
    team: Pokemon[];
    opponent: Pokemon[];
    mode: "complement" | "opponent";
  }) => void;
  onSignOut?: () => void;
};

export function TeamBuilderArena({
  userName,
  trainer,
  onAdvanceToDecision,
  onSignOut,
}: TeamBuilderArenaProps) {
  // Initial demo pokemon (e.g. Pikachu for ally, Charizard for opponent)
  const [allyTeam, setAllyTeam] = useState<Pokemon[]>(() => {
    const pika = getPokemonById(25);
    return pika ? [pika] : [];
  });
  const [opponentTeam, setOpponentTeam] = useState<Pokemon[]>(() => {
    const charizard = getPokemonById(6);
    return charizard ? [charizard] : [];
  });

  const [mode, setMode] = useState<"complement" | "opponent">("opponent");
  const [modalTarget, setModalTarget] = useState<"ally" | "opponent" | null>(null);

  const maxSlots = 6;

  const handleAddPokemon = (pokemon: Pokemon) => {
    if (modalTarget === "ally") {
      if (allyTeam.length < maxSlots && !allyTeam.some((p) => p.id === pokemon.id)) {
        setAllyTeam((prev) => [...prev, pokemon]);
      }
    } else if (modalTarget === "opponent") {
      if (opponentTeam.length < maxSlots && !opponentTeam.some((p) => p.id === pokemon.id)) {
        setOpponentTeam((prev) => [...prev, pokemon]);
      }
    }
  };

  const removeAlly = (id: number) => {
    setAllyTeam((prev) => prev.filter((p) => p.id !== id));
  };

  const removeOpponent = (id: number) => {
    setOpponentTeam((prev) => prev.filter((p) => p.id !== id));
  };

  const handleAdvance = () => {
    playRetroConfirmSound();
    onAdvanceToDecision?.({
      team: allyTeam,
      opponent: opponentTeam,
      mode,
    });
  };

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-6 p-3 sm:p-6 animate-in fade-in duration-300">
      {/* Top Trainer Header Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4 p-4 bg-card border-4 border-foreground shadow-xl">
        <div className="flex items-center gap-3">
          <div className="bg-background border-2 border-foreground size-14 sm:size-16 flex items-center justify-center overflow-hidden shrink-0 shadow-md">
            <TrainerSprite trainer={trainer} scale={0.7} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-bold">{userName}</span>
              <Badge variant="outline" className="text-[9px] retro uppercase py-0.5">
                Treinador {trainer.name}
              </Badge>
            </div>
            <p className="text-[10px] text-muted-foreground retro mt-0.5">
              POKESAD • DECISION SYSTEM
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onSignOut ? onSignOut() : void authClient.signOut()}
            className="text-[10px] retro flex items-center gap-1.5"
          >
            <LogOut className="size-3" />
            <span className="hidden sm:inline">SAIR</span>
          </Button>
        </div>
      </header>

      {/* Main Question & Mode Selection Box */}
      <div className="text-center flex flex-col items-center gap-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary text-primary-foreground text-[10px] retro border-2 border-foreground shadow-md">
          <Sparkles className="size-3.5 text-yellow-400" />
          <span>PASSO 1 DE 2: PREPARAÇÃO DE TIMES</span>
        </div>

        <h1 className="text-base sm:text-2xl retro tracking-wide text-foreground max-w-2xl leading-relaxed">
          ESCOLHA SEU TIME E A EQUIPE INIMIGA
        </h1>

        <p className="text-xs text-muted-foreground max-w-lg leading-relaxed">
          Monte os Pokémon da sua equipe aliada (Azul) e adicione os adversários (Vermelho) para que o sistema calcule a melhor estratégia de batalha.
        </p>

        {/* Mode Selector Toggle */}
        <div className="flex items-center gap-2 mt-2 bg-card p-1.5 border-2 border-foreground shadow-md">
          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              setMode("opponent");
            }}
            className={`px-3 py-1.5 text-[10px] retro cursor-pointer transition-all ${
              mode === "opponent"
                ? "bg-red-600 text-white font-bold shadow"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            MODO OPONENTE (COUNTER)
          </button>
          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              setMode("complement");
            }}
            className={`px-3 py-1.5 text-[10px] retro cursor-pointer transition-all ${
              mode === "complement"
                ? "bg-blue-600 text-white font-bold shadow"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            MODO COMPLEMENTAR (COMPLETAR 6)
          </button>
        </div>
      </div>

      {/* Split Battle Arena Grid (Blue Ally vs Red Enemy) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 relative">
        {/* Central VS Badge (Desktop) */}
        <div className="hidden lg:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 items-center justify-center pointer-events-none">
          <div className="size-12 bg-foreground text-background border-4 border-background font-black text-sm retro flex items-center justify-center shadow-2xl rotate-12">
            VS
          </div>
        </div>

        {/* LEFT: Equipe Aliada (Blue Team) */}
        <Card className="border-4 border-blue-600 shadow-xl bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-3 bg-blue-600/10 border-b-2 border-blue-600/30">
            <div className="flex items-center gap-2">
              <span className="size-3 bg-blue-600 inline-block" />
              <CardTitle className="text-sm sm:text-base retro text-blue-600 dark:text-blue-400">
                SEU TIME (AZUL)
              </CardTitle>
            </div>
            <span className="text-[10px] retro font-bold text-muted-foreground">
              {allyTeam.length}/{maxSlots} POKÉMON
            </span>
          </CardHeader>

          <CardContent className="p-4 flex flex-col gap-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {/* Occupied slots */}
              {allyTeam.map((pokemon, idx) => (
                <div
                  key={pokemon.id}
                  className="relative flex flex-col items-center p-3 bg-background border-2 border-blue-600/60 shadow-md group"
                >
                  <span className="absolute top-1.5 left-2 text-[8px] retro text-blue-500 font-bold">
                    #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeAlly(pokemon.id)}
                    title="Remover do time"
                    className="absolute top-1.5 right-1.5 p-1 text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                  >
                    <Trash2 className="size-3" />
                  </button>

                  <div className="size-16 flex items-center justify-center my-1">
                    <Image
                      src={pokemon.sprite}
                      alt={pokemon.name}
                      width={64}
                      height={64}
                      unoptimized
                      className="pixelated drop-shadow hover:scale-110 transition-transform"
                    />
                  </div>

                  <span className="text-[11px] retro font-bold capitalize text-foreground truncate w-full text-center">
                    {pokemon.name}
                  </span>

                  <div className="flex items-center gap-1 mt-1 flex-wrap justify-center">
                    {pokemon.types.map((t) => {
                      const cfg = TYPE_COLORS[t] || { bg: "bg-zinc-600", text: "text-white", label: t };
                      return (
                        <span
                          key={t}
                          className={`text-[8px] px-1 py-0.5 retro uppercase ${cfg.bg} ${cfg.text}`}
                        >
                          {cfg.label}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* Empty Add Slots */}
              {Array.from({ length: Math.max(0, maxSlots - allyTeam.length) }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    playRetroSelectSound();
                    setModalTarget("ally");
                  }}
                  className="flex flex-col items-center justify-center p-4 min-h-[140px] border-2 border-dashed border-blue-600/40 hover:border-blue-600 bg-blue-600/5 hover:bg-blue-600/10 cursor-pointer transition-all active:scale-95 text-blue-600 dark:text-blue-400 group"
                >
                  <div className="size-8 rounded-none border-2 border-current flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                    <Plus className="size-5" />
                  </div>
                  <span className="text-[9px] retro text-center">
                    + ADICIONAR
                  </span>
                </button>
              ))}
            </div>

            {allyTeam.length === 0 && (
              <p className="text-[10px] text-center text-muted-foreground retro py-2">
                Nenhum Pokémon no time aliado ainda. Clique em + Adicionar!
              </p>
            )}
          </CardContent>
        </Card>

        {/* RIGHT: Equipe Inimiga (Red Team) */}
        <Card className="border-4 border-red-600 shadow-xl bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-3 bg-red-600/10 border-b-2 border-red-600/30">
            <div className="flex items-center gap-2">
              <span className="size-3 bg-red-600 inline-block" />
              <CardTitle className="text-sm sm:text-base retro text-red-600 dark:text-red-400">
                EQUIPE INIMIGA (VERMELHO)
              </CardTitle>
            </div>
            <span className="text-[10px] retro font-bold text-muted-foreground">
              {opponentTeam.length}/{maxSlots} POKÉMON
            </span>
          </CardHeader>

          <CardContent className="p-4 flex flex-col gap-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {/* Occupied slots */}
              {opponentTeam.map((pokemon, idx) => (
                <div
                  key={pokemon.id}
                  className="relative flex flex-col items-center p-3 bg-background border-2 border-red-600/60 shadow-md group"
                >
                  <span className="absolute top-1.5 left-2 text-[8px] retro text-red-500 font-bold">
                    #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeOpponent(pokemon.id)}
                    title="Remover oponente"
                    className="absolute top-1.5 right-1.5 p-1 text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                  >
                    <Trash2 className="size-3" />
                  </button>

                  <div className="size-16 flex items-center justify-center my-1">
                    <Image
                      src={pokemon.sprite}
                      alt={pokemon.name}
                      width={64}
                      height={64}
                      unoptimized
                      className="pixelated drop-shadow hover:scale-110 transition-transform"
                    />
                  </div>

                  <span className="text-[11px] retro font-bold capitalize text-foreground truncate w-full text-center">
                    {pokemon.name}
                  </span>

                  <div className="flex items-center gap-1 mt-1 flex-wrap justify-center">
                    {pokemon.types.map((t) => {
                      const cfg = TYPE_COLORS[t] || { bg: "bg-zinc-600", text: "text-white", label: t };
                      return (
                        <span
                          key={t}
                          className={`text-[8px] px-1 py-0.5 retro uppercase ${cfg.bg} ${cfg.text}`}
                        >
                          {cfg.label}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* Empty Add Slots */}
              {Array.from({ length: Math.max(0, maxSlots - opponentTeam.length) }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    playRetroSelectSound();
                    setModalTarget("opponent");
                  }}
                  className="flex flex-col items-center justify-center p-4 min-h-[140px] border-2 border-dashed border-red-600/40 hover:border-red-600 bg-red-600/5 hover:bg-red-600/10 cursor-pointer transition-all active:scale-95 text-red-600 dark:text-red-400 group"
                >
                  <div className="size-8 rounded-none border-2 border-current flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                    <Plus className="size-5" />
                  </div>
                  <span className="text-[9px] retro text-center">
                    + ADICIONAR
                  </span>
                </button>
              ))}
            </div>

            {opponentTeam.length === 0 && (
              <p className="text-[10px] text-center text-muted-foreground retro py-2">
                Nenhum adversário selecionado. Clique em + Adicionar!
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Action Footer: Advance to Decision Button */}
      <div className="flex flex-col items-center gap-3 pt-4 border-t-2 border-border">
        <Button
          type="button"
          size="lg"
          disabled={allyTeam.length === 0 && opponentTeam.length === 0}
          onClick={handleAdvance}
          className="w-full max-w-md py-6 text-xs sm:text-sm tracking-wider flex items-center justify-center gap-2 cursor-pointer bg-foreground hover:bg-foreground/90 shadow-2xl"
        >
          <Swords className="size-4 text-yellow-400" />
          <span>AVANÇAR PARA A DECISÃO</span>
          <ChevronRight className="size-4 ml-1" />
        </Button>
        <p className="text-[9px] retro text-muted-foreground text-center">
          {mode === "opponent"
            ? `Análise contra ${opponentTeam.length} oponente(s) configurada.`
            : `Recomendação para completar o time de ${allyTeam.length} Pokémon até 6.`}
        </p>
      </div>

      {/* Pokemon Search Modal */}
      <PokemonSearchModal
        isOpen={modalTarget !== null}
        onClose={() => setModalTarget(null)}
        onSelect={handleAddPokemon}
        title={
          modalTarget === "ally"
            ? "ADICIONAR POKÉMON AO TIME AZUL"
            : "ADICIONAR POKÉMON AO TIME VERMELHO (OPONENTE)"
        }
        excludeIds={(modalTarget === "ally" ? allyTeam : opponentTeam).map((p) => p.id)}
        teamColor={modalTarget === "ally" ? "blue" : "red"}
      />
    </div>
  );
}
