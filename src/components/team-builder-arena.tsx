"use client";

import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import Image from "next/image";
import {
  Swords,
  Sparkles,
  ChevronRight,
  Dices,
} from "lucide-react";
import { Button } from "@/components/ui/8bit/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/8bit/card";
import { Badge } from "@/components/ui/8bit/badge";
import { PokemonSearchModal } from "@/components/pokemon-search-modal";
import { SavedTeamsModal } from "@/components/saved-teams-modal";
import { RetroNavMenu } from "@/components/retro-nav-menu";
import { useToast } from "@/components/ui/retro-toast";
import { TeamLeaveDialog } from "@/components/team-leave-dialog";
import { TeamNameDialog } from "@/components/team-name-dialog";
import { TeamSaveBar } from "@/components/team-save-bar";
import { TeamSlot } from "@/components/team-slot";
import { TeamCoveragePanel } from "@/components/team-coverage-panel";
import { TrainerSprite } from "@/components/trainer-sprite";
import { createTeam } from "@/actions/team/create";
import { deleteTeam } from "@/actions/team/delete";
import { listTeams } from "@/actions/team/list";
import { renameTeam } from "@/actions/team/rename";
import { updateTeam } from "@/actions/team/update";
import { type Pokemon, getPokemonById, POKEMON_POOL } from "@/features/pokemon/pool";
import { openRandomSlots, rollRandomTeam } from "@/features/pokemon/roll-random-team";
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
  const [allyRandomCount, setAllyRandomCount] = useState(3);
  const [opponentRandomCount, setOpponentRandomCount] = useState(3);
  const [allyReplace, setAllyReplace] = useState(false);
  const [opponentReplace, setOpponentReplace] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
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
  const toast = useToast();

  const refreshTeams = useCallback(async () => {
    setTeamsLoading(true);
    const result = await listTeams();
    setTeamsLoading(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setSavedTeams(result.teams);
  }, [toast]);

  // Preload saved teams for header count
  useEffect(() => {
    let cancelled = false;
    void listTeams().then((result) => {
      if (!cancelled && result.ok) {
        setSavedTeams(result.teams);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (appliedKey.current === appliedAllyKey) return;
    appliedKey.current = appliedAllyKey;
    setAllyTeam(initialAllyTeam && initialAllyTeam.length > 0 ? initialAllyTeam : []);
  }, [appliedAllyKey, initialAllyTeam]);

  const maxSlots = 6;
  const allyOpen = openRandomSlots(allyTeam.length, allyReplace, maxSlots);
  const opponentOpen = openRandomSlots(opponentTeam.length, opponentReplace, maxSlots);
  const allyCount = Math.min(allyRandomCount, allyOpen);
  const opponentCount = Math.min(opponentRandomCount, opponentOpen);

  const randomizeAlly = () => {
    playRetroHopSound();
    setAllyTeam((current) =>
      rollRandomTeam(current, allyCount, allyReplace, maxSlots, POKEMON_POOL),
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

  const allyIds = allyTeam.map((pokemon) => pokemon.id);
  const status = teamStatus(openTeam ? openTeam.savedIds : null, allyIds);



  function openDrawer() {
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
      toast.info("Arena limpa. Pronto para montar um novo time!");
      return;
    }
    onApplyTeam(pending.team, pokemonFromIds(pending.team.pokemonIds));
    setPanelOpen(false);
    toast.info(`Time "${pending.team.name}" carregado na arena!`);
  }

  async function persistOpen(): Promise<string | null> {
    if (!openTeam) return "Time não encontrado.";
    if (!canSave(allyIds.length)) return "Time inválido.";
    const result = await updateTeam(openTeam.id, allyIds);
    if (!result.ok) {
      toast.error(result.error);
      return result.error;
    }
    onOpenTeamChange({
      id: result.team.id,
      name: result.team.name,
      savedIds: result.team.pokemonIds,
    });
    await refreshTeams();
    toast.success(`Alterações salvas no time "${result.team.name}"!`);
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
    setPanelOpen(false);
    if (openTeam?.id === team.id) {
      toast.info(`O time "${team.name}" já está na arena.`);
      return;
    }
    const choices = leaveChoices(status, allyIds.length);
    if (choices.length === 0) {
      onApplyTeam(team, pokemonFromIds(team.pokemonIds));
      toast.success(`Time "${team.name}" carregado na arena!`);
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
      toast.error(name.error);
      return;
    }
    if (!canSave(allyIds.length)) {
      setNameError("Time inválido.");
      toast.error("O time precisa ter entre 1 e 6 Pokémon para salvar.");
      return;
    }
    setBusy(true);
    const result = await createTeam({ name: name.name, pokemonIds: allyIds });
    setBusy(false);
    if (!result.ok) {
      setNameError(result.error);
      toast.error(result.error);
      return;
    }
    const purpose = nameRequest?.purpose;
    setNameRequest(null);
    setNameError(null);
    setBarError(null);
    await refreshTeams();
    toast.success(`Time "${result.team.name}" salvo com sucesso!`);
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
    if (!name.ok) {
      toast.error(name.error);
      return name.error;
    }
    setBusy(true);
    const result = await renameTeam(openTeam.id, name.name);
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return result.error;
    }
    onOpenTeamChange({ ...openTeam, name: result.team.name });
    await refreshTeams();
    toast.success(`Time renomeado para "${result.team.name}"!`);
    return null;
  }

  async function renameNamedTeam(id: string, next: string): Promise<string | null> {
    const name = validateTeamName(next);
    if (!name.ok) {
      toast.error(name.error);
      return name.error;
    }
    setBusy(true);
    const result = await renameTeam(id, name.name);
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return result.error;
    }
    if (openTeam?.id === id) {
      onOpenTeamChange({ ...openTeam, name: result.team.name });
    }
    await refreshTeams();
    toast.success(`Time renomeado para "${result.team.name}"!`);
    return null;
  }

  async function duplicateNamedTeam(team: SavedTeam): Promise<string | null> {
    setBusy(true);
    const baseName = team.name.slice(0, 16);
    let candidateName = `${baseName} (Cópia)`.slice(0, 24);
    let result = await createTeam({ name: candidateName, pokemonIds: team.pokemonIds });
    if (!result.ok && result.error === "Já existe um time com esse nome.") {
      candidateName = `${baseName} (Cópia 2)`.slice(0, 24);
      result = await createTeam({ name: candidateName, pokemonIds: team.pokemonIds });
    }
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return result.error;
    }
    await refreshTeams();
    toast.success(`Cópia criada: "${result.team.name}"!`);
    return null;
  }

  async function deleteNamed(id: string): Promise<string | null> {
    setBusy(true);
    const result = await deleteTeam(id);
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return result.error;
    }
    if (openTeam?.id === id) onOpenTeamChange(null);
    await refreshTeams();
    toast.info("Time excluído da biblioteca.");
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
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-2 pt-2 pb-24 sm:gap-4 sm:px-3 sm:pt-3 sm:pb-6 animate-in fade-in duration-300">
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
          <RetroNavMenu
            savedTeamsCount={savedTeams.length}
            onOpenLibrary={() => (panelOpen ? closeDrawer() : openDrawer())}
            boxCount={boxCount}
            onOpenBox={onOpenBox}
            onOpenTrainerPicker={onOpenTrainerPicker}
            onSignOut={() => (onSignOut ? onSignOut() : void authClient.signOut())}
          />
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
        className={`relative grid grid-cols-1 items-stretch gap-4 ${
          showOpponent ? "lg:grid-cols-2 lg:gap-16" : ""
        }`}
      >
        {/* Central VS Badge (Desktop) */}
        {showOpponent && (
        <div className="hidden lg:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 items-center justify-center pointer-events-none">
          <div className="size-11 bg-foreground text-background border-4 border-background font-black text-xs retro flex items-center justify-center shadow-2xl rotate-12">
            VS
          </div>
        </div>
        )}

        {/* LEFT / TAB 1: Equipe Aliada (Blue Team) */}
        <div className={`${!showOpponent || activeTab === "ally" ? "block" : "hidden lg:block"} h-full ${showOpponent ? "" : "mx-auto w-full max-w-lg"}`}>
          <Card className="flex h-full flex-col border-4 border-blue-600 bg-card shadow-xl">
            <CardHeader className="flex shrink-0 flex-row items-center justify-between gap-2 border-b-2 border-blue-600/30 bg-blue-600/10 py-2 sm:py-3">
              <div className="flex min-w-0 items-center gap-2">
                <span className="size-3 shrink-0 bg-blue-600" />
                <CardTitle className="truncate text-xs sm:text-base retro text-blue-600 dark:text-blue-400">
                  SEU TIME
                </CardTitle>
              </div>
              <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5 sm:gap-2">
                <label
                  title="Marcado troca os Pokémon atuais. Desmarcado só preenche vagas livres."
                  className="flex cursor-pointer items-center gap-1 retro text-[8px] text-blue-600 dark:text-blue-400"
                >
                  <input
                    type="checkbox"
                    checked={allyReplace}
                    onChange={(event) => setAllyReplace(event.target.checked)}
                    aria-label="Substituir os Pokémon que já estão no seu time"
                    className="size-3 accent-blue-600"
                  />
                  <span>SUBSTITUIR</span>
                </label>
                <select
                  value={allyOpen === 0 ? "" : allyCount}
                  disabled={allyOpen === 0}
                  aria-label="Quantidade de Pokémon aleatórios do seu time"
                  onChange={(event) => setAllyRandomCount(Number(event.target.value))}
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
                    allyReplace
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
            <TeamSaveBar
              openName={openTeam?.name ?? null}
              status={status}
              count={allyTeam.length}
              busy={busy}
              onSave={askSave}
              onCopy={askCopy}
              onNew={askNew}
              onRename={renameOpen}
              onOpenLibrary={openDrawer}
              error={barError}
            />

            <CardContent className="p-2.5 sm:p-3.5">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5 w-full">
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
            </CardContent>
            <TeamCoveragePanel team={allyTeam} />
          </Card>
        </div>

        {/* RIGHT / TAB 2: Equipe Inimiga (Red Team) */}
        {showOpponent && (
        <div className={`${activeTab === "opponent" ? "block" : "hidden lg:block"} h-full`}>
          <Card className="flex h-full flex-col border-4 border-red-600 bg-card shadow-xl">
            <CardHeader className="flex shrink-0 flex-row items-center justify-between gap-2 border-b-2 border-red-600/30 bg-red-600/10 py-2 sm:py-3">
              <div className="flex min-w-0 items-center gap-2">
                <span className="size-3 shrink-0 bg-red-600" />
                <CardTitle className="truncate text-xs sm:text-base retro text-red-600 dark:text-red-400">
                  EQUIPE INIMIGA
                </CardTitle>
              </div>
              <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5 sm:gap-2">
                <label
                  title="Marcado troca os Pokémon atuais. Desmarcado só preenche vagas livres."
                  className="flex cursor-pointer items-center gap-1 retro text-[8px] text-red-600 dark:text-red-400"
                >
                  <input
                    type="checkbox"
                    checked={opponentReplace}
                    onChange={(event) => setOpponentReplace(event.target.checked)}
                    aria-label="Substituir os Pokémon que já estão na equipe inimiga"
                    className="size-3 accent-red-600"
                  />
                  <span>SUBSTITUIR</span>
                </label>
                <select
                  value={opponentOpen === 0 ? "" : opponentCount}
                  disabled={opponentOpen === 0}
                  aria-label="Quantidade de Pokémon aleatórios da equipe inimiga"
                  onChange={(event) => setOpponentRandomCount(Number(event.target.value))}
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
                    opponentReplace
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

            <div className="flex shrink-0 items-center justify-between gap-2 border-b-2 border-foreground/20 bg-muted/20 px-3 py-2">
              <p className="min-w-0 truncate text-[10px] retro text-muted-foreground sm:text-[11px]">
                Entra só na análise. Não é gravada.
              </p>
              <button
                type="button"
                onClick={() => {
                  playRetroSelectSound();
                  setOpponentTeam([]);
                }}
                disabled={opponentTeam.length === 0}
                className="h-7 shrink-0 cursor-pointer border border-red-600/40 px-2.5 text-[9px] retro text-red-600 hover:bg-red-600/10 disabled:cursor-not-allowed disabled:opacity-40 dark:text-red-400"
              >
                LIMPAR
              </button>
            </div>

            <CardContent className="p-2.5 sm:p-3.5">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5 w-full">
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
          disabled={!canAdvance}
          onClick={handleAdvance}
          className="w-full max-w-md py-6 text-xs sm:text-sm tracking-wider flex items-center justify-center gap-2 cursor-pointer bg-foreground hover:bg-foreground/90 shadow-2xl disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Swords className="size-4 text-yellow-400" />
          <span>AVANÇAR PARA A DECISÃO</span>
          <ChevronRight className="size-4 ml-1" />
        </Button>
        <p className="text-[9px] retro text-muted-foreground text-center">
          {mode === "opponent"
            ? opponentTeam.length === 0
              ? "Adicione pelo menos 1 Pokémon na equipe inimiga para avançar."
              : `Análise contra ${opponentTeam.length} oponente(s) configurada.`
            : allyTeam.length === 0
              ? "Adicione pelo menos 1 Pokémon no seu time para avançar."
              : `Recomendação para completar o time de ${allyTeam.length} Pokémon até 6.`}
        </p>
      </div>

      {/* Sticky Mobile Bottom Dock (Thumb-friendly for Phones) */}
      <div className="fixed sm:hidden bottom-0 left-0 right-0 z-40 p-2.5 bg-background/95 backdrop-blur-md border-t-4 border-foreground shadow-2xl flex items-center gap-2">
        <div className="flex flex-col text-[8px] retro text-muted-foreground shrink-0 leading-tight pl-1">
          <span className="text-blue-500 font-bold">AZUL: {allyTeam.length}/6</span>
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
          className="flex-1 py-5 text-[10px] retro font-black tracking-wider flex items-center justify-center gap-1.5 cursor-pointer bg-foreground text-background shadow-lg disabled:opacity-40 disabled:cursor-not-allowed"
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
        markedIds={boxIds}
        teamColor={picker?.grid === "opponent" ? "red" : "blue"}
        closeOnSelect={picker?.mode === "replace"}
        currentCount={picker?.grid === "opponent" ? opponentTeam.length : allyTeam.length}
        maxCount={maxSlots}
      />
      <SavedTeamsModal
        open={panelOpen}
        teams={savedTeams}
        loading={teamsLoading}
        openTeamId={openTeam?.id ?? null}
        busy={busy}
        onClose={closeDrawer}
        onOpen={askOpen}
        onDelete={deleteNamed}
        onRename={renameNamedTeam}
        onDuplicate={duplicateNamedTeam}
      />
      <TeamLeaveDialog
        open={pendingLeave !== null}
        intent={pendingLeave?.intent ?? "new"}
        targetTeamName={pendingLeave?.intent === "open" ? pendingLeave.team.name : undefined}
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
