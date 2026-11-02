"use client";

import { useEffect, useRef, useState } from "react";
import Image from "@/components/accessible-image";
import { Button } from "@/components/ui/8bit/button";
import type { SavedTeam } from "@/features/teams/types";
import { getPokemonById } from "@/features/pokemon/pool";
import { SavedTeamsListSkeleton } from "@/components/loading-skeletons";

export type SavedTeamsDrawerProps = {
  open: boolean;
  teams: SavedTeam[];
  loading: boolean;
  openTeamId: string | null;
  error: string | null;
  busy: boolean;
  onClose: () => void;
  onOpen: (team: SavedTeam) => void;
  onDelete: (id: string) => Promise<string | null>;
};

export function SavedTeamsDrawer({
  open,
  teams,
  loading,
  openTeamId,
  error,
  busy,
  onClose,
  onOpen,
  onDelete,
}: SavedTeamsDrawerProps) {
  const panelRef = useRef<HTMLElement>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    panelRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-background/80" onClick={onClose}>
      <section
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Times salvos"
        tabIndex={-1}
        className="h-full w-full overflow-y-auto border-4 border-foreground bg-card p-3 outline-none lg:w-[360px]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-[0.6875rem] retro">TIMES</h2>
          <Button type="button" size="sm" variant="outline" onClick={onClose} className="text-[0.5625rem] retro">
            FECHAR
          </Button>
        </div>
        {error ? <p className="mb-2 text-[0.625rem] retro text-destructive">{error}</p> : null}
        {loading ? <SavedTeamsListSkeleton /> : null}
        <ul className={`flex flex-col gap-2 ${loading ? "hidden" : ""}`}>
          {teams.map((team) => {
            const sprites = team.pokemonIds.flatMap((id) => {
              const pokemon = getPokemonById(id);
              return pokemon ? [pokemon] : [];
            });
            return (
              <li key={team.id} className="border-2 border-foreground/40 p-2">
                <p className="truncate text-[0.6875rem] retro">
                  {team.name}
                  {team.id === openTeamId ? " • ABERTO" : ""}
                </p>
                <p className="text-[0.5625rem] retro text-muted-foreground">{sprites.length}/6</p>
                <div className="mt-1 flex gap-1">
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
                {confirmDeleteId === team.id ? (
                  <div className="mt-2 flex gap-1">
                    <Button
                      type="button"
                      size="sm"
                      disabled={busy}
                      className="text-[0.5625rem] retro"
                      onClick={() => {
                        void (async () => {
                          const failure = await onDelete(team.id);
                          setDeleteError(failure);
                          if (!failure) setConfirmDeleteId(null);
                        })();
                      }}
                    >
                      APAGAR
                    </Button>
                    <Button type="button" size="sm" variant="outline" className="text-[0.5625rem] retro" onClick={() => setConfirmDeleteId(null)}>
                      CANCELAR
                    </Button>
                  </div>
                ) : (
                  <div className="mt-2 flex gap-1">
                    <Button type="button" size="sm" variant="outline" className="text-[0.5625rem] retro" onClick={() => onOpen(team)}>
                      ABRIR
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="text-[0.5625rem] retro"
                      onClick={() => {
                        setDeleteError(null);
                        setConfirmDeleteId(team.id);
                      }}
                    >
                      APAGAR
                    </Button>
                  </div>
                )}
                {confirmDeleteId === team.id && deleteError ? (
                  <p className="mt-2 text-[0.625rem] retro text-destructive">{deleteError}</p>
                ) : null}
              </li>
            );
          })}
        </ul>
        {!loading && teams.length === 0 ? (
          <p className="mt-2 text-[0.625rem] retro text-muted-foreground">Nenhum time salvo ainda.</p>
        ) : null}
      </section>
    </div>
  );
}
