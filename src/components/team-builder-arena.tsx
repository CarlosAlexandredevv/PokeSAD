"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type Dispatch,
  type SetStateAction,
} from "react";
import { Swords, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/8bit/button";
import { PokemonSearchModal } from "@/components/pokemon-search-modal";
import { useToast } from "@/components/ui/retro-toast";
import { TeamCoveragePanel, TeamCoverageSpacer } from "@/components/team-coverage-panel";
import { TeamSaveBar } from "@/components/team-save-bar";
import { TeamPanel } from "@/components/team-panel";
import { ArenaHeader } from "@/components/arena-header";
import { ArenaMobileDeck } from "@/components/arena-mobile-deck";
import { ArenaDialogs } from "@/components/arena-dialogs";
import { ArenaTour } from "@/components/arena-tour";
import { type Pokemon, getPokemonById, POKEMON_POOL } from "@/features/pokemon/pool";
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

  return (
    <>
    <div
      inert={tourOpen ? true : undefined}
      className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-2 px-0 pt-1 pb-[calc(5.75rem+env(safe-area-inset-bottom))] sm:px-3 sm:pt-2 sm:pb-2 lg:h-full lg:min-h-0 animate-in fade-in duration-300"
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
      <ArenaMobileDeck
        showOpponent={showOpponent}
        allyTeam={allyTeam}
        opponentTeam={opponentTeam}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
      />

      {/* Arena Grid (Tabs on Mobile, Dual-Column Split on Desktop) */}
      <div
        data-tour="teams"
        className={`relative grid grid-cols-1 items-stretch gap-3 lg:min-h-0 lg:flex-1 lg:overflow-hidden ${
          showOpponent ? "lg:grid-cols-2 lg:gap-12" : ""
        }`}
      >
        {showOpponent && (
          <div className="hidden lg:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 items-center justify-center pointer-events-none">
            <div className="size-11 bg-foreground text-background border-4 border-background font-black text-xs retro flex items-center justify-center shadow-2xl rotate-12">
              VS
            </div>
          </div>
        )}

        {/* LEFT: Equipe Aliada */}
        <div
          className={`${
            !showOpponent || activeTab === "ally" ? "block" : "hidden lg:block"
          } lg:h-full lg:min-h-0 ${showOpponent ? "" : "mx-auto w-full max-w-lg"}`}
        >
          <TeamPanel
            tone="ally"
            title="SEU TIME"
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

        {/* RIGHT: Equipe Inimiga */}
        {showOpponent && (
          <div className={`${activeTab === "opponent" ? "block" : "hidden lg:block"} lg:h-full lg:min-h-0`}>
            <TeamPanel
              tone="opponent"
              title="EQUIPE INIMIGA"
              team={opponentTeam}
              maxSlots={maxSlots}
            replace={opponentReplace}
            onReplaceChange={setOpponentReplace}
            randomCount={opponentRandomCount}
            onRandomCountChange={setOpponentRandomCount}
            onRandomize={randomizeOpponent}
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
              footer={<TeamCoverageSpacer />}
              headerSubBar={
                <div className="flex shrink-0 items-center justify-between gap-2 border-b-2 border-foreground/20 bg-muted/20 px-3 py-2">
                  <p className="min-w-0 truncate text-[0.625rem] retro text-muted-foreground sm:text-[0.6875rem]">
                    Entra só na análise. Não é gravada.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      playRetroSelectSound();
                      setOpponentTeam([]);
                    }}
                    disabled={opponentTeam.length === 0}
                    className="h-7 shrink-0 cursor-pointer border border-red-600/40 px-2.5 text-[0.5625rem] retro text-red-600 hover:bg-red-600/10 disabled:cursor-not-allowed disabled:opacity-40 dark:text-red-400"
                  >
                    LIMPAR
                  </button>
                </div>
              }
            />
          </div>
        )}
      </div>

      {/* Desktop Action Footer */}
      <div data-tour="advance" className="hidden shrink-0 flex-col items-center gap-1 border-t-2 border-border pt-1.5 sm:flex">
        <Button
          type="button"
          size="lg"
          disabled={!canAdvance}
          onClick={handleAdvance}
          className="flex w-full max-w-md cursor-pointer items-center justify-center gap-2 bg-foreground py-2.5 text-xs tracking-wider shadow-2xl hover:bg-foreground/90 disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
        >
          <Swords className="size-4 text-yellow-400" />
          <span>AVANÇAR PARA A DECISÃO</span>
          <ChevronRight className="size-4 ml-1" />
        </Button>
        <p className="text-[0.5625rem] retro text-muted-foreground text-center">
          {mode === "opponent"
            ? opponentTeam.length === 0
              ? "Adicione pelo menos 1 Pokémon na equipe inimiga para avançar."
              : `Análise contra ${opponentTeam.length} oponente(s) configurada.`
            : allyTeam.length === 0
              ? "Adicione pelo menos 1 Pokémon no seu time para avançar."
              : `Recomendação para completar o time de ${allyTeam.length} Pokémon até 6.`}
        </p>
      </div>

      {/* Sticky Mobile Bottom Dock */}
      <div data-tour="advance" className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-2 border-t-4 border-foreground bg-background/95 p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-2xl backdrop-blur-md sm:hidden">
        <div className="flex shrink-0 flex-col pl-1 text-[0.5rem] leading-tight retro text-muted-foreground">
          <span className="font-bold text-blue-500">AZUL: {allyTeam.length}/6</span>
          {showOpponent && (
            <span
              className={`font-bold ${
                opponentTeam.length === 0 ? "text-red-500 animate-pulse" : "text-red-500"
              }`}
            >
              VERM: {opponentTeam.length === 0 ? "0/6 (!)" : `${opponentTeam.length}/6`}
            </span>
          )}
        </div>

        <Button
          type="button"
          size="sm"
          disabled={!canAdvance}
          onClick={handleAdvance}
          className="min-h-11 min-w-0 flex-1 cursor-pointer gap-1.5 bg-foreground py-3 text-[0.5rem] font-black tracking-wider text-background shadow-lg retro disabled:cursor-not-allowed disabled:opacity-40 min-[400px]:text-[0.625rem]"
        >
          <Swords className="size-3.5 shrink-0 text-yellow-400" />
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
