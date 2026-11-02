"use client";

import { useState } from "react";
import Image from "@/components/accessible-image";
import { Button } from "@/components/ui/8bit/button";
import { authClient } from "@/lib/auth-client";

export function GoogleSignIn() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <Button
        type="button"
        disabled={busy}
        className="h-auto min-h-11 w-full max-w-xs whitespace-normal py-5 text-xs flex items-center justify-center gap-3 cursor-pointer"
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
          className="size-6 pixelated"
        />
        {busy ? "Entrando..." : "Entrar com Google"}
      </Button>
      {error ? <p className="text-xs text-destructive text-center">{error}</p> : null}
    </div>
  );
}
