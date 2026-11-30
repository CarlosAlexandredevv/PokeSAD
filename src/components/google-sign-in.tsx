"use client";

import { useState } from "react";
import Image from "@/components/accessible-image";
import { Button } from "@/components/ui/8bit/button";
import { authClient } from "@/lib/auth-client";

export async function startGoogleSignIn(): Promise<string | null> {
  const result = await authClient.signIn.social({
    provider: "google",
    callbackURL: `${window.location.pathname}${window.location.search}`,
  });
  return result.error ? "Não foi possível entrar com o Google." : null;
}

export function GoogleSignIn() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <Button
        type="button"
        v3Tone="gold"
        size="lg"
        cursor
        disabled={busy}
        className="w-full py-3.5 text-[0.9375rem] sm:text-[1rem]"
        onClick={() => {
          setBusy(true);
          setError(null);
          void startGoogleSignIn().then((message) => {
            if (message) {
              setError(message);
              setBusy(false);
            }
          });
        }}
      >
        <span className="inline-flex size-6 shrink-0 items-center justify-center border-2 border-v3-ink bg-v3-ink p-0.5">
          <Image
            src="/google-8bit.svg"
            alt=""
            width={16}
            height={16}
            aria-hidden
            className="pixelated size-4"
          />
        </span>
        <span>{busy ? "ENTRANDO..." : "ENTRAR COM GOOGLE"}</span>
      </Button>

      {error ? (
        <p role="alert" className="v3-caption text-center font-semibold text-v3-red">
          {error}
        </p>
      ) : null}
    </div>
  );
}
