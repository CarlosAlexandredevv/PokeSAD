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
        variant="outline"
        disabled={busy}
        className="flex h-auto min-h-12 w-full cursor-pointer items-center justify-center gap-3 bg-[#FFC93C] py-4 text-xs font-bold text-[#1A1F36] shadow-[0_4px_0_#1A1F36] hover:bg-[#ffd45e] whitespace-normal dark:bg-[#FFC93C] dark:text-[#1A1F36] dark:hover:bg-[#ffd45e]"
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
        <span className="inline-flex size-7 shrink-0 items-center justify-center border-2 border-[#1A1F36] bg-[#1A1F36] p-1">
          <Image
            src="/google-8bit.svg"
            alt="Google logo"
            width={20}
            height={20}
            aria-hidden
            className="pixelated size-4"
          />
        </span>
        <span>{busy ? "Entrando..." : "Entrar com Google"}</span>
      </Button>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
