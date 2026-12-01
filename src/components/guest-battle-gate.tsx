"use client";

import { GoogleSignIn } from "@/components/google-sign-in";
import { Button } from "@/components/ui/8bit/button";
import { V3Panel } from "@/components/ui/8bit/v3-panel";

export function GuestBattleGate({ onBack }: { onBack: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 p-3 sm:p-4">
      <V3Panel tone="night" headerTitle="Batalha online" headerTone="red">
        <div className="flex flex-col gap-4 p-4 sm:p-5">
          <p className="v3-body text-[0.9375rem] text-v3-cream">
            O duelo liga dois treinadores neste servidor. Por isso a sala pede uma conta Google. O time da arena continua aqui quando você voltar.
          </p>
          <ul className="flex flex-col gap-2">
            {[
              "O saguão mostra quem está disponível.",
              "O treino contra mestres também fica na conta.",
              "Como convidado, a arena e o ranking continuam liberados.",
            ].map((item) => (
              <li
                key={item}
                className="v3-caption border-2 border-v3-cream/20 bg-v3-night px-3 py-2 text-v3-cream"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>
      </V3Panel>

      <V3Panel tone="cream" className="flex flex-col items-stretch gap-3 p-4 sm:p-5">
        <p className="v3-font-pixel text-center text-[0.875rem] font-bold tracking-[0.08em] text-v3-ink uppercase">
          Entrar para duelar
        </p>
        <GoogleSignIn />
        <Button type="button" v3Tone="night" size="lg" className="min-h-11 w-full" onClick={onBack}>
          Voltar à arena
        </Button>
      </V3Panel>
    </div>
  );
}
