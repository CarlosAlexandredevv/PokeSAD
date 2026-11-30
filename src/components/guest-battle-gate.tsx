"use client";

import { GoogleSignIn } from "@/components/google-sign-in";
import { Button } from "@/components/ui/8bit/button";
import { V3Panel } from "@/components/ui/8bit/v3-panel";

export function GuestBattleGate({ onBack }: { onBack: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 p-4">
      <V3Panel tone="cream" className="flex flex-col items-center gap-4 p-6 text-center">
        <p className="v3-font-pixel text-[0.875rem] font-bold uppercase text-v3-ink">
          A batalha online pede uma conta Google.
        </p>
        <GoogleSignIn />
        <Button type="button" v3Tone="blue" size="lg" className="w-full" onClick={onBack}>
          VOLTAR À ARENA
        </Button>
      </V3Panel>
    </div>
  );
}