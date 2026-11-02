"use client";

import { useModalFocus } from "@/hooks/use-modal-focus";
import { useState } from "react";
import { Button } from "@/components/ui/8bit/button";
import { TEAM_NAME_MAX } from "@/features/teams/types";

export type TeamNameDialogProps = {
  open: boolean;
  title: string;
  busy: boolean;
  error: string | null;
  onConfirm: (name: string) => void;
  onCancel: () => void;
};

export function TeamNameDialog({
  open,
  title,
  busy,
  error,
  onConfirm,
  onCancel,
}: TeamNameDialogProps) {
  const modalRef = useModalFocus<HTMLFormElement>(open, () => { if (!busy) onCancel(); });
  const [name, setName] = useState("");
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm animate-in fade-in">
      <form
        ref={modalRef}
        aria-modal="true"
        role="dialog"
        aria-label={title}
        className="w-full max-w-sm border-4 border-foreground bg-card p-4"
        onSubmit={(event) => {
          event.preventDefault();
          onConfirm(name);
        }}
      >
        <h2 className="mb-3 text-xs retro">{title}</h2>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={TEAM_NAME_MAX}
          aria-label="Nome do time"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "team-name-error" : undefined}
          className="h-8 w-full border-2 border-foreground bg-background px-2 text-[0.6875rem] retro"
        />
        {error ? <p id="team-name-error" role="alert" className="mt-2 text-[0.625rem] retro text-destructive">{error}</p> : null}
        <div className="mt-3 flex gap-2">
          <Button type="submit" size="sm" disabled={busy} className="text-[0.5625rem] retro">
            GRAVAR
          </Button>
          <Button type="button" size="sm" variant="outline" disabled={busy} className="text-[0.5625rem] retro" onClick={onCancel}>
            CANCELAR
          </Button>
        </div>
      </form>
    </div>
  );
}
