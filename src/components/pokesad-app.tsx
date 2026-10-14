"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { DancingPokemon } from "@/components/dancing-pokemon";
import { GoogleSignIn } from "@/components/google-sign-in";
import { TrainerPicker } from "@/components/trainer-picker";
import { TeamBuilderArena } from "@/components/team-builder-arena";
import { PokemonSearchModal } from "@/components/pokemon-search-modal";
import { RecommendationView } from "@/components/recommendation-view";
import { getBox } from "@/actions/box/get";
import { toggleBoxPokemon } from "@/actions/box/toggle";
import { ArenaSkeleton } from "@/components/loading-skeletons";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/8bit/card";
import { Badge } from "@/components/ui/8bit/badge";
import { authClient } from "@/lib/auth-client";
import { getTrainer } from "@/features/trainers/trainers";
import { type Pokemon, getPokemonById } from "@/features/pokemon/pool";
import type { OpenTeam, SavedTeam } from "@/features/teams/types";

type BattleSetup = {
  team: Pokemon[];
  opponent: Pokemon[];
  mode: "complement" | "opponent";
};

export function PokeSadApp() {
  const { data: session, isPending, refetch } = authClient.useSession();
  const [activeStep, setActiveStep] = useState<"arena" | "decision">("arena");
  const [openTeam, setOpenTeam] = useState<OpenTeam | null>(null);
  const [appliedAllyKey, setAppliedAllyKey] = useState(0);
  const [boxIds, setBoxIds] = useState<number[]>([]);
  const [boxOpen, setBoxOpen] = useState(false);
  const [battleSetup, setBattleSetup] = useState<BattleSetup>(() => {
    const pika = getPokemonById(25);
    const charizard = getPokemonById(6);
    return {
      team: pika ? [pika] : [],
      opponent: charizard ? [charizard] : [],
      mode: "opponent",
    };
  });

  useEffect(() => {
    if (!session?.user) return;
    let cancelled = false;
    void getBox().then((result) => {
      if (!cancelled && result.ok) setBoxIds(result.pokemonIds);
    });
    return () => {
      cancelled = true;
    };
  }, [session?.user?.id]);

  async function toggleOwned(id: number) {
    const result = await toggleBoxPokemon(id);
    if (result.ok) setBoxIds(result.pokemonIds);
  }

  function applySavedTeam(team: SavedTeam, pokemon: Pokemon[]) {
    setBattleSetup((prev) => ({ ...prev, team: pokemon }));
    setOpenTeam({
      id: team.id,
      name: team.name,
      savedIds: pokemon.map((poke) => poke.id),
    });
    setAppliedAllyKey((key) => key + 1);
  }

  if (isPending) {
    return <ArenaSkeleton />;
  }

  // Not logged in -> Show Retro Login Screen
  if (!session) {
    return (
      <div className="relative z-10 flex h-full w-full flex-col items-center justify-center overflow-y-auto p-2">
        <div className="mb-2 sm:mb-3">
          <DancingPokemon />
        </div>

        <Card className="w-full max-w-md shadow-2xl backdrop-blur-[2px]">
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
          PRESS START • TODAS AS GERAÇÕES
        </p>
      </div>
    );
  }

  // Logged in but needs to pick a trainer avatar
  const trainerId = session.user.trainer;
  const trainer = trainerId ? getTrainer(trainerId) : undefined;

  if (!trainerId || !trainer) {
    return (
      <div className="relative z-10 flex h-full w-full items-center justify-center overflow-y-auto p-2 sm:p-4">
        <Card className="w-full max-w-lg shadow-2xl">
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

  // Step 2: Recommendation & Decision Analysis View
  const boxModal = (
    <PokemonSearchModal
      isOpen={boxOpen}
      onClose={() => setBoxOpen(false)}
      onSelect={(pokemon) => void toggleOwned(pokemon.id)}
      title="MINHA BOX"
      markedIds={boxIds}
      closeOnSelect={false}
      countLabel={String(boxIds.length)}
      hint="Clique para marcar ou desmarcar. A box grava na hora."
    />
  );

  if (activeStep === "decision") {
    return (
      <div className="relative z-10 h-full min-h-0 w-full overflow-y-auto">
        <RecommendationView
          allyTeam={battleSetup.team}
          opponentTeam={battleSetup.opponent}
          initialMode={battleSetup.mode}
          onBack={() => setActiveStep("arena")}
          boxIds={boxIds}
          onOpenBox={() => setBoxOpen(true)}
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
        />
        {boxModal}
      </div>
    );
  }

  // Step 1: Split Battle Team Builder Arena
  return (
    <div className="relative z-10 flex min-h-0 w-full flex-col">
      <TeamBuilderArena
        userName={session.user.name}
        trainer={trainer}
        initialAllyTeam={battleSetup.team}
        initialOpponentTeam={battleSetup.opponent}
        initialMode={battleSetup.mode}
        openTeam={openTeam}
        appliedAllyKey={appliedAllyKey}
        onOpenTeamChange={setOpenTeam}
        onApplyTeam={applySavedTeam}
        onAdvanceToDecision={(data) => {
          setBattleSetup(data);
          setActiveStep("decision");
        }}
        onSignOut={() => void authClient.signOut()}
        boxCount={boxIds.length}
        onOpenBox={() => setBoxOpen(true)}
      />
      {boxModal}
    </div>
  );
}
