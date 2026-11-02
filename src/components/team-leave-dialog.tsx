"use client";

import { useModalFocus } from "@/hooks/use-modal-focus";
import { Button } from "@/components/ui/8bit/button";
import {
  type LeaveChoice,
  type LeaveIntent,
  leaveActionLabel,
} from "@/features/teams/editor";

export type TeamLeaveDialogProps = {
  open: boolean;
  intent: LeaveIntent;
  targetTeamName?: string;
  choices: readonly LeaveChoice[];
  busy: boolean;
  error: string | null;
  onChoice: (choice: LeaveChoice) => void;
};

export function TeamLeaveDialog({
  open,
  intent,
  targetTeamName,
  choices,
  busy,
  error,
  onChoice,
}: TeamLeaveDialogProps) {
  const modalRef = useModalFocus<HTMLElement>(open && choices.length > 0, () => { if (!busy && choices.includes("cancel")) onChoice("cancel"); });
  if (!open || choices.length === 0) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm animate-in fade-in">
      <section
        ref={modalRef}
        aria-modal="true"
        role="dialog"
        aria-label="Alterações não gravadas"
        className="w-full max-w-sm border-4 border-foreground bg-card p-4 shadow-2xl"
      >
        <h2 className="mb-2 text-xs retro font-bold text-foreground">
          ALTERAÇÕES NÃO GRAVADAS
        </h2>
        <p className="mb-3 text-[0.625rem] retro text-muted-foreground leading-relaxed">
          {intent === "open"
            ? targetTeamName
              ? `Você possui Pokémon não salvos na arena. Deseja salvar o time atual antes de carregar "${targetTeamName}", ou descartar e abrir direto?`
              : "Você possui Pokémon não salvos na arena. O que deseja fazer antes de carregar o time selecionado?"
            : "Você possui Pokémon não salvos na arena. Deseja salvar o time atual antes de começar um novo?"}
        </p>
        {error ? <p role="alert" className="mb-2 text-[0.625rem] retro text-destructive">{error}</p> : null}
        <div className="flex flex-col gap-2">
          {choices.map((choice) => (
            <Button
              key={choice}
              type="button"
              size="sm"
              variant={choice === "cancel" ? "outline" : choice === "discard-and-continue" ? "secondary" : "default"}
              disabled={busy}
              className="text-[0.5625rem] retro h-8 w-full justify-center"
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
