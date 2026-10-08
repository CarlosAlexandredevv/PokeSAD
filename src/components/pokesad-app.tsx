"use client";

import Image from "next/image";
import { DancingPokemon } from "@/components/dancing-pokemon";
import { GoogleSignIn } from "@/components/google-sign-in";
import { TrainerPicker } from "@/components/trainer-picker";
import { TeamBuilderArena } from "@/components/team-builder-arena";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/8bit/card";
import { Badge } from "@/components/ui/8bit/badge";
import { authClient } from "@/lib/auth-client";
import { getTrainer } from "@/lib/trainers";

export function PokeSadApp() {
  const { data: session, isPending, refetch } = authClient.useSession();

  if (isPending) {
    return (
      <div className="flex flex-col items-center justify-center p-12">
        <p className="text-xs retro text-muted-foreground animate-pulse">
          Carregando dados do treinador…
        </p>
      </div>
    );
  }

  // Not logged in -> Show Retro Login Screen
  if (!session) {
    return (
      <div className="relative z-10 w-full max-w-md flex flex-col items-center">
        <div className="mb-2 sm:mb-3">
          <DancingPokemon />
        </div>

        <Card className="w-full shadow-2xl backdrop-blur-[2px]">
          <CardHeader className="flex flex-col items-center gap-2.5 text-center pt-6 pb-2 sm:pt-8 sm:pb-3 px-4">
            <div className="flex items-center gap-2">
              <Image
                src="/pokeball-pixel.svg"
                alt="PokeSAD Icon"
                width={20}
                height={20}
                className="pixelated size-4 sm:size-5"
              />
              <Badge variant="outline" className="text-[9px] sm:text-[10px] tracking-widest uppercase py-0.5">
                PETPROJECT • SAD
              </Badge>
            </div>
            <CardTitle className="text-lg sm:text-2xl tracking-wider text-foreground">
              PokeSAD
            </CardTitle>
            <CardDescription className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed max-w-xs">
              Sistema de Apoio à Decisão para montagem e recomendação de times Pokémon.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-5 pt-3 pb-6 sm:pt-4 sm:pb-8 px-4">
            <GoogleSignIn />
          </CardContent>
        </Card>

        <p className="text-center text-[9px] sm:text-[10px] text-muted-foreground/70 retro mt-5 tracking-wide">
          PRESS START • GERAÇÕES 1 A 3
        </p>
      </div>
    );
  }

  // Logged in but needs to pick a trainer avatar
  const trainerId = session.user.trainer;
  const trainer = trainerId ? getTrainer(trainerId) : undefined;

  if (!trainerId || !trainer) {
    return (
      <div className="relative z-10 w-full max-w-lg flex flex-col items-center p-4">
        <Card className="w-full shadow-2xl">
          <CardHeader className="text-center flex flex-col items-center gap-2 pb-2">
            <Badge variant="outline" className="text-[9px] retro uppercase">
              CRIAR PERFIL
            </Badge>
            <CardTitle className="text-base sm:text-xl retro">
              ESCOLHA SEU TREINADOR
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 flex flex-col items-center">
            <TrainerPicker onChosen={() => void refetch()} />
          </CardContent>
        </Card>
      </div>
    );
  }

  // Logged in with Trainer -> Split Battle Team Builder Arena!
  return (
    <div className="relative z-10 w-full py-4">
      <TeamBuilderArena
        userName={session.user.name}
        trainer={trainer}
        onAdvanceToDecision={(data) => {
          setBattleSetup(data);
        }}
        onSignOut={() => void authClient.signOut()}
      />
    </div>
  );
}
