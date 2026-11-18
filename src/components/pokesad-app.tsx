"use client";

import { startTransition, useEffect, useOptimistic, useRef, useState, type ReactNode } from "react";
import { Moon, Sun } from "lucide-react";
import { useModalFocus } from "@/hooks/use-modal-focus";
import Image from "@/components/accessible-image";
import { AccessibilityLauncher } from "@/components/accessibility-toolbar";
import { useTheme } from "@/components/theme-provider";
import { playRetroSelectSound } from "@/features/audio/sound-effects";
import { GoogleSignIn } from "@/components/google-sign-in";
import { TrainerPicker } from "@/components/trainer-picker";
import { TeamBuilderArena } from "@/components/team-builder-arena";
import { BoxPc } from "@/components/box-pc";
import { RecommendationView } from "@/components/recommendation-view";
import { MobilePokeSadApp } from "@/components/mobile/mobile-pokesad-app";
import { getBox } from "@/actions/box/get";
import { toggleBoxPokemon } from "@/actions/box/toggle";
import { ArenaSkeleton } from "@/components/loading-skeletons";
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

export function PokeSadApp({
  shareQuery,
  audioControl,
}: {
  shareQuery: string;
  audioControl?: ReactNode;
}) {
  const { data: session, isPending, refetch } = authClient.useSession();
  const { theme, toggleTheme } = useTheme();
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
    return (
      <div className="relative flex h-full min-h-0 w-full flex-1 flex-col bg-pokemon-pattern px-3 pt-2 pb-2 sm:px-6 sm:pt-3 sm:pb-3">
        <ArenaSkeleton />
      </div>
    );
  }

  const loginThemeButton = (
    <button
      type="button"
      onClick={() => {
        playRetroSelectSound();
        toggleTheme();
      }}
      aria-label={theme === "dark" ? "Mudar para tema claro" : "Mudar para tema escuro"}
      title={theme === "dark" ? "Mudar para tema claro" : "Mudar para tema escuro"}
      className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 border-2 border-border bg-background px-2.5 py-1.5 text-[0.5625rem] retro text-foreground shadow-lg transition-all hover:bg-muted active:scale-95 sm:px-3 sm:text-[0.625rem]"
    >
      {theme === "dark" ? (
        <>
          <Moon className="size-3.5 text-indigo-400" aria-hidden="true" />
          <span className="hidden sm:inline">ESCURO</span>
        </>
      ) : (
        <>
          <Sun className="size-3.5 text-amber-500" aria-hidden="true" />
          <span className="hidden sm:inline">CLARO</span>
        </>
      )}
    </button>
  );

  // Not logged in -> 8-bit Retro Style with Split Login Layout
  if (!session) {
    return (
      <div className="relative z-10 flex min-h-full w-full min-w-0 flex-1 flex-col bg-pokemon-pattern lg:flex-row">
        {/* Left Stage (8-bit Retro) */}
        <section className="relative flex flex-col justify-between gap-8 border-b-4 border-foreground px-6 py-7 text-foreground sm:px-12 sm:py-10 lg:w-[58%] lg:border-r-4 lg:border-b-0">
          {/* Background pixel Pokéballs */}
          <div className="decorative-background pointer-events-none absolute top-14 right-8 opacity-15 select-none">
            <Image src="/pokeball-pixel.svg" alt="" width={64} height={64} className="pixelated size-14 -rotate-12" />
          </div>
          <div className="decorative-background pointer-events-none absolute bottom-12 right-12 opacity-15 select-none">
            <Image src="/pokeball-pixel.svg" alt="" width={80} height={80} className="pixelated size-16 rotate-12" />
          </div>

          <header className="relative z-10 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Image
                src="/pokeball-pixel.svg"
                alt="PokeSAD Icon"
                width={24}
                height={24}
                className="pixelated size-5 sm:size-6"
              />
              <span className="text-sm font-bold tracking-wider retro text-foreground sm:text-base">
                PokeSAD
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 lg:hidden">
              <AccessibilityLauncher />
              {loginThemeButton}
              {audioControl}
            </div>
          </header>

          <div className="relative z-10 my-auto flex max-w-xl flex-col gap-7 py-4">
            <h1 className="text-lg leading-relaxed tracking-wide retro text-foreground sm:text-2xl lg:text-3xl">
              Descubra quem{" "}
              <span className="text-yellow-500 dark:text-yellow-400">encaixa melhor</span>{" "}
              no seu time.
            </h1>

            <ol className="flex flex-col gap-4 text-[0.625rem] leading-relaxed retro text-foreground sm:text-xs">
              <li className="flex items-center gap-3.5">
                <span className="inline-flex size-7 shrink-0 items-center justify-center border-2 border-foreground bg-blue-600 text-[0.625rem] font-bold text-white shadow">
                  1
                </span>
                <span>Monte o seu time</span>
              </li>
              <li className="flex items-center gap-3.5">
                <span className="inline-flex size-7 shrink-0 items-center justify-center border-2 border-foreground bg-red-600 text-[0.625rem] font-bold text-white shadow">
                  2
                </span>
                <span>Escolha a equipe inimiga</span>
              </li>
              <li className="flex items-center gap-3.5">
                <span className="inline-flex size-7 shrink-0 items-center justify-center border-2 border-foreground bg-emerald-600 text-[0.625rem] font-bold text-white shadow">
                  3
                </span>
                <span>Receba a recomendação</span>
              </li>
            </ol>

            {/* Mini Matchup & Recommendation Preview */}
            <div className="flex flex-wrap items-stretch gap-3 pt-1">
              <div className="flex border-2 border-foreground bg-card shadow-md">
                <div className="flex flex-col justify-center bg-blue-600 px-4 py-3 text-white">
                  <span className="text-[0.5rem] retro opacity-90">Você</span>
                  <span className="mt-1 text-xs font-bold retro">Pikachu</span>
                </div>
                <div className="flex flex-col justify-center border-l-2 border-foreground bg-red-600 px-4 py-3 text-white">
                  <span className="text-[0.5rem] retro opacity-90">Eles</span>
                  <span className="mt-1 text-xs font-bold retro">Charizard</span>
                </div>
              </div>

              <div className="flex min-w-[15.5rem] items-center justify-between gap-5 border-2 border-yellow-500 bg-yellow-500/15 px-4 py-3 shadow-md">
                <div>
                  <span className="block text-[0.5rem] retro text-muted-foreground">
                    Recomendado · #1
                  </span>
                  <span className="mt-1 block text-xs font-bold retro text-foreground">
                    Tyranitar
                  </span>
                </div>
                <span className="text-base font-black retro tabular-nums text-emerald-600 dark:text-emerald-400">
                  91.1
                </span>
              </div>
            </div>
          </div>

          <p className="relative z-10 text-[0.5625rem] tracking-wide retro text-muted-foreground">
            PRESS START • TODAS AS GERAÇÕES
          </p>
        </section>

        {/* Right Panel (8-bit Card Surface) */}
        <section className="flex flex-1 flex-col justify-between bg-card px-6 py-7 text-card-foreground sm:px-12 sm:py-10">
          <div className="hidden items-center justify-end gap-2 lg:flex">
            <AccessibilityLauncher />
            {loginThemeButton}
            {audioControl}
          </div>

          <div className="mx-auto my-auto flex w-full max-w-sm flex-col items-start gap-5 py-6">
            <div className="flex size-14 items-center justify-center border-2 border-foreground bg-background shadow-md">
              <Image
                src="/pokeball-pixel.svg"
                alt=""
                width={36}
                height={36}
                aria-hidden
                className="pixelated size-9"
              />
            </div>

            <div className="space-y-2">
              <h2 className="text-base leading-relaxed tracking-wide retro text-foreground sm:text-xl">
                Bem-vindo, treinador
              </h2>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Entre para montar seus times e guardar sua box.
              </p>
            </div>

            <GoogleSignIn />

            <p className="text-[0.6875rem] leading-relaxed text-muted-foreground">
              Usamos sua conta Google só para identificar você e salvar seus times.
            </p>
          </div>

          <div className="h-4" aria-hidden="true" />
        </section>
      </div>
    );
  }

  const retroShellHeader = (
    <>
      {/* 8-bit Retro Music Player & Accessibility HUD */}
      <div className="relative z-40 mb-2 flex shrink-0 flex-wrap items-start justify-end gap-2">
        <AccessibilityLauncher />
        {audioControl}
      </div>

      {/* Background pixel Pokéballs */}
      <div className="decorative-background absolute top-4 left-4 sm:top-10 sm:left-10 opacity-20 pointer-events-none select-none animate-pulse">
        <Image src="/pokeball-pixel.svg" alt="" width={64} height={64} className="pixelated size-12 sm:size-20 -rotate-12" />
      </div>
      <div className="decorative-background absolute bottom-6 right-4 sm:bottom-12 sm:right-12 opacity-20 pointer-events-none select-none animate-pulse delay-500">
        <Image src="/pokeball-pixel.svg" alt="" width={80} height={80} className="pixelated size-14 sm:size-24 rotate-12" />
      </div>
      <div className="decorative-background absolute top-8 right-6 sm:top-1/4 sm:right-16 opacity-15 pointer-events-none select-none">
        <Image src="/pokeball-pixel.svg" alt="" width={48} height={48} className="pixelated size-8 sm:size-14 -rotate-45" />
      </div>
      <div className="decorative-background absolute bottom-8 left-6 sm:bottom-1/3 sm:left-16 opacity-15 pointer-events-none select-none">
        <Image src="/pokeball-pixel.svg" alt="" width={48} height={48} className="pixelated size-8 sm:size-14 rotate-45" />
      </div>
    </>
  );

  if (!trainer) {
    return (
      <div className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-x-clip overflow-y-auto bg-pokemon-pattern px-3 pt-2 pb-2 sm:px-6 sm:pt-3 sm:pb-3">
        {retroShellHeader}
        <div className="relative z-10 flex h-full min-h-0 w-full min-w-0 justify-center overflow-x-clip overflow-y-auto p-1 sm:p-4">
          <TrainerPicker onChosen={() => void refetch()} />
        </div>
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
      <div className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-x-clip overflow-y-auto bg-pokemon-pattern px-3 pt-2 pb-2 sm:px-6 sm:pt-3 sm:pb-3">
        {retroShellHeader}
        <div className="relative z-10 h-full min-h-0 w-full min-w-0 flex-1 overflow-x-clip overflow-y-auto">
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
      </div>
    );
  }

  // Step 1: Split Battle Team Builder Arena
  return (
    <div className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-x-clip overflow-y-auto bg-background">
      {/* Desktop Arena (Full-bleed header + split hero + recommendation sheet) */}
      <div className="hidden h-full w-full flex-1 flex-col lg:flex">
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
          sliders={sliders}
          onSlidersChange={setSliders}
          regions={regions}
          onRegionsChange={setRegions}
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
      <div className="relative flex h-full min-h-0 w-full flex-1 flex-col bg-pokemon-pattern px-3 pt-2 pb-2 sm:px-6 sm:pt-3 sm:pb-3 lg:hidden">
        {retroShellHeader}
        <div className="relative z-10 h-full w-full min-w-0 flex-1">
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
      </div>

      {boxModal}
      {trainerModal}
    </div>
  );
}
