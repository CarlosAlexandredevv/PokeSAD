"use client";

import { useState } from "react";
import Image from "next/image";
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
    return <p className="text-xs retro text-muted-foreground animate-pulse">Carregando sessão…</p>;
  }

  if (session) {
    const trainerId = session.user.trainer;
    const trainer = trainerId ? getTrainer(trainerId) : undefined;

    if (!trainerId || !trainer) {
      return <TrainerPicker onChosen={() => void refetch()} />;
    }

    return (
      <div className="flex flex-col items-center gap-4 w-full">
        <TrainerSprite trainer={trainer} />
        <div className="text-center space-y-1">
          <p className="text-sm font-medium">
            Olá, <span className="text-primary font-bold">{session.user.name}</span>
          </p>
          <p className="text-xs text-muted-foreground retro">
            Treinador {trainer.name}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="mt-2"
          onClick={() => void authClient.signOut()}
        >
          Sair
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <Button
        type="button"
        disabled={busy}
        className="w-full max-w-xs py-5 text-xs flex items-center justify-center gap-3 cursor-pointer"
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
        <Image
          src="/google-8bit.svg"
          alt="Google logo"
          width={24}
          height={24}
          aria-hidden
          className="size-6 pixelated"
        />
        {busy ? "Entrando..." : "Entrar com Google"}
      </Button>
      {error ? <p className="text-xs text-destructive text-center">{error}</p> : null}
    </div>
  );
}
