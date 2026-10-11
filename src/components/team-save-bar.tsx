"use client";

import { useState } from "react";
import { Button } from "@/components/ui/8bit/button";
import { TEAM_NAME_MAX } from "@/features/teams/types";
import { STATUS_LABEL, type TeamEditorStatus, canSave } from "@/features/teams/editor";

export type TeamSaveBarProps = {
  openName: string | null;
  status: TeamEditorStatus;
  count: number;
  busy: boolean;
  onSave: () => void;
  onCopy: () => void;
  onNew: () => void;
  onRename: (name: string) => Promise<string | null>;
  error: string | null;
};

export function TeamSaveBar({
  openName,
  status,
  count,
  busy,
  onSave,
  onCopy,
  onNew,
  onRename,
  error: actionError,
}: TeamSaveBarProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(openName ?? "");
  const [renameError, setRenameError] = useState<string | null>(null);
  const saveEnabled = (status === "unsaved" || status === "dirty") && canSave(count);
  const copyEnabled = canSave(count);
  const newEnabled = count > 0 || openName !== null;

  function startRename() {
    if (openName === null) return;
    setDraft(openName);
    setRenameError(null);
    setEditing(true);
  }

  async function commitRename() {
    const error = await onRename(draft);
    setRenameError(error);
    if (!error) setEditing(false);
  }

  return (
    <div className="flex shrink-0 flex-col gap-2 border-b-2 border-blue-600/20 px-3 py-2">
      {editing ? (
        <form
          className="flex gap-1"
          onSubmit={(event) => {
            event.preventDefault();
            void commitRename();
          }}
        >
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                setEditing(false);
                setRenameError(null);
                setDraft(openName ?? "");
              }
            }}
            maxLength={TEAM_NAME_MAX}
            aria-label="Novo nome do time"
            autoFocus
            className="h-8 min-w-0 flex-1 border-2 border-foreground bg-background px-2 text-[11px] retro"
          />
          <Button type="submit" size="sm" disabled={busy} className="text-[9px] retro">
            GRAVAR
          </Button>
        </form>
      ) : (
        <button
          type="button"
          onClick={startRename}
          disabled={openName === null}
          className="text-left text-[10px] retro text-blue-600 disabled:cursor-default dark:text-blue-400"
        >
          {openName ?? "SEM NOME"}
          {" • "}
          {STATUS_LABEL[status]}
        </button>
      )}
      {renameError ? <p className="text-[10px] retro text-destructive">{renameError}</p> : null}
      {actionError ? <p className="text-[10px] retro text-destructive">{actionError}</p> : null}
      {count === 0 ? (
        <p className="text-[10px] retro text-muted-foreground">Mínimo de 1 Pokémon para gravar.</p>
      ) : null}
      <div className="flex flex-wrap gap-1">
        <Button type="button" size="sm" variant="outline" disabled={!saveEnabled || busy} onClick={onSave} className="text-[9px] retro">
          SALVAR
        </Button>
        <Button type="button" size="sm" variant="outline" disabled={!copyEnabled || busy} onClick={onCopy} className="text-[9px] retro">
          SALVAR CÓPIA
        </Button>
        <Button type="button" size="sm" variant="outline" disabled={!newEnabled || busy} onClick={onNew} className="text-[9px] retro">
          NOVO
        </Button>
      </div>
    </div>
  );
}
