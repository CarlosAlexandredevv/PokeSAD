"use client";

import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import Image from "next/image";
import {
  Swords,
  Sparkles,
  ChevronRight,
  LogOut,
  Dices,
} from "lucide-react";
import { Button } from "@/components/ui/8bit/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/8bit/card";
import { Badge } from "@/components/ui/8bit/badge";
import { PokemonSearchModal } from "@/components/pokemon-search-modal";
import { SavedTeamsDrawer } from "@/components/saved-teams-drawer";
import { TeamLeaveDialog } from "@/components/team-leave-dialog";
import { TeamNameDialog } from "@/components/team-name-dialog";
import { TeamSaveBar } from "@/components/team-save-bar";
import { TeamSlot } from "@/components/team-slot";
import { TrainerSprite } from "@/components/trainer-sprite";
import { createTeam } from "@/actions/team/create";
import { deleteTeam } from "@/actions/team/delete";
import { listTeams } from "@/actions/team/list";
import { renameTeam } from "@/actions/team/rename";
import { updateTeam } from "@/actions/team/update";
import { type Pokemon, getPokemonById, POKEMON_POOL } from "@/features/pokemon/pool";
import { validateTeamName } from "@/features/teams/validate";
import {
  canSave,
  leaveChoices,
  swapNeighbor,
  teamStatus,
  type LeaveChoice,
} from "@/features/teams/editor";
import type { OpenTeam, SavedTeam } from "@/features/teams/types";
import { type TrainerDefinition } from "@/features/trainers/trainers";
import { authClient } from "@/lib/auth-client";
import {
  playRetroConfirmSound,
  playRetroSelectSound,
  playRetroHopSound,
} from "@/features/audio/sound-effects";

type Picker =
  | { grid: "ally" | "opponent"; mode: "add" }
  | { grid: "ally" | "opponent"; mode: "replace"; index: number };

type NameRequest = { purpose: "save" | "copy" | "leave" };
type PendingLeave = { intent: "new" } | { intent: "open"; team: SavedTeam };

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
  const [picker, setPicker] = useState<Picker | null>(null);
  const [randomCount, setRandomCount] = useState(3);
  const [panelOpen, setPanelOpen] = useState(false);
  const [drawerError, setDrawerError] = useState<string | null>(null);
  const [leaveError, setLeaveError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [barError, setBarError] = useState<string | null>(null);
  const [savedTeams, setSavedTeams] = useState<SavedTeam[]>([]);
  const [teamsLoading, setTeamsLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [nameRequest, setNameRequest] = useState<NameRequest | null>(null);
  const [pendingLeave, setPendingLeave] = useState<PendingLeave | null>(null);
  const appliedKey = useRef(appliedAllyKey);
  const closeDrawer = useCallback(() => setPanelOpen(false), []);

  useEffect(() => {
    if (appliedKey.current === appliedAllyKey) return;
    appliedKey.current = appliedAllyKey;
    setAllyTeam(initialAllyTeam && initialAllyTeam.length > 0 ? initialAllyTeam : []);
  }, [appliedAllyKey, initialAllyTeam]);

  const maxSlots = 6;

  const pickRandomTeam = () => {
    const shuffled = [...POKEMON_POOL].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, randomCount);
  };

  const randomizeAlly = () => {
    playRetroHopSound();
    setAllyTeam(pickRandomTeam());
  };

  const randomizeOpponent = () => {
    playRetroHopSound();
    setOpponentTeam(pickRandomTeam());
  };

  const handleAdvance = () => {
    playRetroConfirmSound();
    onAdvanceToDecision?.({
      team: allyTeam,
      opponent: opponentTeam,
      mode,
    });
  };

  const allyIds = allyTeam.map((pokemon) => pokemon.id);
  const status = teamStatus(openTeam ? openTeam.savedIds : null, allyIds);

  async function refreshTeams() {
    setTeamsLoading(true);
    const result = await listTeams();
    setTeamsLoading(false);
    if (!result.ok) {
      setDrawerError(result.error);
      return;
    }
    setDrawerError(null);
    setSavedTeams(result.teams);
  }

  function openDrawer() {
    setDrawerError(null);
    setPanelOpen(true);
    void refreshTeams();
  }

  function pokemonFromIds(ids: readonly number[]) {
    return ids.flatMap((id) => {
      const found = getPokemonById(id);
      return found ? [found] : [];
    });
  }

  function clearArena() {
    setAllyTeam([]);
    onOpenTeamChange(null);
  }

  function restoreSaved() {
    if (!openTeam) return;
    setAllyTeam(pokemonFromIds(openTeam.savedIds));
  }

  function finishLeave(pending: PendingLeave) {
    setPendingLeave(null);
    setLeaveError(null);
    if (pending.intent === "new") {
      clearArena();
      return;
    }
    onApplyTeam(pending.team, pokemonFromIds(pending.team.pokemonIds));
    setPanelOpen(false);
  }

  async function persistOpen(): Promise<string | null> {
    if (!openTeam) return "Time não encontrado.";
    if (!canSave(allyIds.length)) return "Time inválido.";
    const result = await updateTeam(openTeam.id, allyIds);
    if (!result.ok) return result.error;
    onOpenTeamChange({
      id: result.team.id,
      name: result.team.name,
      savedIds: result.team.pokemonIds,
    });
    await refreshTeams();
    return null;
  }

  function askSave() {
    if (!canSave(allyIds.length)) return;
    if (!openTeam) {
      setNameError(null);
      setBarError(null);
      setNameRequest({ purpose: "save" });
      return;
    }
    setBusy(true);
    void (async () => {
      const error = await persistOpen();
      setBarError(error);
      setBusy(false);
    })();
  }

  function askCopy() {
    if (!canSave(allyIds.length)) return;
    setNameError(null);
    setNameRequest({ purpose: "copy" });
  }

  function askNew() {
    const choices = leaveChoices(status, allyIds.length);
    if (choices.length === 0) {
      clearArena();
      return;
    }
    setLeaveError(null);
    setPendingLeave({ intent: "new" });
  }

  function askOpen(team: SavedTeam) {
    if (openTeam?.id === team.id) {
      setPanelOpen(false);
      return;
    }
    const choices = leaveChoices(status, allyIds.length);
    if (choices.length === 0) {
      onApplyTeam(team, pokemonFromIds(team.pokemonIds));
      setPanelOpen(false);
      return;
    }
    setLeaveError(null);
    setPendingLeave({ intent: "open", team });
  }

  async function chooseLeave(choice: LeaveChoice) {
    if (!pendingLeave) return;
    if (choice === "cancel") {
      setPendingLeave(null);
      setLeaveError(null);
      return;
    }
    if (choice === "restore") {
      restoreSaved();
      setPendingLeave(null);
      setLeaveError(null);
      return;
    }
    if (choice === "discard-and-continue") {
      finishLeave(pendingLeave);
      return;
    }
    if (!openTeam) {
      setNameError(null);
      setNameRequest({ purpose: "leave" });
      return;
    }
    setBusy(true);
    const error = await persistOpen();
    setBusy(false);
    if (error) {
      setLeaveError(error);
      return;
    }
    finishLeave(pendingLeave);
  }

  async function submitName(raw: string) {
    const name = validateTeamName(raw);
    if (!name.ok) {
      setNameError(name.error);
      return;
    }
    if (!canSave(allyIds.length)) {
      setNameError("Time inválido.");
      return;
    }
    setBusy(true);
    const result = await createTeam({ name: name.name, pokemonIds: allyIds });
    setBusy(false);
    if (!result.ok) {
      setNameError(result.error);
      return;
    }
    const purpose = nameRequest?.purpose;
    setNameRequest(null);
    setNameError(null);
    setBarError(null);
    await refreshTeams();
    if (purpose === "save" || purpose === "copy") {
      onOpenTeamChange({
        id: result.team.id,
        name: result.team.name,
        savedIds: result.team.pokemonIds,
      });
      return;
    }
    const pending = pendingLeave;
    if (!pending) return;
    finishLeave(pending);
  }

  function cancelName() {
    setNameRequest(null);
    setNameError(null);
  }

  async function renameOpen(next: string): Promise<string | null> {
    if (!openTeam) return "Nome inválido.";
    const name = validateTeamName(next);
    if (!name.ok) return name.error;
    setBusy(true);
    const result = await renameTeam(openTeam.id, name.name);
    setBusy(false);
    if (!result.ok) return result.error;
    onOpenTeamChange({ ...openTeam, name: result.team.name });
    await refreshTeams();
    return null;
  }

  async function deleteNamed(id: string): Promise<string | null> {
    setBusy(true);
    const result = await deleteTeam(id);
    setBusy(false);
    if (!result.ok) return result.error;
    if (openTeam?.id === id) onOpenTeamChange(null);
    await refreshTeams();
    return null;
  }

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
    const setTeam = picker.grid === "ally" ? setAllyTeam : setOpponentTeam;
    if (picker.mode === "add") {
      setTeam((prev) => {
        if (prev.length >= 6 || prev.some((item) => item.id === pokemon.id)) return prev;
        return [...prev, pokemon];
      });
      return;
    }
    setTeam((prev) => prev.map((item, index) => (index === picker.index ? pokemon : item)));
    setPicker(null);
  }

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
            onClick={() => (panelOpen ? closeDrawer() : openDrawer())}
            className="text-[9px] sm:text-[10px] retro px-2 sm:px-3"
          >
            TIMES
          </Button>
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
        className={`relative grid grid-cols-1 gap-4 lg:min-h-0 lg:flex-1 lg:overflow-hidden ${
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
        <div className={`${!showOpponent || activeTab === "ally" ? "block" : "hidden lg:block"} lg:h-full lg:min-h-0`}>
          <Card className="flex h-auto min-h-0 flex-col overflow-visible border-4 border-blue-600 bg-card shadow-xl lg:h-full lg:overflow-hidden">
            <CardHeader className="flex shrink-0 flex-row items-center justify-between border-b-2 border-blue-600/30 bg-blue-600/10 py-2 sm:py-3">
              <div className="flex items-center gap-2">
                <span className="size-3 bg-blue-600 inline-block" />
                <CardTitle className="text-xs sm:text-base retro text-blue-600 dark:text-blue-400">
                  SEU TIME
                </CardTitle>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={randomCount}
                  aria-label="Quantidade de Pokémon aleatórios do seu time"
                  onChange={(event) => setRandomCount(Number(event.target.value))}
                  className="h-6 cursor-pointer border border-blue-600/40 bg-background px-1 retro text-[9px] text-blue-600 dark:text-blue-400"
                >
                  {Array.from({ length: maxSlots }, (_, index) => index + 1).map((count) => (
                    <option key={count} value={count}>
                      {count}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={randomizeAlly}
                  title={`Sortear ${randomCount} Pokémon`}
                  className="p-1 hover:bg-blue-600/20 text-blue-600 dark:text-blue-400 retro text-[9px] flex items-center gap-1 border border-blue-600/40 cursor-pointer"
                >
                  <Dices className="size-3" />
                  <span className="hidden sm:inline">ALEATÓRIO</span>
                </button>
                <span className="text-[10px] retro font-bold text-muted-foreground">
                  {allyTeam.length}/{maxSlots}
                </span>
              </div>
            </CardHeader>
            <TeamSaveBar
              openName={openTeam?.name ?? null}
              status={status}
              count={allyTeam.length}
              busy={busy}
              onSave={askSave}
              onCopy={askCopy}
              onNew={askNew}
              onRename={renameOpen}
              error={barError}
            />

            <CardContent className="flex min-h-0 flex-1 flex-col gap-2 p-3 sm:p-4">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:grid-rows-2 sm:gap-3 lg:h-full lg:min-h-0 lg:flex-1">
                {Array.from({ length: maxSlots }, (_, index) => {
                  const pokemon = allyTeam[index] ?? null;
                  return (
                    <TeamSlot
                      key={pokemon?.id ?? `empty-ally-${index}`}
                      pokemon={pokemon}
                      index={index}
                      tone="ally"
                      canMovePrevious={pokemon !== null && index > 0}
                      canMoveNext={pokemon !== null && index < allyTeam.length - 1}
                      onPick={() => {
                        playRetroSelectSound();
                        setPicker(pokemon ? { grid: "ally", mode: "replace", index } : { grid: "ally", mode: "add" });
                      }}
                      onRemove={() => removeAt(allyTeam, index, setAllyTeam)}
                      onMovePrevious={() => moveTeam(allyTeam, index, "previous", setAllyTeam)}
                      onMoveNext={() => moveTeam(allyTeam, index, "next", setAllyTeam)}
                    />
                  );
                })}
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
        <div className={`${activeTab === "opponent" ? "block" : "hidden lg:block"} lg:h-full lg:min-h-0`}>
          <Card className="flex h-auto min-h-0 flex-col overflow-visible border-4 border-red-600 bg-card shadow-xl lg:h-full lg:overflow-hidden">
            <CardHeader className="flex shrink-0 flex-row items-center justify-between border-b-2 border-red-600/30 bg-red-600/10 py-2 sm:py-3">
              <div className="flex items-center gap-2">
                <span className="size-3 bg-red-600 inline-block" />
                <CardTitle className="text-xs sm:text-base retro text-red-600 dark:text-red-400">
                  EQUIPE INIMIGA
                </CardTitle>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={randomCount}
                  aria-label="Quantidade de Pokémon aleatórios da equipe inimiga"
                  onChange={(event) => setRandomCount(Number(event.target.value))}
                  className="h-6 cursor-pointer border border-red-600/40 bg-background px-1 retro text-[9px] text-red-600 dark:text-red-400"
                >
                  {Array.from({ length: maxSlots }, (_, index) => index + 1).map((count) => (
                    <option key={count} value={count}>
                      {count}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={randomizeOpponent}
                  title={`Sortear ${randomCount} Pokémon adversários`}
                  className="p-1 hover:bg-red-600/20 text-red-600 dark:text-red-400 retro text-[9px] flex items-center gap-1 border border-red-600/40 cursor-pointer"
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
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:grid-rows-2 sm:gap-3 lg:h-full lg:min-h-0 lg:flex-1">
                {Array.from({ length: maxSlots }, (_, index) => {
                  const pokemon = opponentTeam[index] ?? null;
                  return (
                    <TeamSlot
                      key={pokemon?.id ?? `empty-opponent-${index}`}
                      pokemon={pokemon}
                      index={index}
                      tone="opponent"
                      canMovePrevious={pokemon !== null && index > 0}
                      canMoveNext={pokemon !== null && index < opponentTeam.length - 1}
                      onPick={() => {
                        playRetroSelectSound();
                        setPicker(
                          pokemon
                            ? { grid: "opponent", mode: "replace", index }
                            : { grid: "opponent", mode: "add" },
                        );
                      }}
                      onRemove={() => removeAt(opponentTeam, index, setOpponentTeam)}
                      onMovePrevious={() => moveTeam(opponentTeam, index, "previous", setOpponentTeam)}
                      onMoveNext={() => moveTeam(opponentTeam, index, "next", setOpponentTeam)}
                    />
                  );
                })}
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
        isOpen={picker !== null}
        onClose={() => setPicker(null)}
        onSelect={takePokemon}
        title={
          picker?.grid === "opponent"
            ? "ADICIONAR AO TIME VERMELHO (OPONENTE)"
            : "ADICIONAR AO TIME AZUL"
        }
        blockedIds={(picker?.grid === "opponent" ? opponentTeam : allyTeam).map((pokemon) => pokemon.id)}
        teamColor={picker?.grid === "opponent" ? "red" : "blue"}
        closeOnSelect={picker?.mode === "replace"}
      />
      <SavedTeamsDrawer
        open={panelOpen}
        teams={savedTeams}
        loading={teamsLoading}
        openTeamId={openTeam?.id ?? null}
        error={drawerError}
        busy={busy}
        onClose={closeDrawer}
        onOpen={askOpen}
        onDelete={deleteNamed}
      />
      <TeamLeaveDialog
        open={pendingLeave !== null}
        intent={pendingLeave?.intent ?? "new"}
        choices={pendingLeave ? leaveChoices(status, allyIds.length) : []}
        busy={busy}
        error={leaveError}
        onChoice={(choice) => void chooseLeave(choice)}
      />
      {nameRequest ? (
        <TeamNameDialog
          key={nameRequest.purpose}
          open
          title={nameRequest.purpose === "copy" ? "SALVAR CÓPIA" : "NOME DO TIME"}
          busy={busy}
          error={nameError}
          onConfirm={(value) => void submitName(value)}
          onCancel={cancelName}
        />
      ) : null}
    </div>
  );
}
