"use client";

import { startTransition, useEffect, useOptimistic, useRef, useState } from "react";
import { useModalFocus } from "@/hooks/use-modal-focus";
import Image from "@/components/accessible-image";
import { DancingPokemon } from "@/components/dancing-pokemon";
import { GoogleSignIn } from "@/components/google-sign-in";
import { TrainerPicker } from "@/components/trainer-picker";
import { TeamBuilderArena } from "@/components/team-builder-arena";
import { BoxPc } from "@/components/box-pc";
import { RecommendationView } from "@/components/recommendation-view";
import { MobilePokeSadApp } from "@/components/mobile/mobile-pokesad-app";
import { getBox } from "@/actions/box/get";
import { toggleBoxPokemon } from "@/actions/box/toggle";
import { ArenaSkeleton } from "@/components/loading-skeletons";
import { Card, CardHeader, CardDescription, CardContent } from "@/components/ui/8bit/card";
import { Badge } from "@/components/ui/8bit/badge";
import { authClient } from "@/lib/auth-client";
import { getTrainer, type TrainerId } from "@/features/trainers/trainers";
import { type Pokemon, getPokemonById } from "@/features/pokemon/pool";
import type { RegionId } from "@/features/pokemon/generations";
import { parseShare, serializeShare, type ShareSliders } from "@/features/share/link";
import { useToast } from "@/components/ui/retro-toast";
import type { OpenTeam, SavedTeam } from "@/features/teams/types";

type BattleSetup = {
  team: Pokemon[];
  opponent: Pokemon[];
  mode: "complement" | "opponent";
};

function knownPokemon(id: number) {
  return getPokemonById(id) !== undefined;
}

function pokemonFromIds(ids: readonly number[]): Pokemon[] {
  return ids.flatMap((id) => {
    const pokemon = getPokemonById(id);
    return pokemon ? [pokemon] : [];
  });
}

function analysisQuery(setup: BattleSetup, sliders: ShareSliders, regions: readonly RegionId[]) {
  return serializeShare({
    mode: setup.mode,
    teamIds: setup.team.map((pokemon) => pokemon.id),
    opponentIds: setup.opponent.map((pokemon) => pokemon.id),
    sliders,
    regions,
  });
}

export function PokeSadApp({ shareQuery }: { shareQuery: string }) {
  const { data: session, isPending, refetch } = authClient.useSession();
  const toast = useToast();
  const [shared] = useState(() => parseShare(shareQuery, knownPokemon));
  const [activeStep, setActiveStep] = useState<"arena" | "decision">(
    shared.present ? "decision" : "arena",
  );
  const [openTeam, setOpenTeam] = useState<OpenTeam | null>(null);
  const [appliedAllyKey, setAppliedAllyKey] = useState(0);
  const [boxIds, setBoxIds] = useState<number[]>([]);
  const [visibleBoxIds, toggleOptimisticBox] = useOptimistic(
    boxIds,
    (current: number[], id: number) =>
      current.includes(id) ? current.filter((owned) => owned !== id) : [...current, id],
  );
  const boxWrite = useRef(Promise.resolve());
  const [boxOpen, setBoxOpen] = useState(false);
  const [trainerModalOpen, setTrainerModalOpen] = useState(false);
  const trainerDialogRef = useModalFocus<HTMLDivElement>(trainerModalOpen, () => setTrainerModalOpen(false));
  const [sliders, setSliders] = useState<ShareSliders>(shared.sliders);
  const [regions, setRegions] = useState<RegionId[]>([...shared.regions]);
  const [battleSetup, setBattleSetup] = useState<BattleSetup>(() => {
    if (shared.present) {
      return {
        team: pokemonFromIds(shared.teamIds),
        opponent: pokemonFromIds(shared.opponentIds),
        mode: shared.mode,
      };
    }
    const pika = getPokemonById(25);
    const charizard = getPokemonById(6);
    return {
      team: pika ? [pika] : [],
      opponent: charizard ? [charizard] : [],
      mode: "opponent",
    };
  });
  const warned = useRef(false);
  const trainerId = session?.user.trainer;
  const trainer = trainerId ? getTrainer(trainerId) : undefined;

  useEffect(() => {
    if (!trainer || warned.current || shared.warnings.length === 0) return;
    warned.current = true;
    toast.info(shared.warnings.join(" "));
  }, [trainer, shared.warnings, toast]);

  useEffect(() => {
    if (activeStep !== "decision") return;
    const next = `?${analysisQuery(battleSetup, sliders, regions)}`;
    if (window.location.search !== next) {
      window.history.replaceState(null, "", `${window.location.pathname}${next}`);
    }
  }, [activeStep, battleSetup, sliders, regions]);

  useEffect(() => {
    if (!trainerModalOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setTrainerModalOpen(false);
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [trainerModalOpen]);

  useEffect(() => {
    if (!session?.user) return;
    let cancelled = false;
    void getBox().then((result) => {
      if (!cancelled && result.ok) setBoxIds(result.pokemonIds);
    });
    return () => {
      cancelled = true;
    };
  }, [session?.user]);

  function toggleOwned(id: number) {
    const write = boxWrite.current.then(() => toggleBoxPokemon(id));
    boxWrite.current = write.then(
      () => undefined,
      () => undefined,
    );
    startTransition(async () => {
      toggleOptimisticBox(id);
      try {
        const result = await write;
        if (result.ok) {
          setBoxIds(result.pokemonIds);
        } else {
          toast.error(result.error);
        }
      } catch {
        // A transição acaba e a box volta ao que o servidor confirmou.
      }
    });
  }

  async function shareAnalysis() {
    const path = `${window.location.pathname}?${analysisQuery(battleSetup, sliders, regions)}`;
    window.history.replaceState(null, "", path);
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      toast.success("Link copiado.");
    } catch {
      toast.error("Não foi possível copiar o link.");
    }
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
      <div className="relative z-10 flex min-h-full w-full min-w-0 flex-col items-center justify-start gap-2 p-2 py-4">
        <div className="mb-2 shrink-0 sm:mb-3">
          <DancingPokemon />
        </div>

        <Card className="login-card w-full max-w-md shrink-0 shadow-2xl backdrop-blur-[2px]">
          <CardHeader className="flex flex-col items-center gap-2.5 text-center pt-6 pb-2 sm:pt-8 sm:pb-3 px-4">
            <div className="flex w-full min-w-0 flex-wrap items-center justify-center gap-2">
              <Image
                src="/pokeball-pixel.svg"
                alt="PokeSAD Icon"
                width={20}
                height={20}
                className="pixelated size-4 sm:size-5"
              />
              <Badge variant="outline" className="text-[0.5625rem] sm:text-[0.625rem] tracking-widest uppercase py-0.5">
                PETPROJECT • SAD
              </Badge>
            </div>
            <h1 className="w-full [overflow-wrap:anywhere] text-lg sm:text-2xl tracking-wider text-foreground">
              PokeSAD
            </h1>
            <CardDescription className="text-[0.6875rem] sm:text-xs text-muted-foreground leading-relaxed max-w-xs">
              Sistema de Apoio à Decisão para montagem e recomendação de times Pokémon.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-5 pt-3 pb-6 sm:pt-4 sm:pb-8 px-4">
            <GoogleSignIn />
          </CardContent>
        </Card>

        <p className="text-center text-[0.5625rem] sm:text-[0.625rem] text-muted-foreground/70 retro mt-5 tracking-wide">
          PRESS START • TODAS AS GERAÇÕES
        </p>
      </div>
    );
  }

  if (!trainer) {
    return (
      <div className="relative z-10 flex h-full min-h-0 w-full min-w-0 justify-center overflow-x-clip overflow-y-auto p-1 sm:p-4">
        <TrainerPicker onChosen={() => void refetch()} />
      </div>
    );
  }

  // Step 2: Recommendation & Decision Analysis View
  const boxModal = (
    <BoxPc
      isOpen={boxOpen}
      onClose={() => setBoxOpen(false)}
      boxIds={visibleBoxIds}
      onToggle={toggleOwned}
    />
  );

  const trainerModal = trainerModalOpen ? (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-2 sm:p-4 backdrop-blur-xs animate-in fade-in"
      onClick={(event) => {
        if (event.target === event.currentTarget) setTrainerModalOpen(false);
      }}
    >
      <div
        ref={trainerDialogRef}
      role="dialog"
        aria-modal="true"
        aria-label="Trocar treinador"
        className="flex h-full max-h-[92vh] min-h-0 w-full max-w-lg flex-col overflow-hidden border-4 border-foreground bg-card shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <TrainerPicker
          initialTrainerId={trainerId as TrainerId}
          onClose={() => setTrainerModalOpen(false)}
          onChosen={async () => {
            await refetch();
            setTrainerModalOpen(false);
          }}
        />
      </div>
    </div>
  ) : null;

  if (activeStep === "decision") {
    return (
      <div className="relative z-10 h-full min-h-0 w-full min-w-0 overflow-x-clip overflow-y-auto">
        {/* Desktop Decision View */}
        <div className="hidden lg:block h-full">
          <RecommendationView
            allyTeam={battleSetup.team}
            opponentTeam={battleSetup.opponent}
            initialMode={battleSetup.mode}
            onBack={() => {
              window.history.replaceState(null, "", window.location.pathname);
              setActiveStep("arena");
            }}
            boxIds={visibleBoxIds}
            onOpenBox={() => setBoxOpen(true)}
            sliders={sliders}
            onSlidersChange={setSliders}
            regions={regions}
            onRegionsChange={setRegions}
            onShare={() => void shareAnalysis()}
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
        </div>

        {/* Mobile Experience */}
        <div className="block lg:hidden h-full">
          <MobilePokeSadApp
            userName={session.user.name}
            trainer={trainer}
            battleSetup={battleSetup}
            setBattleSetup={setBattleSetup}
            boxIds={visibleBoxIds}
            onToggleBox={toggleOwned}
            openTeam={openTeam}
            setOpenTeam={setOpenTeam}
            onApplyTeam={applySavedTeam}
            sliders={sliders}
            setSliders={setSliders}
            regions={regions}
            setRegions={setRegions}
            onShare={() => void shareAnalysis()}
            onOpenTrainerPicker={() => setTrainerModalOpen(true)}
            onSignOut={() => void authClient.signOut()}
            activeStep={activeStep}
            setActiveStep={setActiveStep}
          />
        </div>

        {boxModal}
        {trainerModal}
      </div>
    );
  }

  // Step 1: Split Battle Team Builder Arena
  return (
    <div className="relative z-10 flex min-h-0 w-full min-w-0 flex-col lg:h-full">
      {/* Desktop Arena */}
      <div className="hidden lg:flex flex-col h-full w-full">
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
          boxCount={visibleBoxIds.length}
          boxIds={visibleBoxIds}
          onOpenBox={() => setBoxOpen(true)}
          onOpenTrainerPicker={() => setTrainerModalOpen(true)}
        />
      </div>

      {/* Mobile Experience */}
      <div className="block lg:hidden h-full w-full">
        <MobilePokeSadApp
          userName={session.user.name}
          trainer={trainer}
          battleSetup={battleSetup}
          setBattleSetup={setBattleSetup}
          boxIds={visibleBoxIds}
          onToggleBox={toggleOwned}
          openTeam={openTeam}
          setOpenTeam={setOpenTeam}
          onApplyTeam={applySavedTeam}
          sliders={sliders}
          setSliders={setSliders}
          regions={regions}
          setRegions={setRegions}
          onShare={() => void shareAnalysis()}
          onOpenTrainerPicker={() => setTrainerModalOpen(true)}
          onSignOut={() => void authClient.signOut()}
          activeStep={activeStep}
          setActiveStep={setActiveStep}
        />
      </div>

      {boxModal}
      {trainerModal}
    </div>
  );
}
