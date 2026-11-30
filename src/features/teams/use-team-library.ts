"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createTeam } from "@/actions/team/create";
import { deleteTeam } from "@/actions/team/delete";
import { listTeams } from "@/actions/team/list";
import { renameTeam } from "@/actions/team/rename";
import { updateTeam } from "@/actions/team/update";
import { useToast } from "@/components/ui/retro-toast";
import { canSave, leaveChoices, teamStatus, type LeaveChoice } from "@/features/teams/editor";
import type { TeamLibrarySource } from "@/features/teams/library-source";
import type { OpenTeam, SavedTeam } from "@/features/teams/types";
import { validateTeamName } from "@/features/teams/validate";
import { getPokemonById, type Pokemon } from "@/features/pokemon/pool";
import { copyTeamShareLink } from "@/features/share/share-client";

export type NameRequest = { purpose: "save" | "copy" | "leave" };
export type PendingLeave = { intent: "new" } | { intent: "open"; team: SavedTeam };

export type UseTeamLibraryOptions = {
  allyTeam: Pokemon[];
  setAllyTeam: (team: Pokemon[]) => void;
  openTeam: OpenTeam | null;
  suggestedName?: string | null;
  onOpenTeamChange: (team: OpenTeam | null) => void;
  onApplyTeam: (team: SavedTeam, pokemon: Pokemon[]) => void;
  source?: TeamLibrarySource;
};

export function pokemonFromIds(ids: readonly number[]): Pokemon[] {
  return ids.flatMap((id) => {
    const found = getPokemonById(id);
    return found ? [found] : [];
  });
}

export function useTeamLibrary({
  allyTeam,
  setAllyTeam,
  openTeam,
  suggestedName = null,
  onOpenTeamChange,
  onApplyTeam,
  source,
}: UseTeamLibraryOptions) {
  const library = useMemo(
    () =>
      source ?? {
        list: listTeams,
        create: createTeam,
        update: updateTeam,
        rename: renameTeam,
        delete: deleteTeam,
      },
    [source],
  );
  const [panelOpen, setPanelOpen] = useState(false);
  const [savedTeams, setSavedTeams] = useState<SavedTeam[]>([]);
  const [teamsLoading, setTeamsLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [leaveError, setLeaveError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [barError, setBarError] = useState<string | null>(null);
  const [nameRequest, setNameRequest] = useState<NameRequest | null>(null);
  const [pendingLeave, setPendingLeave] = useState<PendingLeave | null>(null);
  const toast = useToast();

  const allyIds = allyTeam.map((pokemon) => pokemon.id);
  const status = teamStatus(openTeam ? openTeam.savedIds : null, allyIds);

  const refreshTeams = useCallback(async () => {
    setTeamsLoading(true);
    const result = await library.list();
    setTeamsLoading(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setSavedTeams(result.teams);
  }, [toast, library]);

  // Preload saved teams for header count
  useEffect(() => {
    let cancelled = false;
    void library.list().then((result) => {
      if (!cancelled && result.ok) {
        setSavedTeams(result.teams);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [library]);

  const openDrawer = useCallback(() => {
    setPanelOpen(true);
    void refreshTeams();
  }, [refreshTeams]);

  const closeDrawer = useCallback(() => {
    setPanelOpen(false);
  }, []);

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
    const result = await library.update(openTeam.id, allyIds);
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
    const result = await library.create({ name: name.name, pokemonIds: allyIds });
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
    const result = await library.rename(openTeam.id, name.name);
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
    const result = await library.rename(id, name.name);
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
    let result = await library.create({ name: candidateName, pokemonIds: team.pokemonIds });
    if (!result.ok && result.error === "Já existe um time com esse nome.") {
      candidateName = `${baseName} (Cópia 2)`.slice(0, 24);
      result = await library.create({ name: candidateName, pokemonIds: team.pokemonIds });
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
    const result = await library.delete(id);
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

  async function shareCurrentTeam(): Promise<void> {
    await copyTeamShareLink(
      {
        pokemonIds: allyTeam.map((pokemon) => pokemon.id),
        name: openTeam?.name ?? suggestedName ?? null,
      },
      toast,
    );
  }

  async function shareSavedTeam(team: SavedTeam): Promise<void> {
    await copyTeamShareLink(
      {
        pokemonIds: team.pokemonIds,
        name: team.name,
      },
      toast,
    );
  }

  return {
    savedTeams,
    teamsLoading,
    panelOpen,
    openDrawer,
    closeDrawer,
    busy,
    status,
    suggestedName,
    barError,
    nameRequest,
    nameError,
    pendingLeave,
    leaveError,
    askSave,
    askCopy,
    askNew,
    askOpen,
    chooseLeave,
    submitName,
    cancelName,
    renameOpen,
    renameNamedTeam,
    duplicateNamedTeam,
    deleteNamed,
    shareCurrentTeam,
    shareSavedTeam,
  };
}

export type UseTeamLibraryResult = ReturnType<typeof useTeamLibrary>;
