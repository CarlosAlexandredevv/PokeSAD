"use client";

import { useState, useTransition } from "react";
import { chooseTrainer } from "@/actions/trainer/choose";
import { Button } from "@/components/ui/8bit/button";
import { TrainerSprite } from "@/components/trainer-sprite";
import { TRAINERS, type TrainerId } from "@/features/trainers/trainers";
import { playRetroConfirmSound } from "@/features/audio/sound-effects";
import { Skeleton } from "@/components/ui/skeleton";

type TrainerPickerProps = {
  onChosen: () => void;
};

export function TrainerPicker({ onChosen }: TrainerPickerProps) {
  const [busyId, setBusyId] = useState<TrainerId | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function choose(id: TrainerId) {
    playRetroConfirmSound();
    setBusyId(id);
    setError(null);
    startTransition(async () => {
      try {
        const result = await chooseTrainer(id);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        onChosen();
      } catch {
        setError("Não foi possível salvar o treinador.");
      } finally {
        setBusyId(null);
      }
    });
  }

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-4">
      <p className="text-sm text-muted-foreground">
        Escolha seu treinador para começar.
      </p>
      {busyId ? <span className="sr-only">Salvando treinador</span> : null}
      <ul className="grid w-full grid-cols-2 gap-3 sm:grid-cols-3" aria-busy={busyId !== null}>
        {TRAINERS.map((trainer) => (
          <li key={trainer.id}>
            <Button
              type="button"
              variant="outline"
              disabled={busyId !== null}
              className="flex h-auto w-full flex-col items-center gap-2 py-3 cursor-pointer"
              onClick={() => void choose(trainer.id)}
            >
              <div className="size-16 flex items-center justify-center overflow-hidden">
                {busyId === trainer.id ? (
                  <Skeleton className="size-16" />
                ) : (
                  <TrainerSprite trainer={trainer} scale={0.75} />
                )}
              </div>
              <span className="text-xs retro">{busyId === trainer.id ? "SALVANDO" : trainer.name}</span>
            </Button>
          </li>
        ))}
      </ul>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
