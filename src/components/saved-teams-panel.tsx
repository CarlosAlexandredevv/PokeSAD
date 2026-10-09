"use client";

import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/8bit/button";
import type { SavedTeam } from "@/features/teams/types";
import { getPokemonById } from "@/features/pokemon/pool";

export type SavedTeamsPanelProps = {
  open: boolean;
  mode: "list" | "create";
  teams: SavedTeam[];
  loading: boolean;
  openTeamId: string | null;
  dirty: boolean;
  externalError: string | null;
  onClose: () => void;
  onUse: (team: SavedTeam) => void;
  onCreate: (name: string) => Promise<string | null>;
  onRename: (id: string, name: string) => Promise<string | null>;
  onDelete: (id: string) => Promise<string | null>;
};

export function SavedTeamsPanel({
  open,
  mode,
  teams,
  loading,
  openTeamId,
  dirty,
  externalError,
  onClose,
  onUse,
  onCreate,
  onRename,
  onDelete,
}: SavedTeamsPanelProps) {
  const [createName, setCreateName] = useState("");
  const [renameName, setRenameName] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [renameId, setRenameId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmUse, setConfirmUse] = useState<SavedTeam | null>(null);

  if (!open) return null;

  async function run(action: () => Promise<string | null>) {
    setBusy(true);
    const error = await action();
    setBusy(false);
    setFeedback(error);
    return error;
  }

  return (
    <section className="shrink-0 border-4 border-foreground bg-card p-3 shadow-xl">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-[11px] retro">{mode === "create" ? "SALVAR COMO" : "TIMES"}</h2>
        <Button type="button" size="sm" variant="outline" onClick={onClose} className="text-[9px] retro">
          FECHAR
        </Button>
      </div>

      {(feedback ?? externalError) && (
        <p className="mb-2 text-[10px] retro text-destructive">{feedback ?? externalError}</p>
      )}
      {loading && <p className="text-[10px] retro text-muted-foreground">Carregando times…</p>}

      {mode === "create" && (
        <form
          className="mb-3 flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void run(async () => {
              const error = await onCreate(createName);
              if (!error) setCreateName("");
              return error;
            });
          }}
        >
          <input
            value={createName}
            onChange={(event) => setCreateName(event.target.value)}
            maxLength={24}
            aria-label="Nome do time"
            className="h-8 min-w-0 flex-1 border-2 border-foreground bg-background px-2 text-[11px] retro"
          />
          <Button type="submit" size="sm" disabled={busy} className="text-[9px] retro">
            GRAVAR
          </Button>
        </form>
      )}

      <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto">
        {teams.map((team) => {
          const sprites = team.pokemonIds.flatMap((id) => {
            const pokemon = getPokemonById(id);
            return pokemon ? [pokemon] : [];
          });
          return (
            <li key={team.id} className="border-2 border-foreground/40 p-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[11px] retro">
                    {team.name}
                    {team.id === openTeamId ? " • ABERTO" : ""}
                  </p>
                  <p className="text-[9px] retro text-muted-foreground">{sprites.length}/6</p>
                </div>
                <div className="flex gap-1">
                  {sprites.map((pokemon) => (
                    <Image
                      key={pokemon.id}
                      src={pokemon.sprite}
                      alt=""
                      width={24}
                      height={24}
                      unoptimized
                      className="pixelated size-6"
                    />
                  ))}
                </div>
              </div>

              {confirmUse?.id === team.id ? (
                <div className="mt-2 flex gap-1">
                  <Button type="button" size="sm" disabled={busy} className="text-[9px] retro" onClick={() => { onUse(team); setConfirmUse(null); }}>
                    DESCARTAR E USAR
                  </Button>
                  <Button type="button" size="sm" variant="outline" className="text-[9px] retro" onClick={() => setConfirmUse(null)}>
                    CANCELAR
                  </Button>
                </div>
              ) : confirmDeleteId === team.id ? (
                <div className="mt-2 flex gap-1">
                  <Button
                    type="button"
                    size="sm"
                    disabled={busy}
                    className="text-[9px] retro"
                    onClick={() => {
                      void run(async () => {
                        const error = await onDelete(team.id);
                        if (!error) setConfirmDeleteId(null);
                        return error;
                      });
                    }}
                  >
                    APAGAR
                  </Button>
                  <Button type="button" size="sm" variant="outline" className="text-[9px] retro" onClick={() => setConfirmDeleteId(null)}>
                    CANCELAR
                  </Button>
                </div>
              ) : renameId === team.id ? (
                <form
                  className="mt-2 flex gap-1"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void run(async () => {
                      const error = await onRename(team.id, renameName);
                      if (!error) setRenameId(null);
                      return error;
                    });
                  }}
                >
                  <input
                    value={renameName}
                    onChange={(event) => setRenameName(event.target.value)}
                    maxLength={24}
                    aria-label={`Novo nome de ${team.name}`}
                    className="h-8 min-w-0 flex-1 border-2 border-foreground bg-background px-2 text-[11px] retro"
                  />
                  <Button type="submit" size="sm" disabled={busy} className="text-[9px] retro">GRAVAR</Button>
                </form>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="text-[9px] retro"
                    onClick={() => {
                      if (dirty && openTeamId && openTeamId !== team.id) {
                        setConfirmUse(team);
                        return;
                      }
                      onUse(team);
                    }}
                  >
                    USAR
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="text-[9px] retro"
                    onClick={() => {
                      setRenameName(team.name);
                      setRenameId(team.id);
                      setConfirmDeleteId(null);
                      setConfirmUse(null);
                    }}
                  >
                    RENOMEAR
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="text-[9px] retro"
                    onClick={() => {
                      setConfirmDeleteId(team.id);
                      setRenameId(null);
                      setConfirmUse(null);
                    }}
                  >
                    APAGAR
                  </Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {!loading && teams.length === 0 && (
        <p className="mt-2 text-[10px] retro text-muted-foreground">Nenhum time salvo ainda.</p>
      )}
    </section>
  );
}
