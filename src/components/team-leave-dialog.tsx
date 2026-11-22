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
  const modalRef = useModalFocus<HTMLElement>(open && choices.length > 0, () => {
    if (!busy && choices.includes("cancel")) onChoice("cancel");
  });
  if (!open || choices.length === 0) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-v3-ink/80 p-4">
      <section
        ref={modalRef}
        aria-modal="true"
        role="dialog"
        aria-label="Alterações não gravadas"
        data-slot="v3-panel"
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-none border-4 border-v3-ink bg-v3-cream p-5 text-v3-ink v3-bevel-cream"
      >
        <h2 className="v3-title-panel mb-2 text-[1rem] text-v3-ink">
          ALTERAÇÕES NÃO GRAVADAS
        </h2>
        <p className="v3-body mb-4 text-[0.875rem] leading-relaxed text-v3-ink-2">
          {intent === "open"
            ? targetTeamName
              ? `Você possui Pokémon não salvos na arena. Deseja salvar o time atual antes de carregar "${targetTeamName}", ou descartar e abrir direto?`
              : "Você possui Pokémon não salvos na arena. O que deseja fazer antes de carregar o time selecionado?"
            : "Você possui Pokémon não salvos na arena. Deseja salvar o time atual antes de começar um novo?"}
        </p>
        {error ? (
          <p role="alert" className="v3-caption mb-3 font-semibold text-v3-red">
            {error}
          </p>
        ) : null}
        <div className="flex flex-col gap-2">
          {choices.map((choice) => (
            <Button
              key={choice}
              type="button"
              size="sm"
              v3Tone={
                choice === "cancel"
                  ? "cream"
                  : choice === "discard-and-continue"
                    ? "red"
                    : "gold"
              }
              disabled={busy}
              className="w-full justify-center"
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
