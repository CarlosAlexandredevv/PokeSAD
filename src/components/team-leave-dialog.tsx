"use client";

import { Button } from "@/components/ui/8bit/button";
import {
  type LeaveChoice,
  type LeaveIntent,
  leaveActionLabel,
} from "@/features/teams/editor";

export type TeamLeaveDialogProps = {
  open: boolean;
  intent: LeaveIntent;
  choices: readonly LeaveChoice[];
  busy: boolean;
  error: string | null;
  onChoice: (choice: LeaveChoice) => void;
};

export function TeamLeaveDialog({
  open,
  intent,
  choices,
  busy,
  error,
  onChoice,
}: TeamLeaveDialogProps) {
  if (!open || choices.length === 0) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-background/80 p-4">
      <section role="dialog" aria-label="Alterações não gravadas" className="w-full max-w-sm border-4 border-foreground bg-card p-4">
        <h2 className="mb-3 text-xs retro">ALTERAÇÕES NÃO GRAVADAS</h2>
        {error ? <p className="mb-2 text-[10px] retro text-destructive">{error}</p> : null}
        <div className="flex flex-wrap gap-2">
          {choices.map((choice) => (
            <Button
              key={choice}
              type="button"
              size="sm"
              variant={choice === "cancel" ? "outline" : "default"}
              disabled={busy}
              className="text-[9px] retro"
              onClick={() => onChoice(choice)}
            >
              {leaveActionLabel(choice, intent)}
            </Button>
          ))}
        </div>
      </section>
    </div>
  );
}
