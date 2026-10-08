"use client";

import { useState } from "react";
import Image from "next/image";
import { DancingPokemon } from "@/components/dancing-pokemon";
import { GoogleSignIn } from "@/components/google-sign-in";
import { TrainerPicker } from "@/components/trainer-picker";
import { TeamBuilderArena } from "@/components/team-builder-arena";
import { RecommendationView } from "@/components/recommendation-view";
import { RetroBattleArena } from "@/components/retro-battle-arena";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/8bit/card";
import { Badge } from "@/components/ui/8bit/badge";
import { authClient } from "@/lib/auth-client";
import { getTrainer } from "@/lib/trainers";
import { type Pokemon, getPokemonById } from "@/lib/pokemon-pool";

type BattleSetup = {
  team: Pokemon[];
  opponent: Pokemon[];
  mode: "complement" | "opponent";
};

export function PokeSadApp() {
  const { data: session, isPending, refetch } = authClient.useSession();
  const [activeStep, setActiveStep] = useState<"arena" | "decision" | "battle">("arena");
  const [battleSetup, setBattleSetup] = useState<BattleSetup>(() => {
    const pika = getPokemonById(25);
    const charizard = getPokemonById(6);
    return {
      team: pika ? [pika] : [],
      opponent: charizard ? [charizard] : [],
      mode: "opponent",
    };
  });
  const [battleCustomTeam, setBattleCustomTeam] = useState<Pokemon[] | null>(null);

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
      <div className="relative z-10 w-full max-w-md flex flex-col items-center p-2 sm:p-0">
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
      <div className="relative z-10 w-full max-w-lg flex flex-col items-center p-2 sm:p-4">
        <Card className="w-full shadow-2xl">
          <CardHeader className="text-center flex flex-col items-center gap-2 pb-2">
            <Badge variant="outline" className="text-[9px] retro uppercase">
              CRIAR PERFIL
            </Badge>
            <CardTitle className="text-base sm:text-xl retro">
              ESCOLHA SEU TREINADOR
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 sm:p-4 flex flex-col items-center">
            <TrainerPicker onChosen={() => void refetch()} />
          </CardContent>
        </Card>
      </div>
    );
  }

  // Step 3: Retro Battle Gameplay Arena
  if (activeStep === "battle") {
    const finalAllyTeam = battleCustomTeam && battleCustomTeam.length > 0 ? battleCustomTeam : battleSetup.team;
    // Fallback opponent if empty in complement mode
    const fallbackOpponents = [getPokemonById(6)!, getPokemonById(9)!, getPokemonById(3)!].filter(Boolean);
    const finalOpponentTeam = battleSetup.opponent.length > 0 ? battleSetup.opponent : fallbackOpponents;

    return (
      <div className="relative z-10 w-full py-2 sm:py-4">
        <RetroBattleArena
          allyTeam={finalAllyTeam.length > 0 ? finalAllyTeam : [getPokemonById(25)!]}
          opponentTeam={finalOpponentTeam}
          onBack={() => setActiveStep("decision")}
        />
      </div>
    );
  }

  // Step 2: Recommendation & Decision Analysis View
  if (activeStep === "decision") {
    return (
      <div className="relative z-10 w-full py-2 sm:py-4">
        <RecommendationView
          allyTeam={battleSetup.team}
          opponentTeam={battleSetup.opponent}
          initialMode={battleSetup.mode}
          onBack={() => setActiveStep("arena")}
          onAddPokemonToAlly={(chosen) => {
            setBattleSetup((prev) => {
              if (prev.team.length >= 6 || prev.team.some((p) => p.id === chosen.id)) {
                return prev;
              }
              return {
                ...prev,
                team: [...prev.team, chosen],
              };
            });
          }}
          onStartBattle={(battleSquad) => {
            setBattleCustomTeam(battleSquad);
            setActiveStep("battle");
          }}
        />
      </div>
    );
  }

  // Step 1: Split Battle Team Builder Arena
  return (
    <div className="relative z-10 w-full py-2 sm:py-4">
      <TeamBuilderArena
        userName={session.user.name}
        trainer={trainer}
        initialAllyTeam={battleSetup.team}
        initialOpponentTeam={battleSetup.opponent}
        initialMode={battleSetup.mode}
        onAdvanceToDecision={(data) => {
          setBattleSetup(data);
          setActiveStep("decision");
        }}
        onSignOut={() => void authClient.signOut()}
      />
    </div>
  );
}

