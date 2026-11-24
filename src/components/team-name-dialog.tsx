"use client";

import { useModalFocus } from "@/hooks/use-modal-focus";
import { useState } from "react";
import { Button } from "@/components/ui/8bit/button";
import { TEAM_NAME_MAX } from "@/features/teams/types";

export type TeamNameDialogProps = {
  open: boolean;
  title: string;
  initialName?: string;
  busy: boolean;
  error: string | null;
  onConfirm: (name: string) => void;
  onCancel: () => void;
};

export function TeamNameDialog({
  open,
  title,
  initialName = "",
  busy,
  error,
  onConfirm,
  onCancel,
}: TeamNameDialogProps) {
  const modalRef = useModalFocus<HTMLFormElement>(open, () => {
    if (!busy) onCancel();
  });
  const [name, setName] = useState(initialName);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-v3-ink/80 p-4">
      <form
        ref={modalRef}
        aria-modal="true"
        role="dialog"
        aria-label={title}
        data-slot="v3-panel"
        className="max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-none border-4 border-v3-ink bg-v3-cream p-5 text-v3-ink v3-bevel-cream"
        onSubmit={(event) => {
          event.preventDefault();
          onConfirm(name);
        }}
      >
        <h2 className="v3-title-panel mb-3 text-[1rem] text-v3-ink">{title}</h2>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={TEAM_NAME_MAX}
          aria-label="Nome do time"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "team-name-error" : undefined}
          placeholder="Ex: Time Kanto"
          className="v3-font-mono min-h-10 w-full rounded-none border-2 border-v3-ink bg-white px-3 py-1.5 text-[0.875rem] text-v3-ink"
        />
        {error ? (
          <p id="team-name-error" role="alert" className="v3-caption mt-2 font-semibold text-v3-red">
            {error}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="submit" v3Tone="gold" size="sm" disabled={busy}>
            GRAVAR
          </Button>
          <Button type="button" v3Tone="cream" size="sm" disabled={busy} onClick={onCancel}>
            CANCELAR
          </Button>
        </div>
      </form>
    </div>
  );
}
