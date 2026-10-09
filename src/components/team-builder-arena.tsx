"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Plus,
  Trash2,
  Swords,
  Sparkles,
  ChevronRight,
  LogOut,
  Dices,
  Shield,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/8bit/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/8bit/card";
import { Badge } from "@/components/ui/8bit/badge";
import { PokemonSearchModal } from "@/components/pokemon-search-modal";
import { TrainerSprite } from "@/components/trainer-sprite";
import { type Pokemon, getPokemonById, POKEMON_POOL } from "@/features/pokemon/pool";
import { openRandomSlots, rollRandomTeam } from "@/features/pokemon/roll-random-team";
import { TYPE_COLORS } from "@/features/pokemon/types";
import { type TrainerDefinition } from "@/features/trainers/trainers";
import { authClient } from "@/lib/auth-client";
import {
  playRetroConfirmSound,
  playRetroSelectSound,
  playRetroHopSound,
} from "@/features/audio/sound-effects";

type TeamBuilderArenaProps = {
  userName: string;
  trainer: TrainerDefinition;
  initialAllyTeam?: Pokemon[];
  initialOpponentTeam?: Pokemon[];
  initialMode?: "complement" | "opponent";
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
  initialAllyTeam,
  initialOpponentTeam,
  initialMode = "opponent",
  onAdvanceToDecision,
  onSignOut,
}: TeamBuilderArenaProps) {
  // Initial demo pokemon (e.g. Pikachu for ally, Charizard for opponent)
  const [allyTeam, setAllyTeam] = useState<Pokemon[]>(() => {
    if (initialAllyTeam && initialAllyTeam.length > 0) return initialAllyTeam;
    const pika = getPokemonById(25);
    return pika ? [pika] : [];
  });
  const [opponentTeam, setOpponentTeam] = useState<Pokemon[]>(() => {
    if (initialOpponentTeam && initialOpponentTeam.length > 0) return initialOpponentTeam;
    const charizard = getPokemonById(6);
    return charizard ? [charizard] : [];
  });

  const [mode, setMode] = useState<"complement" | "opponent">(initialMode);
  const [activeTab, setActiveTab] = useState<"ally" | "opponent">("ally");
  const showOpponent = mode === "opponent";
  const [modalTarget, setModalTarget] = useState<"ally" | "opponent" | null>(null);
  const [randomCount, setRandomCount] = useState(3);
  const [replaceExisting, setReplaceExisting] = useState(false);

  const maxSlots = 6;
  const allyOpen = openRandomSlots(allyTeam.length, replaceExisting, maxSlots);
  const opponentOpen = openRandomSlots(opponentTeam.length, replaceExisting, maxSlots);
  const allyCount = Math.min(randomCount, allyOpen);
  const opponentCount = Math.min(randomCount, opponentOpen);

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
    playRetroSelectSound();
    setAllyTeam((prev) => prev.filter((p) => p.id !== id));
  };

  const removeOpponent = (id: number) => {
    playRetroSelectSound();
    setOpponentTeam((prev) => prev.filter((p) => p.id !== id));
  };

  const randomizeAlly = () => {
    playRetroHopSound();
    setAllyTeam((current) =>
      rollRandomTeam(current, allyCount, replaceExisting, maxSlots, POKEMON_POOL),
    );
  };

  const randomizeOpponent = () => {
    playRetroHopSound();
    setOpponentTeam((current) =>
      rollRandomTeam(current, opponentCount, replaceExisting, maxSlots, POKEMON_POOL),
    );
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
    <div className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col gap-3 overflow-y-auto px-2 pt-2 pb-24 sm:gap-4 sm:px-3 sm:pt-3 sm:pb-3 lg:overflow-hidden animate-in fade-in duration-300">
      {/* Top Trainer Header Bar (Mobile Optimized) */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-4 border-foreground bg-card p-2 shadow-xl sm:p-3">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden border-2 border-foreground bg-background shadow-md sm:size-14">
            <TrainerSprite trainer={trainer} scale={0.65} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs sm:text-sm font-bold truncate max-w-[120px] sm:max-w-none">
                {userName}
              </span>
              <Badge variant="outline" className="text-[8px] sm:text-[9px] retro uppercase py-0.5 px-1.5">
                {trainer.name}
              </Badge>
            </div>
            <p className="text-[9px] text-muted-foreground retro mt-0.5 truncate">
              POKESAD • DECISION SYSTEM
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => (onSignOut ? onSignOut() : void authClient.signOut())}
            className="text-[9px] sm:text-[10px] retro flex items-center gap-1 px-2 sm:px-3"
          >
            <LogOut className="size-3" />
            <span className="hidden sm:inline">SAIR</span>
          </Button>
        </div>
      </header>

      {/* Main Mode / Question Selector */}
      <div className="flex shrink-0 flex-col items-center gap-2 px-1 text-center sm:gap-2.5">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-primary text-primary-foreground text-[9px] sm:text-[10px] retro border-2 border-foreground shadow-md">
          <Sparkles className="size-3 text-yellow-400" />
          <span>{showOpponent ? "PASSO 1: MONTE OS TIMES" : "PASSO 1: MONTE SEU TIME"}</span>
        </div>

        <h1 className="max-w-2xl text-sm leading-tight! tracking-wide text-foreground retro sm:text-xl">
          {showOpponent ? "ESCOLHA SEU TIME E A EQUIPE INIMIGA" : "ESCOLHA SEU TIME"}
        </h1>

        {/* Mode Selector Pill */}
        <div className="flex items-center gap-1.5 bg-card p-1 border-2 border-foreground shadow-md mt-1">
          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              setMode("opponent");
            }}
            className={`px-2.5 sm:px-3 py-1 text-[9px] sm:text-[10px] retro cursor-pointer transition-all ${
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
              setActiveTab("ally");
            }}
            className={`px-2.5 sm:px-3 py-1 text-[9px] sm:text-[10px] retro cursor-pointer transition-all ${
              mode === "complement"
                ? "bg-blue-600 text-white font-bold shadow"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            MODO COMPLEMENTAR (6 SLOTS)
          </button>
        </div>
      </div>

      {/* Mobile Mini-Stadium Matchup Deck (Visible on Mobile Screens) */}
      <div className="flex shrink-0 flex-col gap-2 border-4 border-foreground bg-card p-3 shadow-lg lg:hidden">
        <div className="flex items-center justify-between text-[9px] retro text-muted-foreground">
          <span className="text-blue-600 font-bold">AZUL ({allyTeam.length}/6)</span>
          <span className="font-bold text-foreground">
            {showOpponent ? "ARENA DE BATALHA" : "SEU TIME"}
          </span>
          {showOpponent && (
            <span className="text-red-600 font-bold">VERMELHO ({opponentTeam.length}/6)</span>
          )}
        </div>

        <div
          className={`grid items-center gap-1 bg-background p-2 border-2 border-border ${
            showOpponent ? "grid-cols-11" : "grid-cols-1"
          }`}
        >
          {/* Blue team mini slots */}
          <div className={`${showOpponent ? "col-span-5 grid-cols-3" : "grid-cols-6"} grid gap-1`}>
            {Array.from({ length: 6 }).map((_, i) => {
              const p = allyTeam[i];
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    playRetroSelectSound();
                    setActiveTab("ally");
                  }}
                  className={`aspect-square flex items-center justify-center border ${
                    p
                      ? "border-blue-600 bg-blue-600/10"
                      : "border-dashed border-blue-600/30 bg-blue-600/5"
                  }`}
                >
                  {p ? (
                    <Image
                      src={p.sprite}
                      alt={p.name}
                      width={28}
                      height={28}
                      unoptimized
                      className="pixelated"
                    />
                  ) : (
                    <span className="text-[7px] text-blue-500/50 retro">+</span>
                  )}
                </button>
              );
            })}
          </div>

          {showOpponent && (
            <>
          {/* Center VS icon (1 col) */}
          <div className="col-span-1 flex items-center justify-center">
            <span className="text-[8px] retro font-black text-red-500">VS</span>
          </div>

          {/* Red team mini slots (5 cols) */}
          <div className="col-span-5 grid grid-cols-3 gap-1">
            {Array.from({ length: 6 }).map((_, i) => {
              const p = opponentTeam[i];
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    playRetroSelectSound();
                    setActiveTab("opponent");
                  }}
                  className={`aspect-square flex items-center justify-center border ${
                    p
                      ? "border-red-600 bg-red-600/10"
                      : "border-dashed border-red-600/30 bg-red-600/5"
                  }`}
                >
                  {p ? (
                    <Image
                      src={p.sprite}
                      alt={p.name}
                      width={28}
                      height={28}
                      unoptimized
                      className="pixelated"
                    />
                  ) : (
                    <span className="text-[7px] text-red-500/50 retro">+</span>
                  )}
                </button>
              );
            })}
          </div>
            </>
          )}
        </div>

        {/* Mobile Tab Switcher Buttons */}
        {showOpponent && (
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              setActiveTab("ally");
            }}
            className={`py-2 px-3 text-[10px] retro font-bold border-2 cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
              activeTab === "ally"
                ? "bg-blue-600 text-white border-foreground shadow"
                : "bg-background text-blue-600 border-blue-600/40"
            }`}
          >
            <span className="size-2 bg-blue-400 inline-block" />
            <span>EDITAR SEU TIME ({allyTeam.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              setActiveTab("opponent");
            }}
            className={`py-2 px-3 text-[10px] retro font-bold border-2 cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
              activeTab === "opponent"
                ? "bg-red-600 text-white border-foreground shadow"
                : "bg-background text-red-600 border-red-600/40"
            }`}
          >
            <span className="size-2 bg-red-400 inline-block" />
            <span>EDITAR INIMIGO ({opponentTeam.length})</span>
          </button>
        </div>
        )}
      </div>

      {/* Arena Grid (Tabs on Mobile, Dual-Column Split on Desktop) */}
      <div
        className={`relative grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-hidden ${
          showOpponent ? "lg:grid-cols-2 lg:gap-6" : ""
        }`}
      >
        {/* Central VS Badge (Desktop) */}
        {showOpponent && (
        <div className="hidden lg:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 items-center justify-center pointer-events-none">
          <div className="size-12 bg-foreground text-background border-4 border-background font-black text-sm retro flex items-center justify-center shadow-2xl rotate-12">
            VS
          </div>
        </div>
        )}

        {/* LEFT / TAB 1: Equipe Aliada (Blue Team) */}
        <div className={`${!showOpponent || activeTab === "ally" ? "block" : "hidden lg:block"} h-full min-h-0`}>
          <Card className="flex h-full min-h-0 flex-col overflow-hidden border-4 border-blue-600 bg-card shadow-xl">
            <CardHeader className="flex shrink-0 flex-row items-center justify-between border-b-2 border-blue-600/30 bg-blue-600/10 py-2 sm:py-3">
              <div className="flex items-center gap-2">
                <span className="size-3 bg-blue-600 inline-block" />
                <CardTitle className="text-xs sm:text-base retro text-blue-600 dark:text-blue-400">
                  SEU TIME
                </CardTitle>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-1.5">
                <label
                  title="Marcado troca os Pokémon atuais. Desmarcado só preenche vagas livres."
                  className="flex cursor-pointer items-center gap-1 retro text-[8px] text-blue-600 dark:text-blue-400"
                >
                  <input
                    type="checkbox"
                    checked={replaceExisting}
                    onChange={(event) => setReplaceExisting(event.target.checked)}
                    aria-label="Substituir os Pokémon que já estão no seu time"
                    className="size-3 accent-blue-600"
                  />
                  <span>SUBSTITUIR</span>
                </label>
                <select
                  value={allyOpen === 0 ? "" : allyCount}
                  disabled={allyOpen === 0}
                  aria-label="Quantidade de Pokémon aleatórios do seu time"
                  onChange={(event) => setRandomCount(Number(event.target.value))}
                  className="h-6 cursor-pointer border border-blue-600/40 bg-background px-1 retro text-[9px] text-blue-600 disabled:cursor-not-allowed disabled:opacity-40 dark:text-blue-400"
                >
                  {Array.from({ length: allyOpen }, (_, index) => index + 1).map((count) => (
                    <option key={count} value={count}>
                      {count}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={randomizeAlly}
                  disabled={allyOpen === 0}
                  title={
                    replaceExisting
                      ? `Substituir o time por ${allyCount} Pokémon`
                      : `Completar com até ${allyCount} Pokémon`
                  }
                  className="p-1 hover:bg-blue-600/20 text-blue-600 dark:text-blue-400 retro text-[9px] flex items-center gap-1 border border-blue-600/40 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Dices className="size-3" />
                  <span className="hidden sm:inline">ALEATÓRIO</span>
                </button>
                <span className="text-[10px] retro font-bold text-muted-foreground">
                  {allyTeam.length}/{maxSlots}
                </span>
              </div>
            </CardHeader>

            <CardContent className="flex min-h-0 flex-1 flex-col gap-2 p-3 sm:p-4">
              <div className="grid h-full min-h-0 flex-1 grid-cols-2 grid-rows-3 gap-2 sm:grid-cols-3 sm:grid-rows-2 sm:gap-3">
                {/* Occupied slots */}
                {allyTeam.map((pokemon, idx) => (
                  <div
                    key={pokemon.id}
                    className="relative flex h-full min-h-0 flex-col items-center justify-center overflow-hidden bg-background p-2 border-2 border-blue-600/60 shadow-md group sm:p-2.5"
                  >
                    <span className="absolute top-1.5 left-2 text-[8px] retro text-blue-500 font-bold">
                      #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeAlly(pokemon.id)}
                      title="Remover do time"
                      className="absolute top-1 right-1 p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                    </button>

                    <div className="my-0.5 flex aspect-square h-1/2 max-h-16 min-h-0 w-auto shrink items-center justify-center overflow-hidden">
                      <Image
                        src={pokemon.sprite}
                        alt={pokemon.name}
                        width={56}
                        height={56}
                        unoptimized
                        className="pixelated size-full object-contain drop-shadow hover:scale-110 transition-transform"
                      />
                    </div>

                    <span className="w-full shrink-0 truncate text-center text-[10px] retro font-bold capitalize text-foreground sm:text-[11px]">
                      {pokemon.name}
                    </span>

                    <div className="mt-0.5 flex shrink-0 flex-wrap items-center justify-center gap-1">
                      {pokemon.types.map((t) => {
                        const cfg = TYPE_COLORS[t] || { bg: "bg-zinc-600", text: "text-white", label: t };
                        return (
                          <span
                            key={t}
                            className={`text-[7px] sm:text-[8px] px-1 py-0.5 retro uppercase ${cfg.bg} ${cfg.text}`}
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
                    className="flex h-full min-h-0 flex-col items-center justify-center border-2 border-dashed border-blue-600/40 bg-blue-600/5 p-2 text-blue-600 transition-all hover:border-blue-600 hover:bg-blue-600/10 cursor-pointer active:scale-95 group dark:text-blue-400"
                  >
                    <div className="size-7 sm:size-8 rounded-none border-2 border-current flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
                      <Plus className="size-4 sm:size-5" />
                    </div>
                    <span className="text-[8px] sm:text-[9px] retro text-center">
                      + ADICIONAR
                    </span>
                  </button>
                ))}
              </div>

              {allyTeam.length === 0 && (
                <p className="text-[9px] sm:text-[10px] text-center text-muted-foreground retro py-2">
                  Nenhum Pokémon no time aliado ainda. Clique em + Adicionar!
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* RIGHT / TAB 2: Equipe Inimiga (Red Team) */}
        {showOpponent && (
        <div className={`${activeTab === "opponent" ? "block" : "hidden lg:block"} h-full min-h-0`}>
          <Card className="flex h-full min-h-0 flex-col overflow-hidden border-4 border-red-600 bg-card shadow-xl">
            <CardHeader className="flex shrink-0 flex-row items-center justify-between border-b-2 border-red-600/30 bg-red-600/10 py-2 sm:py-3">
              <div className="flex items-center gap-2">
                <span className="size-3 bg-red-600 inline-block" />
                <CardTitle className="text-xs sm:text-base retro text-red-600 dark:text-red-400">
                  EQUIPE INIMIGA
                </CardTitle>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-1.5">
                <label
                  title="Marcado troca os Pokémon atuais. Desmarcado só preenche vagas livres."
                  className="flex cursor-pointer items-center gap-1 retro text-[8px] text-red-600 dark:text-red-400"
                >
                  <input
                    type="checkbox"
                    checked={replaceExisting}
                    onChange={(event) => setReplaceExisting(event.target.checked)}
                    aria-label="Substituir os Pokémon que já estão na equipe inimiga"
                    className="size-3 accent-red-600"
                  />
                  <span>SUBSTITUIR</span>
                </label>
                <select
                  value={opponentOpen === 0 ? "" : opponentCount}
                  disabled={opponentOpen === 0}
                  aria-label="Quantidade de Pokémon aleatórios da equipe inimiga"
                  onChange={(event) => setRandomCount(Number(event.target.value))}
                  className="h-6 cursor-pointer border border-red-600/40 bg-background px-1 retro text-[9px] text-red-600 disabled:cursor-not-allowed disabled:opacity-40 dark:text-red-400"
                >
                  {Array.from({ length: opponentOpen }, (_, index) => index + 1).map((count) => (
                    <option key={count} value={count}>
                      {count}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={randomizeOpponent}
                  disabled={opponentOpen === 0}
                  title={
                    replaceExisting
                      ? `Substituir a equipe por ${opponentCount} Pokémon`
                      : `Completar com até ${opponentCount} Pokémon`
                  }
                  className="p-1 hover:bg-red-600/20 text-red-600 dark:text-red-400 retro text-[9px] flex items-center gap-1 border border-red-600/40 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Dices className="size-3" />
                  <span className="hidden sm:inline">ALEATÓRIO</span>
                </button>
                <span className="text-[10px] retro font-bold text-muted-foreground">
                  {opponentTeam.length}/{maxSlots}
                </span>
              </div>
            </CardHeader>

            <CardContent className="flex min-h-0 flex-1 flex-col gap-2 p-3 sm:p-4">
              <div className="grid h-full min-h-0 flex-1 grid-cols-2 grid-rows-3 gap-2 sm:grid-cols-3 sm:grid-rows-2 sm:gap-3">
                {/* Occupied slots */}
                {opponentTeam.map((pokemon, idx) => (
                  <div
                    key={pokemon.id}
                    className="relative flex h-full min-h-0 flex-col items-center justify-center overflow-hidden bg-background p-2 border-2 border-red-600/60 shadow-md group sm:p-2.5"
                  >
                    <span className="absolute top-1.5 left-2 text-[8px] retro text-red-500 font-bold">
                      #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeOpponent(pokemon.id)}
                      title="Remover oponente"
                      className="absolute top-1 right-1 p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                    </button>

                    <div className="my-0.5 flex aspect-square h-1/2 max-h-16 min-h-0 w-auto shrink items-center justify-center overflow-hidden">
                      <Image
                        src={pokemon.sprite}
                        alt={pokemon.name}
                        width={56}
                        height={56}
                        unoptimized
                        className="pixelated size-full object-contain drop-shadow hover:scale-110 transition-transform"
                      />
                    </div>

                    <span className="w-full shrink-0 truncate text-center text-[10px] retro font-bold capitalize text-foreground sm:text-[11px]">
                      {pokemon.name}
                    </span>

                    <div className="mt-0.5 flex shrink-0 flex-wrap items-center justify-center gap-1">
                      {pokemon.types.map((t) => {
                        const cfg = TYPE_COLORS[t] || { bg: "bg-zinc-600", text: "text-white", label: t };
                        return (
                          <span
                            key={t}
                            className={`text-[7px] sm:text-[8px] px-1 py-0.5 retro uppercase ${cfg.bg} ${cfg.text}`}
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
                    className="flex h-full min-h-0 flex-col items-center justify-center border-2 border-dashed border-red-600/40 bg-red-600/5 p-2 text-red-600 transition-all hover:border-red-600 hover:bg-red-600/10 cursor-pointer active:scale-95 group dark:text-red-400"
                  >
                    <div className="size-7 sm:size-8 rounded-none border-2 border-current flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
                      <Plus className="size-4 sm:size-5" />
                    </div>
                    <span className="text-[8px] sm:text-[9px] retro text-center">
                      + ADICIONAR
                    </span>
                  </button>
                ))}
              </div>

              {opponentTeam.length === 0 && (
                <p className="text-[9px] sm:text-[10px] text-center text-muted-foreground retro py-2">
                  Nenhum adversário selecionado. Clique em + Adicionar!
                </p>
              )}
            </CardContent>
          </Card>
        </div>
        )}
      </div>

      {/* Desktop Action Footer */}
      <div className="hidden shrink-0 flex-col items-center gap-2 border-t-2 border-border pt-2 sm:flex">
        <Button
          type="button"
          size="lg"
          disabled={showOpponent ? allyTeam.length === 0 && opponentTeam.length === 0 : allyTeam.length === 0}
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

      {/* Sticky Mobile Bottom Dock (Thumb-friendly for Phones) */}
      <div className="fixed sm:hidden bottom-0 left-0 right-0 z-40 p-2.5 bg-background/95 backdrop-blur-md border-t-4 border-foreground shadow-2xl flex items-center gap-2">
        <div className="flex flex-col text-[8px] retro text-muted-foreground shrink-0 leading-tight pl-1">
          <span className="text-blue-500 font-bold">AZUL: {allyTeam.length}/6</span>
          {showOpponent && (
            <span className="text-red-500 font-bold">VERM: {opponentTeam.length}/6</span>
          )}
        </div>

        <Button
          type="button"
          size="sm"
          disabled={showOpponent ? allyTeam.length === 0 && opponentTeam.length === 0 : allyTeam.length === 0}
          onClick={handleAdvance}
          className="flex-1 py-5 text-[10px] retro font-black tracking-wider flex items-center justify-center gap-1.5 cursor-pointer bg-foreground text-background shadow-lg"
        >
          <Swords className="size-3.5 text-yellow-400" />
          <span>AVANÇAR P/ DECISÃO</span>
          <ChevronRight className="size-3.5" />
        </Button>
      </div>

      {/* Pokemon Search Modal */}
      <PokemonSearchModal
        isOpen={modalTarget !== null}
        onClose={() => setModalTarget(null)}
        onSelect={handleAddPokemon}
        title={
          modalTarget === "ally"
            ? "ADICIONAR AO TIME AZUL"
            : "ADICIONAR AO TIME VERMELHO (OPONENTE)"
        }
        excludeIds={(modalTarget === "ally" ? allyTeam : opponentTeam).map((p) => p.id)}
        teamColor={modalTarget === "ally" ? "blue" : "red"}
      />
    </div>
  );
}
