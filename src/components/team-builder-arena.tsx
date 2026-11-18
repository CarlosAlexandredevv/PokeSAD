"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type Dispatch,
  type SetStateAction,
} from "react";
import { Swords, ArrowRight, ChevronRight, Sliders, Plus } from "lucide-react";
import Image from "@/components/accessible-image";
import { Badge } from "@/components/ui/8bit/badge";
import { Button } from "@/components/ui/8bit/button";
import { Card, CardContent } from "@/components/ui/8bit/card";
import { PokemonSearchModal } from "@/components/pokemon-search-modal";
import { useToast } from "@/components/ui/retro-toast";
import { TeamCoveragePanel } from "@/components/team-coverage-panel";
import { TeamSaveBar } from "@/components/team-save-bar";
import { TeamPanel } from "@/components/team-panel";
import { ArenaHeader } from "@/components/arena-header";
import { ArenaMobileDeck } from "@/components/arena-mobile-deck";
import { ArenaDialogs } from "@/components/arena-dialogs";
import { ArenaTour } from "@/components/arena-tour";
import { RegionFilter } from "@/components/region-filter";
import { type Pokemon, getPokemonById, POKEMON_POOL } from "@/features/pokemon/pool";
import { TYPE_COLORS } from "@/features/pokemon/types";
import type { RegionId } from "@/features/pokemon/generations";
import { DEFAULT_SLIDERS, type ShareSliders } from "@/features/share/link";
import { getRecommendations } from "@/features/engine/recommend";
import type { Weights } from "@/features/engine/scoring";
import {
  drawableCount,
  openRandomSlots,
  randomDrawBlock,
  randomDrawMessage,
  randomSource,
  rollRandomTeam,
} from "@/features/pokemon/roll-random-team";
import { swapNeighbor } from "@/features/teams/editor";
import type { OpenTeam, SavedTeam } from "@/features/teams/types";
import { useTeamLibrary, pokemonFromIds } from "@/features/teams/use-team-library";
import { type TrainerDefinition } from "@/features/trainers/trainers";
import {
  playRetroConfirmSound,
  playRetroSelectSound,
  playRetroHopSound,
} from "@/features/audio/sound-effects";
import {
  ARENA_TOUR_STEPS,
  persistArenaTourSeen,
  shouldAutoStartArenaTour,
  tourPinsStartMenu,
} from "@/features/tour/arena-tour";

const RANDOM_BOX_STORAGE_KEY = "pokesad-random-box";

function subscribeRandomBox(onStoreChange: () => void) {
  window.addEventListener("pokesad-random-box", onStoreChange);
  return () => window.removeEventListener("pokesad-random-box", onStoreChange);
}

function readRandomFromBox() {
  return window.localStorage.getItem(RANDOM_BOX_STORAGE_KEY) === "on";
}

function subscribeTourCookie() {
  return () => {};
}

function tourRequestedOnClient() {
  return shouldAutoStartArenaTour(document.cookie);
}

function ScoreRing({ score, highlight }: { score: number; highlight?: boolean }) {
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const dashOffset = circumference * (1 - clamped / 100);
  const arcColor =
    highlight || clamped >= 70
      ? "text-emerald-600 dark:text-emerald-400"
      : clamped >= 50
        ? "text-blue-600 dark:text-blue-400"
        : "text-amber-600 dark:text-amber-400";

  return (
    <div
      className="relative flex size-12 shrink-0 items-center justify-center"
      aria-label={`Pontuação ${score.toFixed(1)} de 100`}
    >
      <svg viewBox="0 0 44 44" className="size-full -rotate-90" aria-hidden="true">
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          className="text-border"
        />
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className={arcColor}
        />
      </svg>
      <span className="absolute text-[0.5625rem] font-black tabular-nums retro text-foreground">
        {score.toFixed(1)}
      </span>
    </div>
  );
}

type Picker =
  | { grid: "ally" | "opponent"; mode: "add" }
  | { grid: "ally" | "opponent"; mode: "replace"; index: number };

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
  openTeam: OpenTeam | null;
  appliedAllyKey: number;
  onOpenTeamChange: (team: OpenTeam | null) => void;
  onApplyTeam: (team: SavedTeam, pokemon: Pokemon[]) => void;
  sliders?: ShareSliders;
  onSlidersChange?: (sliders: ShareSliders) => void;
  regions?: RegionId[];
  onRegionsChange?: (regions: RegionId[]) => void;
  boxCount: number;
  boxIds?: number[];
  onOpenBox: () => void;
  onOpenTrainerPicker?: () => void;
};

export function TeamBuilderArena({
  userName,
  trainer,
  initialAllyTeam,
  initialOpponentTeam,
  initialMode = "opponent",
  onAdvanceToDecision,
  onSignOut,
  openTeam,
  appliedAllyKey,
  onOpenTeamChange,
  onApplyTeam,
  sliders: controlledSliders,
  onSlidersChange,
  regions: controlledRegions,
  onRegionsChange,
  boxCount,
  boxIds = [],
  onOpenBox,
  onOpenTrainerPicker,
}: TeamBuilderArenaProps) {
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
  const [picker, setPicker] = useState<Picker | null>(null);
  const [allyRandomCount, setAllyRandomCount] = useState(3);
  const [opponentRandomCount, setOpponentRandomCount] = useState(3);
  const [allyReplace, setAllyReplace] = useState(false);
  const [opponentReplace, setOpponentReplace] = useState(false);
  const allyFromBox = useSyncExternalStore(subscribeRandomBox, readRandomFromBox, () => false);
  const [localSliders, setLocalSliders] = useState<ShareSliders>(DEFAULT_SLIDERS);
  const [localRegions, setLocalRegions] = useState<RegionId[]>([]);
  const sliders = controlledSliders ?? localSliders;
  const setSliders = onSlidersChange ?? setLocalSliders;
  const regions = controlledRegions ?? localRegions;
  const setRegions = onRegionsChange ?? setLocalRegions;
  const [showRegions, setShowRegions] = useState(false);
  const [showSliders, setShowSliders] = useState(false);
  const [previewUseBox, setPreviewUseBox] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("pokesad-box-filter") === "on";
  });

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

  const library = useTeamLibrary({
    allyTeam,
    setAllyTeam,
    openTeam,
    onOpenTeamChange,
    onApplyTeam,
  });

  const appliedKey = useRef(appliedAllyKey);
  const toast = useToast();

  useEffect(() => {
    if (appliedKey.current === appliedAllyKey) return;
    appliedKey.current = appliedAllyKey;
    setAllyTeam(initialAllyTeam && initialAllyTeam.length > 0 ? initialAllyTeam : []);
  }, [appliedAllyKey, initialAllyTeam]);

  const tourRequested = useSyncExternalStore(
    subscribeTourCookie,
    tourRequestedOnClient,
    () => false,
  );
  const [tourForced, setTourForced] = useState(false);
  const [tourDismissed, setTourDismissed] = useState(false);
  const [tourIndex, setTourIndex] = useState(0);
  const tourOpen = tourForced || (tourRequested && !tourDismissed);

  const dismissTour = useCallback(() => {
    persistArenaTourSeen();
    setTourForced(false);
    setTourDismissed(true);
    setTourIndex(0);
  }, []);

  const replayTour = useCallback(() => {
    setActiveTab("ally");
    setTourIndex(0);
    setTourDismissed(false);
    setTourForced(true);
  }, []);

  const tourStepId = tourOpen ? (ARENA_TOUR_STEPS[tourIndex]?.id ?? null) : null;

  const maxSlots = 6;
  const allyOpen = openRandomSlots(allyTeam.length, allyReplace, maxSlots);
  const opponentOpen = openRandomSlots(opponentTeam.length, opponentReplace, maxSlots);
  const allyCount = Math.min(allyRandomCount, allyOpen);
  const opponentCount = Math.min(opponentRandomCount, opponentOpen);

  const changeAllyFromBox = (next: boolean) => {
    window.localStorage.setItem(RANDOM_BOX_STORAGE_KEY, next ? "on" : "off");
    window.dispatchEvent(new Event("pokesad-random-box"));
  };

  const randomizeAlly = () => {
    const source = allyFromBox ? randomSource(POKEMON_POOL, boxIds) : POKEMON_POOL;
    const block = randomDrawBlock(
      allyFromBox,
      source.length,
      drawableCount(allyTeam, allyReplace, source),
    );
    if (block) {
      toast.info(randomDrawMessage(block, allyFromBox));
      return;
    }
    playRetroHopSound();
    setAllyTeam((current) =>
      rollRandomTeam(current, allyCount, allyReplace, maxSlots, source),
    );
  };

  const randomizeOpponent = () => {
    playRetroHopSound();
    setOpponentTeam((current) =>
      rollRandomTeam(current, opponentCount, opponentReplace, maxSlots, POKEMON_POOL),
    );
  };

  const canAdvance =
    mode === "opponent"
      ? opponentTeam.length > 0
      : allyTeam.length > 0;

  const previewResult = useMemo(() => {
    if (!canAdvance || allyTeam.length >= maxSlots) return null;
    return getRecommendations(
      allyTeam,
      opponentTeam,
      mode,
      normalizedWeights,
      5,
      regions,
      previewUseBox ? boxIds : null,
    );
  }, [canAdvance, allyTeam, opponentTeam, mode, normalizedWeights, regions, previewUseBox, boxIds]);

  function togglePreviewBox() {
    playRetroSelectSound();
    setPreviewUseBox((current) => {
      const next = !current;
      window.localStorage.setItem("pokesad-box-filter", next ? "on" : "off");
      return next;
    });
  }

  function pickRecommended(pokemon: Pokemon) {
    if (allyTeam.length >= maxSlots) {
      toast.info("A equipe já possui o limite máximo de 6 Pokémon.");
      return;
    }
    if (allyTeam.some((member) => member.id === pokemon.id)) {
      toast.error(`${pokemon.name} já está na equipe!`);
      return;
    }
    playRetroConfirmSound();
    setAllyTeam((prev) => [...prev, pokemon]);
    toast.info(`${pokemon.name} adicionado (${allyTeam.length + 1}/6)`);
  }

  const handleAdvance = () => {
    if (!canAdvance) {
      if (mode === "opponent" && opponentTeam.length === 0) {
        toast.error("Adicione pelo menos 1 Pokémon na equipe inimiga para avançar.");
      } else if (allyTeam.length === 0) {
        toast.error("Adicione pelo menos 1 Pokémon no seu time para avançar.");
      }
      return;
    }
    playRetroConfirmSound();
    onAdvanceToDecision?.({
      team: allyTeam,
      opponent: opponentTeam,
      mode,
    });
  };

  function moveTeam(
    team: Pokemon[],
    index: number,
    direction: "previous" | "next",
    setTeam: Dispatch<SetStateAction<Pokemon[]>>,
  ) {
    const ids = swapNeighbor(
      team.map((pokemon) => pokemon.id),
      index,
      direction,
    );
    setTeam(pokemonFromIds(ids));
  }

  function removeAt(
    team: Pokemon[],
    index: number,
    setTeam: Dispatch<SetStateAction<Pokemon[]>>,
  ) {
    setTeam(team.filter((_, itemIndex) => itemIndex !== index));
  }

  function takePokemon(pokemon: Pokemon) {
    if (!picker) return;
    const isAlly = picker.grid === "ally";
    const currentTeam = isAlly ? allyTeam : opponentTeam;
    const setTeam = isAlly ? setAllyTeam : setOpponentTeam;

    if (picker.mode === "add") {
      if (currentTeam.length >= 6) {
        toast.info("A equipe já possui o limite máximo de 6 Pokémon.");
        return;
      }
      if (currentTeam.some((item) => item.id === pokemon.id)) {
        toast.error(`${pokemon.name} já está na equipe!`);
        return;
      }
      setTeam((prev) => [...prev, pokemon]);
      if (currentTeam.length + 1 >= 6) {
        toast.success(`Equipe ${isAlly ? "Azul" : "Vermelha"} completa (6/6)!`);
      } else {
        toast.info(`${pokemon.name} adicionado (${currentTeam.length + 1}/6)`);
      }
      return;
    }

    setTeam((prev) => prev.map((item, index) => (index === picker.index ? pokemon : item)));
    setPicker(null);
    toast.info(`${pokemon.name} inserido no slot ${picker.index + 1}!`);
  }

  const singleOpponentName =
    opponentTeam.length === 1
      ? opponentTeam[0].name.charAt(0).toUpperCase() + opponentTeam[0].name.slice(1)
      : null;

  return (
    <>
      <div
        inert={tourOpen ? true : undefined}
        className="flex w-full min-w-0 flex-col pb-[calc(5.75rem+env(safe-area-inset-bottom))] sm:pb-0 lg:h-full lg:min-h-0 lg:overflow-y-auto animate-in fade-in duration-300"
      >
        <ArenaHeader
          userName={userName}
          trainer={trainer}
          savedTeamsCount={library.savedTeams.length}
          boxCount={boxCount}
          mode={mode}
          onToggleLibrary={() => (library.panelOpen ? library.closeDrawer() : library.openDrawer())}
          onOpenBox={onOpenBox}
          onOpenTrainerPicker={onOpenTrainerPicker}
          onSignOut={onSignOut}
          onModeChange={(nextMode) => {
            setMode(nextMode);
            if (nextMode === "complement") {
              setActiveTab("ally");
            }
          }}
          forceMenuOpen={tourPinsStartMenu(tourStepId)}
          onReplayTour={replayTour}
        />

        {/* Mobile Mini-Stadium Matchup Deck */}
        <div className="px-3 pt-3 lg:hidden">
          <ArenaMobileDeck
            showOpponent={showOpponent}
            allyTeam={allyTeam}
            opponentTeam={opponentTeam}
            activeTab={activeTab}
            onSelectTab={setActiveTab}
          />
        </div>

        {/* Full-Bleed Split Hero Arena (Você vs Eles) */}
        <div
          data-tour="teams"
          className={`relative grid w-full shrink-0 grid-cols-1 border-b-4 border-foreground ${
            showOpponent ? "lg:grid-cols-2" : "bg-blue-600"
          }`}
        >
          {showOpponent && (
            <div className="pointer-events-none absolute top-1/2 left-1/2 z-20 hidden -translate-x-1/2 -translate-y-1/2 items-center justify-center lg:flex">
              <div
                data-slot="vs-badge"
                className="flex size-12 items-center justify-center border-4 border-foreground bg-yellow-400 text-xs font-black retro text-zinc-950 shadow-2xl"
              >
                VS
              </div>
            </div>
          )}

          {/* LEFT: Você (Blue) */}
          <div
            className={`${
              !showOpponent || activeTab === "ally" ? "block" : "hidden lg:block"
            } ${showOpponent ? "lg:border-r-2 lg:border-foreground" : "mx-auto w-full max-w-5xl"}`}
          >
            <TeamPanel
              tone="ally"
              title="Você"
              team={allyTeam}
              maxSlots={maxSlots}
              replace={allyReplace}
              onReplaceChange={setAllyReplace}
              fromBox={allyFromBox}
              onFromBoxChange={changeAllyFromBox}
              randomCount={allyRandomCount}
              onRandomCountChange={setAllyRandomCount}
              onRandomize={randomizeAlly}
              onPickSlot={(index, slotMode) => {
                playRetroSelectSound();
                setPicker(
                  slotMode === "replace"
                    ? { grid: "ally", mode: "replace", index }
                    : { grid: "ally", mode: "add" },
                );
              }}
              onRemoveSlot={(index) => removeAt(allyTeam, index, setAllyTeam)}
              onMoveSlotPrevious={(index) => moveTeam(allyTeam, index, "previous", setAllyTeam)}
              onMoveSlotNext={(index) => moveTeam(allyTeam, index, "next", setAllyTeam)}
              headerSubBar={
                <TeamSaveBar
                  openName={openTeam?.name ?? null}
                  status={library.status}
                  count={allyTeam.length}
                  busy={library.busy}
                  onSave={library.askSave}
                  onCopy={library.askCopy}
                  onNew={library.askNew}
                  onRename={library.renameOpen}
                  onOpenLibrary={library.openDrawer}
                  error={library.barError}
                />
              }
              footer={<TeamCoveragePanel team={allyTeam} />}
            />
          </div>

          {/* RIGHT: Eles (Red) */}
          {showOpponent && (
            <div className={`${activeTab === "opponent" ? "block" : "hidden lg:block"}`}>
              <TeamPanel
                tone="opponent"
                title="Eles"
                team={opponentTeam}
                maxSlots={maxSlots}
                replace={opponentReplace}
                onReplaceChange={setOpponentReplace}
                randomCount={opponentRandomCount}
                onRandomCountChange={setOpponentRandomCount}
                onRandomize={randomizeOpponent}
                onClear={() => {
                  playRetroSelectSound();
                  setOpponentTeam([]);
                }}
                onPickSlot={(index, slotMode) => {
                  playRetroSelectSound();
                  setPicker(
                    slotMode === "replace"
                      ? { grid: "opponent", mode: "replace", index }
                      : { grid: "opponent", mode: "add" },
                  );
                }}
                onRemoveSlot={(index) => removeAt(opponentTeam, index, setOpponentTeam)}
                onMoveSlotPrevious={(index) =>
                  moveTeam(opponentTeam, index, "previous", setOpponentTeam)
                }
                onMoveSlotNext={(index) => moveTeam(opponentTeam, index, "next", setOpponentTeam)}
              />
            </div>
          )}
        </div>

        {/* Live Top 5 Recommendation Sheet + Advance Action */}
        <section className="flex-1 bg-background text-foreground">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-6 sm:px-6">
            {/* Sheet Header + Filter Controls */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h2 className="text-sm font-bold leading-snug retro text-foreground sm:text-base">
                  {allyTeam.length >= maxSlots
                    ? "Seu time está completo (6/6)"
                    : `Quem encaixa melhor na vaga ${allyTeam.length + 1}?`}
                </h2>
                <p className="mt-1 text-[0.625rem] retro text-muted-foreground">
                  {mode === "opponent"
                    ? opponentTeam.length === 0
                      ? "Adicione pelo menos 1 Pokémon na equipe inimiga para gerar sugestões."
                      : singleOpponentName
                        ? `Ordenados contra ${singleOpponentName} e o que o seu time já cobre.`
                        : `Ordenados contra os ${opponentTeam.length} oponentes e o que o seu time já cobre.`
                    : allyTeam.length === 0
                      ? "Adicione pelo menos 1 Pokémon no seu time para gerar sugestões."
                      : "Ordenados para cobrir lacunas e fraquezas do seu time."}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowRegions((v) => !v)}
                  aria-pressed={showRegions || regions.length > 0}
                  className={`h-8 cursor-pointer px-3 text-[0.5625rem] retro ${
                    showRegions || regions.length > 0 || regions.length === 0
                      ? showRegions || regions.length > 0
                        ? "bg-foreground font-bold text-background hover:bg-foreground/90 dark:bg-foreground dark:text-background"
                        : "bg-foreground text-background hover:bg-foreground/90 dark:bg-foreground dark:text-background"
                      : "bg-card text-card-foreground hover:bg-muted"
                  }`}
                >
                  {regions.length > 0 ? `Regiões (${regions.length})` : "Todas as regiões"}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={togglePreviewBox}
                  aria-pressed={previewUseBox}
                  className={`h-8 cursor-pointer px-3 text-[0.5625rem] retro ${
                    previewUseBox
                      ? "bg-foreground font-bold text-background hover:bg-foreground/90 dark:bg-foreground dark:text-background"
                      : "bg-card text-card-foreground hover:bg-muted dark:bg-card dark:text-card-foreground"
                  }`}
                >
                  Minha box ({boxIds.length})
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowSliders((v) => !v)}
                  aria-pressed={showSliders}
                  className={`h-8 cursor-pointer gap-1.5 px-3 text-[0.5625rem] retro ${
                    showSliders
                      ? "bg-yellow-400 font-bold text-zinc-950 hover:bg-yellow-300 dark:bg-yellow-400 dark:text-zinc-950"
                      : "bg-card text-card-foreground hover:bg-muted dark:bg-card dark:text-card-foreground"
                  }`}
                >
                  <Sliders className="size-3.5" />
                  <span>Pesos</span>
                </Button>
              </div>
            </div>

            {/* Collapsible Filters */}
            {(showRegions || showSliders) && (
              <div className="flex flex-col gap-3 border-2 border-foreground bg-card p-3 shadow-sm">
                {showRegions && <RegionFilter selected={regions} onChange={setRegions} />}
                {showSliders && (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    <label className="flex flex-col gap-1 border border-border bg-background p-2.5 text-[0.5625rem] retro">
                      <span className="flex justify-between font-bold text-red-500">
                        <span>ATAQUE</span>
                        <span>{sliders.attack}</span>
                      </span>
                      <input
                        type="range"
                        min="0"
                        max="10"
                        value={sliders.attack}
                        onChange={(e) => setSliders({ ...sliders, attack: Number(e.target.value) })}
                        className="cursor-pointer accent-red-500"
                      />
                    </label>
                    <label className="flex flex-col gap-1 border border-border bg-background p-2.5 text-[0.5625rem] retro">
                      <span className="flex justify-between font-bold text-blue-500">
                        <span>DEFESA</span>
                        <span>{sliders.defense}</span>
                      </span>
                      <input
                        type="range"
                        min="0"
                        max="10"
                        value={sliders.defense}
                        onChange={(e) => setSliders({ ...sliders, defense: Number(e.target.value) })}
                        className="cursor-pointer accent-blue-500"
                      />
                    </label>
                    <label className="flex flex-col gap-1 border border-border bg-background p-2.5 text-[0.5625rem] retro">
                      <span className="flex justify-between font-bold text-emerald-500">
                        <span>STATS</span>
                        <span>{sliders.stats}</span>
                      </span>
                      <input
                        type="range"
                        min="0"
                        max="10"
                        value={sliders.stats}
                        onChange={(e) => setSliders({ ...sliders, stats: Number(e.target.value) })}
                        className="cursor-pointer accent-emerald-500"
                      />
                    </label>
                    <label className="flex flex-col gap-1 border border-border bg-background p-2.5 text-[0.5625rem] retro">
                      <span className="flex justify-between font-bold text-amber-500">
                        <span>REDUND.</span>
                        <span>{sliders.redundancy}%</span>
                      </span>
                      <input
                        type="range"
                        min="0"
                        max="30"
                        value={sliders.redundancy}
                        onChange={(e) => setSliders({ ...sliders, redundancy: Number(e.target.value) })}
                        className="cursor-pointer accent-amber-500"
                      />
                    </label>
                  </div>
                )}
              </div>
            )}

            {/* Top 5 Candidate Cards */}
            {allyTeam.length >= maxSlots ? (
              <p className="border-2 border-dashed border-border py-6 text-center text-[0.625rem] retro text-muted-foreground">
                Time completo com 6 Pokémon. Remova um slot ou avance para ver a análise completa.
              </p>
            ) : !previewResult || previewResult.ranking.length === 0 ? (
              <p className="border-2 border-dashed border-border py-6 text-center text-[0.625rem] retro text-muted-foreground">
                {previewUseBox && boxIds.length === 0
                  ? "Sua box está vazia. Desative o filtro Minha box ou cadastre Pokémon no PC."
                  : "Nenhuma recomendação disponível para os filtros atuais."}
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {previewResult.ranking.map((item, idx) => {
                  const isFirst = idx === 0;
                  return (
                    <Card
                      key={item.pokemon.id}
                      data-slot="ranking-card"
                      data-rank={idx + 1}
                      className={
                        isFirst
                          ? "border-yellow-400 shadow-lg dark:border-yellow-400"
                          : "border-foreground/60 shadow-sm dark:border-ring"
                      }
                    >
                      <CardContent
                        className={`flex flex-1 flex-col justify-between gap-3 p-3.5 ${
                          isFirst ? "bg-yellow-400/15" : ""
                        }`}
                      >
                        {/* Top Row: Rank Badge + Score Ring */}
                        <div className="flex items-center justify-between gap-2">
                          <Badge
                            data-slot="rank-badge"
                            className="border-foreground bg-foreground px-2 py-0.5 text-[0.5625rem] font-black text-background"
                          >
                            #{idx + 1}
                          </Badge>
                          <ScoreRing score={item.score} highlight={isFirst} />
                        </div>

                        {/* Center: Dashed Sprite Box */}
                        <div className="mx-auto flex size-24 items-center justify-center border-2 border-dashed border-border bg-background/80 p-2">
                          <Image
                            src={item.pokemon.sprite}
                            alt={item.pokemon.name}
                            width={72}
                            height={72}
                            unoptimized
                            className="pixelated size-full object-contain drop-shadow"
                          />
                        </div>

                        {/* Name & Types */}
                        <div className="flex min-w-0 flex-col gap-1.5">
                          <span className="w-full truncate text-xs font-bold capitalize retro text-foreground">
                            {item.pokemon.name}
                          </span>
                          <div className="flex flex-wrap items-center gap-1">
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
                                  className={`px-1.5 py-0.5 text-[0.4375rem] font-bold uppercase retro ${cfg.bg} ${cfg.text}`}
                                >
                                  {cfg.label}
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        {/* Choose CTA */}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => pickRecommended(item.pokemon)}
                          className={`h-9 w-full cursor-pointer gap-1.5 text-[0.5625rem] retro ${
                            isFirst
                              ? "bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-yellow-400 dark:text-zinc-950 dark:hover:bg-yellow-300"
                              : "bg-blue-600 text-white hover:bg-blue-700 dark:bg-blue-600 dark:text-white dark:hover:bg-blue-500"
                          }`}
                        >
                          <Plus className="size-3" />
                          <span>Escolher</span>
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}

            {/* Desktop Action Footer */}
            <div data-tour="advance" className="hidden flex-col items-center gap-2 pt-2 sm:flex">
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={!canAdvance}
                onClick={handleAdvance}
                className="flex cursor-pointer items-center justify-center gap-2 bg-yellow-400 px-8 py-3 text-xs font-bold tracking-wide text-zinc-950 shadow-xl hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-yellow-400 dark:text-zinc-950 dark:hover:bg-yellow-300 sm:text-sm"
              >
                <span>Avançar para a decisão</span>
                <ArrowRight className="size-4" />
              </Button>
              <p className="text-center text-[0.5625rem] retro text-muted-foreground">
                {mode === "opponent"
                  ? opponentTeam.length === 0
                    ? "Adicione pelo menos 1 Pokémon na equipe inimiga para avançar."
                    : `Análise detalhada contra ${opponentTeam.length} oponente(s).`
                  : allyTeam.length === 0
                    ? "Adicione pelo menos 1 Pokémon no seu time para avançar."
                    : `Recomendação para completar o time de ${allyTeam.length} Pokémon até 6.`}
              </p>
            </div>
          </div>
        </section>

        {/* Sticky Mobile Bottom Dock */}
        <div
          data-tour="advance"
          className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-2 border-t-4 border-foreground bg-background/95 p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-2xl backdrop-blur-md sm:hidden"
        >
          <div className="flex shrink-0 flex-col pl-1 text-[0.5rem] leading-tight retro text-muted-foreground">
            <span className="font-bold text-blue-500">AZUL: {allyTeam.length}/6</span>
            {showOpponent && (
              <span
                className={`font-bold ${
                  opponentTeam.length === 0 ? "animate-pulse text-red-500" : "text-red-500"
                }`}
              >
                VERM: {opponentTeam.length === 0 ? "0/6 (!)" : `${opponentTeam.length}/6`}
              </span>
            )}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!canAdvance}
            onClick={handleAdvance}
            className="min-h-11 min-w-0 flex-1 cursor-pointer gap-1.5 bg-yellow-400 py-3 text-[0.5rem] font-black tracking-wider text-zinc-950 shadow-lg retro hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-yellow-400 dark:text-zinc-950 min-[400px]:text-[0.625rem]"
          >
            <Swords className="size-3.5 shrink-0" />
            <span className="min-[400px]:hidden">DECISÃO</span>
            <span className="hidden min-[400px]:inline">AVANÇAR P/ DECISÃO</span>
            <ChevronRight className="size-3.5 shrink-0" />
          </Button>
        </div>

        {/* Pokemon Search Modal */}
        <PokemonSearchModal
          isOpen={picker !== null}
          onClose={() => setPicker(null)}
          onSelect={takePokemon}
          title={
            picker?.grid === "opponent"
              ? "ADICIONAR AO TIME VERMELHO (OPONENTE)"
              : "ADICIONAR AO TIME AZUL"
          }
          blockedIds={(picker?.grid === "opponent" ? opponentTeam : allyTeam).map(
            (pokemon) => pokemon.id,
          )}
          markedIds={boxIds}
          teamColor={picker?.grid === "opponent" ? "red" : "blue"}
          closeOnSelect={picker?.mode === "replace"}
          currentCount={picker?.grid === "opponent" ? opponentTeam.length : allyTeam.length}
          maxCount={maxSlots}
        />

        <ArenaDialogs
          library={library}
          openTeam={openTeam}
          allyCount={allyTeam.length}
        />
      </div>
      <ArenaTour
        open={tourOpen}
        stepIndex={tourIndex}
        onStepIndexChange={setTourIndex}
        onDismiss={dismissTour}
      />
    </>
  );
}
