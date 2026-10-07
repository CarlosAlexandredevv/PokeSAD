"use client";

import { useState } from "react";
import { Button } from "@/components/ui/8bit/button";
import { TrainerPicker } from "@/components/trainer-picker";
import { TrainerSprite } from "@/components/trainer-sprite";
import { authClient } from "@/lib/auth-client";
import { getTrainer } from "@/lib/trainers";

export function GoogleSignIn() {
  const { data: session, isPending, refetch } = authClient.useSession();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (isPending) {
    return <p className="text-sm text-muted-foreground">Carregando sessão…</p>;
  }

  if (session) {
    const trainerId = session.user.trainer;
    const trainer = trainerId ? getTrainer(trainerId) : undefined;

    if (!trainerId || !trainer) {
      return <TrainerPicker onChosen={() => void refetch()} />;
    }

    return (
      <div className="flex flex-col items-center gap-4">
        <TrainerSprite trainer={trainer} />
        <p className="text-sm">
          Olá, <span className="font-medium">{session.user.name}</span>
          <br />
          <span className="text-muted-foreground">Treinador {trainer.name}</span>
        </p>
        <Button type="button" onClick={() => void authClient.signOut()}>
          Sair
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <Button
        type="button"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          setError(null);
          void authClient.signIn
            .social({
              provider: "google",
              callbackURL: "/",
            })
            .then((result) => {
              if (result.error) {
                setError("Não foi possível entrar com o Google.");
                setBusy(false);
              }
            });
        }}
      >
        <img
          src="/google-8bit.svg"
          alt=""
          aria-hidden
          className="size-6 [image-rendering:pixelated]"
        />
        Entrar com Google
      </Button>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
