"use client";

import { useState } from "react";
import Image from "@/components/accessible-image";
import { Button } from "@/components/ui/8bit/button";
import { authClient } from "@/lib/auth-client";

export function GoogleSignIn() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <div className="flex w-full flex-col items-start gap-4">
      <Button
        type="button"
        disabled={busy}
        className="flex h-auto min-h-11 w-full max-w-xs cursor-pointer items-center justify-center gap-3 py-5 text-xs whitespace-normal"
        onClick={() => {
          setBusy(true);
          setError(null);
          void authClient.signIn
            .social({
              provider: "google",
              callbackURL: `${window.location.pathname}${window.location.search}`,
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
          className="pixelated size-6"
        />
        {busy ? "Entrando..." : "Entrar com Google"}
      </Button>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
