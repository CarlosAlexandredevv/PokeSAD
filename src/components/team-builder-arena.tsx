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
import { PokemonSearchModal } from "@/components/pokemon-search-modal";
import { useToast } from "@/components/ui/retro-toast";
import { TeamCoveragePanel } from "@/components/team-coverage-panel";
import { TeamSaveBar } from "@/components/team-save-bar";
import { TeamPanel } from "@/components/team-panel";
import { ArenaHeader } from "@/components/arena-header";
import { ArenaDialogs } from "@/components/arena-dialogs";
import { ArenaTour } from "@/components/arena-tour";
import { JourneyPanel } from "@/components/journey-panel";
import { TrainerSprite } from "@/components/trainer-sprite";
import { V3Panel } from "@/components/ui/8bit/v3-panel";
import { CommandMenu } from "@/components/ui/8bit/command-menu";
import { Button } from "@/components/ui/8bit/button";
import { type Pokemon, getPokemonById, POKEMON_POOL } from "@/features/pokemon/pool";
import { JOURNEY_STORAGE_KEY, parseJourney, teamIdsForBattle } from "@/features/journey/journey";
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
import type { TeamLibrarySource } from "@/features/teams/library-source";
import { useTeamLibrary, pokemonFromIds } from "@/features/teams/use-team-library";
import { type TrainerDefinition } from "@/features/trainers/trainers";
import {
  playRetroConfirmSound,
  playRetroSelectSound,
  playRetroHopSound,
} from "@/features/audio/sound-effects";
import {
  persistArenaTourSeen,
  shouldAutoStartArenaTour,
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
  suggestedTeamName?: string | null;
  appliedAllyKey: number;
  onOpenTeamChange: (team: OpenTeam | null) => void;
  onApplyTeam: (team: SavedTeam, pokemon: Pokemon[]) => void;
  boxCount: number;
  boxIds?: number[];
  onOpenBox: () => void;
  onOpenTrainerPicker?: () => void;
  onApplyOpponent?: (team: Pokemon[]) => void;
  restoreJourney?: boolean;
  onGoToBattle?: (team: Pokemon[]) => void;
  teamSource?: TeamLibrarySource;
};

export function TeamBuilderArena({
  userName,
  trainer,
  initialAllyTeam,
  initialOpponentTeam,
  initialMode = "opponent",
  onAdvanceToDecision,
  openTeam,
  suggestedTeamName = null,
  appliedAllyKey,
  onOpenTeamChange,
  onApplyTeam,
  boxCount,
  boxIds = [],
  onOpenBox,
  onOpenTrainerPicker,
  onApplyOpponent,
  restoreJourney = true,
  onGoToBattle,
  teamSource,
}: TeamBuilderArenaProps) {
  const [allyTeam, setAllyTeam] = useState<Pokemon[]>(() => {
    if (initialAllyTeam && initialAllyTeam.length > 0) return initialAllyTeam;
    const pika = getPokemonById(25);
    return pika ? [pika] : [];
  });
  const [opponentTeam, setOpponentTeam] = useState<Pokemon[]>(() => {
    if (restoreJourney && typeof window !== "undefined") {
      const saved = parseJourney(window.localStorage.getItem(JOURNEY_STORAGE_KEY));
      const teamIds = teamIdsForBattle(saved.battleId, saved.starterId);
      if (teamIds) {
        const team = pokemonFromIds(teamIds);
        if (team.length > 0) return team;
      }
    }
    if (initialOpponentTeam && initialOpponentTeam.length > 0) return initialOpponentTeam;
    const charizard = getPokemonById(6);
    return charizard ? [charizard] : [];
  });

  const [mode, setMode] = useState<"complement" | "opponent">(() => {
    if (restoreJourney && typeof window !== "undefined") {
      const saved = parseJourney(window.localStorage.getItem(JOURNEY_STORAGE_KEY));
      if (teamIdsForBattle(saved.battleId, saved.starterId)) return "opponent";
    }
    return initialMode;
  });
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
    suggestedName: suggestedTeamName,
    onOpenTeamChange,
    onApplyTeam,
    source: teamSource,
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
    setTourIndex(0);
    setTourDismissed(false);
    setTourForced(true);
  }, []);

  useEffect(() => {
    window.addEventListener("pokesad-replay-tour", replayTour);
    return () => window.removeEventListener("pokesad-replay-tour", replayTour);
  }, [replayTour]);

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

    const replacingIndex = picker.mode === "replace" ? picker.index : -1;
    if (isAlly && currentTeam.some((item, index) => item.id === pokemon.id && index !== replacingIndex)) {
      toast.error(`${pokemon.name} já está na equipe!`);
      return;
    }

    if (picker.mode === "add") {
      if (currentTeam.length >= 6) {
        toast.info("A equipe já possui o limite máximo de 6 Pokémon.");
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

  const summaryText =
    mode === "opponent"
      ? opponentTeam.length === 0
        ? "Adicione pelo menos 1 Pokémon na equipe inimiga para avançar."
        : `Análise contra ${opponentTeam.length} oponente(s) configurada.`
      : allyTeam.length === 0
        ? "Adicione pelo menos 1 Pokémon no seu time para avançar."
        : allyTeam.length >= maxSlots
          ? "Time completo (6/6): analisar substituições recomendadas."
          : `Recomendação para completar o time de ${allyTeam.length} Pokémon até 6.`;

  return (
    <>
      <div
        inert={tourOpen ? true : undefined}
        className="@container mx-auto flex w-full min-w-0 max-w-[82rem] flex-1 flex-col py-2"
      >
        <div className="flex w-full min-w-0 flex-1 flex-col gap-5 @[60rem]:flex-row @[60rem]:items-start">
        {/* Sidebar Esquerda: Ficha do Treinador + Menu de Comando */}
        <aside className="grid w-full shrink-0 grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] items-start gap-4 @[60rem]:flex @[60rem]:w-[15.5rem] @[60rem]:flex-col">
          <V3Panel tone="cream" className="p-3.5">
            <div className="flex items-center gap-3">
              <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-none border-2 border-dashed border-v3-ink-2/50 bg-v3-cream-2/40">
                <TrainerSprite trainer={trainer} scale={0.68} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="v3-font-pixel truncate text-[1rem] font-bold text-v3-ink">
                  {userName}
                </p>
                <span className="v3-font-pixel mt-1 inline-block rounded-none border-2 border-v3-ink bg-v3-cream-2 px-1.5 py-0.5 text-[0.75rem] font-bold uppercase text-v3-ink">
                  {trainer.name}
                </span>
              </div>
            </div>
            <p className="v3-caption mt-3 border-t-2 border-v3-cream-2 pt-2 text-[0.75rem] text-v3-ink-2">
              PokeSAD · decision system
            </p>
          </V3Panel>

          <CommandMenu
            title="MENU"
            items={[
              {
                id: "library",
                label: "BIBLIOTECA",
                badge: `${library.savedTeams.length}/12`,
                active: library.panelOpen,
                onClick: () => {
                  playRetroSelectSound();
                  if (library.panelOpen) library.closeDrawer();
                  else library.openDrawer();
                },
              },
              {
                id: "box",
                label: "POKÉ PC",
                badge: boxCount,
                "data-tour": "box",
                onClick: () => {
                  playRetroSelectSound();
                  onOpenBox();
                },
              },
              {
                id: "trainer",
                label: "TREINADOR",
                "data-tour": "trainer",
                onClick: () => {
                  playRetroSelectSound();
                  onOpenTrainerPicker?.();
                },
              },
            ]}
          />
        </aside>

        {/* Área Principal da Arena */}
        <div className="@container flex min-w-0 flex-1 flex-col gap-4">
          <ArenaHeader mode={mode} onModeChange={setMode} />

          <JourneyPanel
            tone="cream"
            mode={mode}
            onApplyBattle={(team) => {
              setOpponentTeam(team);
              setMode("opponent");
              onApplyOpponent?.(team);
            }}
          />

          {showOpponent ? (
            /* Página 3: Modo Oponente — faixas empilhadas com divisor VS */
            <div data-tour="teams" className="flex flex-col gap-3">
              <TeamPanel
                tone="opponent"
                title="EQUIPE INIMIGA"
                team={opponentTeam}
                maxSlots={maxSlots}
                columns={6}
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
                headerSubBar={
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="v3-caption text-[0.75rem] text-v3-ink-2">
                      Entra só na análise. Não é gravada.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playRetroSelectSound();
                        setOpponentTeam([]);
                      }}
                      disabled={opponentTeam.length === 0}
                      className="v3-font-pixel min-h-8 cursor-pointer rounded-none border-2 border-v3-red bg-white px-3 py-1 text-[0.8125rem] font-bold tracking-[0.06em] uppercase text-v3-red hover:bg-v3-red-soft disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      LIMPAR
                    </button>
                  </div>
                }
              />

              {/* Divisor horizontal com selo VS */}
              <div className="flex items-center gap-3 py-0.5" aria-hidden="true">
                <div className="h-0.5 flex-1 bg-v3-cream/25" />
                <span className="v3-font-pixel inline-flex items-center justify-center rounded-none border-4 border-v3-ink bg-v3-gold px-3 py-0.5 text-[1rem] font-bold text-v3-ink">
                  VS
                </span>
                <div className="h-0.5 flex-1 bg-v3-cream/25" />
              </div>

              <TeamPanel
                tone="ally"
                title="SEU TIME"
                team={allyTeam}
                maxSlots={maxSlots}
                columns={6}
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
                    onShare={() => void library.shareCurrentTeam()}
                    error={library.barError}
                  />
                }
                footer={<TeamCoveragePanel team={allyTeam} variant="bar" />}
              />
            </div>
          ) : (
            /* Página 4: Modo Complementar — 2 colunas: SEU TIME 3x2 + COBERTURA 3x6 */
            <div
              data-tour="teams"
              className="grid grid-cols-1 items-start gap-4 @[52rem]:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]"
            >
              <TeamPanel
                tone="ally"
                title="SEU TIME"
                team={allyTeam}
                maxSlots={maxSlots}
                columns={3}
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
                    onShare={() => void library.shareCurrentTeam()}
                    error={library.barError}
                  />
                }
              />

              <TeamCoveragePanel team={allyTeam} variant="matrix" />
            </div>
          )}

          {/* Barra inferior de resumo e avanço */}
          <div
            data-tour="advance"
            className="flex flex-wrap items-center justify-between gap-3 pt-1"
          >
            <div className="v3-caption min-w-[min(100%,16rem)] flex-1 rounded-none border-4 border-v3-ink bg-v3-cream px-4 py-2.5 text-v3-ink v3-bevel-cream">
              {summaryText}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onGoToBattle && (
                <Button
                  type="button"
                  v3Tone="night"
                  size="lg"
                  disabled={allyTeam.length === 0}
                  onClick={() => {
                    playRetroConfirmSound();
                    onGoToBattle(allyTeam);
                  }}
                  className="px-5 py-3 border-2 border-v3-ink bg-v3-night text-v3-cream hover:bg-v3-night-2"
                >
                  <span>⚔️ BATALHA PVP</span>
                  <span aria-hidden="true">▶</span>
                </Button>
              )}

              <Button
                type="button"
                v3Tone="gold"
                size="lg"
                disabled={!canAdvance}
                onClick={handleAdvance}
                className="px-6 py-3"
              >
                <span>AVANÇAR PARA A DECISÃO</span>
                <span aria-hidden="true">▶</span>
              </Button>
            </div>
          </div>
        </div>
        </div>

        {/* Modal de busca de Pokémon */}
        <PokemonSearchModal
          isOpen={picker !== null}
          onClose={() => setPicker(null)}
          onSelect={takePokemon}
          title={
            picker?.grid === "opponent"
              ? "ADICIONAR À EQUIPE INIMIGA"
              : "ADICIONAR AO SEU TIME"
          }
          blockedIds={
            picker?.grid === "opponent" ? [] : allyTeam.map((pokemon) => pokemon.id)
          }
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
