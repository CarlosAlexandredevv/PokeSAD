"use client";

import { startTransition, useCallback, useEffect, useMemo, useOptimistic, useRef, useState } from "react";
import { useModalFocus } from "@/hooks/use-modal-focus";
import { DANCING_POKEMON, DancingPokemon } from "@/components/dancing-pokemon";
import { GoogleSignIn } from "@/components/google-sign-in";
import { TrainerPicker } from "@/components/trainer-picker";
import { TeamBuilderArena } from "@/components/team-builder-arena";
import { BoxPc } from "@/components/box-pc";
import { RecommendationView } from "@/components/recommendation-view";
import { MobilePokeSadApp } from "@/components/mobile/mobile-pokesad-app";
import { BattleLobby } from "@/components/battle/battle-lobby";
import { BattleArena } from "@/components/battle/battle-arena";
import { GuestBattleGate } from "@/components/guest-battle-gate";
import { V3TopBar } from "@/components/v3-top-bar";
import { V3Panel } from "@/components/ui/8bit/v3-panel";
import { getBox } from "@/actions/box/get";
import { toggleBoxPokemon } from "@/actions/box/toggle";
import { createTeam } from "@/actions/team/create";
import { deleteTeam } from "@/actions/team/delete";
import { listTeams } from "@/actions/team/list";
import { renameTeam } from "@/actions/team/rename";
import { updateTeam } from "@/actions/team/update";
import { ArenaSkeleton } from "@/components/loading-skeletons";
import { Button } from "@/components/ui/8bit/button";
import { authClient } from "@/lib/auth-client";
import { importGuest } from "@/actions/guest/import";
import {
  clearGuestState,
  emptyGuestState,
  GUEST_CHANGE_EVENT,
  readGuestState,
  toGuestImport,
  toggleGuestBox,
  writeGuestState,
  type GuestState,
} from "@/features/guest/state";
import { guestTeamSource } from "@/features/guest/source";
import { getTrainer, isTrainerId, type TrainerId } from "@/features/trainers/trainers";
import type { ChooseTrainerResult } from "@/actions/trainer/choose";
import { type Pokemon, getPokemonById } from "@/features/pokemon/pool";
import { JOURNEY_STORAGE_KEY, parseJourney, teamIdsForBattle } from "@/features/journey/journey";
import type { RegionId } from "@/features/pokemon/generations";
import { parseShare, serializeShare, type ShareSliders } from "@/features/share/link";
import { playRetroHopSound } from "@/features/audio/sound-effects";
import { ABSENT_TEAM_SHARE, parseTeamShare } from "@/features/share/team-link";
import { useToast } from "@/components/ui/retro-toast";
import type { TeamLibrarySource } from "@/features/teams/library-source";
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

function PixelPokeball({
  topColor,
  className,
}: {
  topColor: string;
  className?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 16 16"
      width="64"
      height="64"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      <rect x="5" y="1" width="6" height="1" fill="#0a0a1c" />
      <rect x="3" y="2" width="2" height="1" fill="#0a0a1c" />
      <rect x="11" y="2" width="2" height="1" fill="#0a0a1c" />
      <rect x="2" y="3" width="1" height="2" fill="#0a0a1c" />
      <rect x="13" y="3" width="1" height="2" fill="#0a0a1c" />
      <rect x="1" y="5" width="1" height="6" fill="#0a0a1c" />
      <rect x="14" y="5" width="1" height="6" fill="#0a0a1c" />
      <rect x="2" y="11" width="1" height="2" fill="#0a0a1c" />
      <rect x="13" y="11" width="1" height="2" fill="#0a0a1c" />
      <rect x="3" y="13" width="2" height="1" fill="#0a0a1c" />
      <rect x="11" y="13" width="2" height="1" fill="#0a0a1c" />
      <rect x="5" y="14" width="6" height="1" fill="#0a0a1c" />

      <rect x="5" y="2" width="6" height="1" fill={topColor} />
      <rect x="3" y="3" width="10" height="4" fill={topColor} />
      <rect x="2" y="5" width="12" height="2" fill={topColor} />

      <rect x="2" y="7" width="12" height="2" fill="#0a0a1c" />
      <rect x="6" y="6" width="4" height="4" fill="#0a0a1c" />
      <rect x="7" y="7" width="2" height="2" fill="#f4f1e6" />

      <rect x="2" y="9" width="12" height="2" fill="#f4f1e6" />
      <rect x="3" y="11" width="10" height="2" fill="#e4dfcb" />
      <rect x="5" y="13" width="6" height="1" fill="#e4dfcb" />
    </svg>
  );
}

const LOGIN_STEPS = [
  {
    number: "1",
    badgeClass: "bg-v3-blue text-white",
    title: "Monte seu time",
    description: "Escolha até 6 Pokémon ou puxe da sua box.",
  },
  {
    number: "2",
    badgeClass: "bg-v3-red text-white",
    title: "Escolha a equipe inimiga",
    description: "Defina quem você vai enfrentar.",
  },
  {
    number: "3",
    badgeClass: "bg-v3-gold text-v3-ink",
    title: "Receba a recomendação",
    description: "O sistema ranqueia quem encaixa melhor.",
  },
] as const;

export function PokeSadApp({
  shareQuery,
  configSlot,
}: {
  shareQuery: string;
  configSlot?: React.ReactNode;
}) {
  const { data: session, isPending, refetch } = authClient.useSession();
  const toast = useToast();
  const [guest, setGuest] = useState<GuestState | null>(null);
  const [guestReady, setGuestReady] = useState(false);
  const importedFor = useRef<string | null>(null);
  const [accountLibraryEpoch, setAccountLibraryEpoch] = useState(0);
  const guestLibrarySource = useMemo(() => guestTeamSource(), []);
  const accountLibrarySource = useMemo((): TeamLibrarySource => {
    void accountLibraryEpoch;
    return {
      list: listTeams,
      create: createTeam,
      update: updateTeam,
      rename: renameTeam,
      delete: deleteTeam,
    };
  }, [accountLibraryEpoch]);
  const [shared] = useState(() => parseShare(shareQuery, knownPokemon));
  const [sharedTeam] = useState(() =>
    shared.present ? ABSENT_TEAM_SHARE : parseTeamShare(shareQuery, knownPokemon),
  );
  const [activeStep, setActiveStep] = useState<"arena" | "decision" | "battle">(
    shared.present ? "decision" : "arena",
  );
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [mascotIndex, setMascotIndex] = useState(0);
  const [openTeam, setOpenTeam] = useState<OpenTeam | null>(null);
  const [suggestedTeamName, setSuggestedTeamName] = useState<string | null>(sharedTeam.name);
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
    const charizard = getPokemonById(6);
    if (shared.present) {
      return {
        team: pokemonFromIds(shared.teamIds),
        opponent: pokemonFromIds(shared.opponentIds),
        mode: shared.mode,
      };
    }
    if (sharedTeam.present) {
      return {
        team: pokemonFromIds(sharedTeam.pokemonIds),
        opponent: charizard ? [charizard] : [],
        mode: "opponent",
      };
    }
    const pika = getPokemonById(25);
    return {
      team: pika ? [pika] : [],
      opponent: charizard ? [charizard] : [],
      mode: "opponent",
    };
  });
  const warned = useRef(false);
  const lastSwapTeamRef = useRef<Pokemon[] | null>(null);
  const sharedTeamNotified = useRef(false);
  const trainerId = session?.user.trainer ?? guest?.trainer ?? undefined;
  const trainer = trainerId ? getTrainer(trainerId) : undefined;
  const displayName = session?.user.name ?? "Convidado";
  const teamSource =
    guest && !session ? guestLibrarySource : session ? accountLibrarySource : undefined;
  const currentMascot = DANCING_POKEMON[mascotIndex % DANCING_POKEMON.length];

  const chooseGuestTrainer = useCallback(
    async (id: string): Promise<ChooseTrainerResult> => {
      if (!guest) return { ok: false, error: "Não autenticado." };
      if (!isTrainerId(id)) return { ok: false, error: "Treinador inválido." };
      const next = { ...guest, trainer: id };
      const wrote = writeGuestState(next);
      if (!wrote.ok) return wrote;
      setGuest(next);
      return { ok: true, trainer: id };
    },
    [guest],
  );

  const guestChoose = !session && guest ? chooseGuestTrainer : undefined;

  function handleSignOut() {
    if (session) void authClient.signOut();
    else {
      clearGuestState();
      setGuest(null);
    }
  }

  function enterAsGuest() {
    const state = emptyGuestState();
    const wrote = writeGuestState(state);
    if (!wrote.ok) {
      toast.error(wrote.error);
      return;
    }
    setGuest(emptyGuestState());
  }

  function cycleMascot() {
    playRetroHopSound();
    setMascotIndex((prev) => (prev + 1) % DANCING_POKEMON.length);
  }

  useEffect(() => {
    queueMicrotask(() => {
      setGuest(readGuestState());
      setGuestReady(true);
    });
    function sync() {
      setGuest(readGuestState());
    }
    window.addEventListener(GUEST_CHANGE_EVENT, sync);
    return () => window.removeEventListener(GUEST_CHANGE_EVENT, sync);
  }, []);

  useEffect(() => {
    if (!session?.user) return;
    const stored = readGuestState();
    if (!stored) return;
    if (importedFor.current === session.user.id) return;
    importedFor.current = session.user.id;
    void importGuest(toGuestImport(stored)).then((result) => {
      if (result.ok) {
        clearGuestState();
        setGuest(null);
        if (result.notice) toast.success(result.notice);
        void refetch();
        void getBox().then((box) => {
          if (box.ok) setBoxIds(box.pokemonIds);
        });
        setAccountLibraryEpoch((epoch) => epoch + 1);
      } else {
        importedFor.current = null;
        toast.error("Não foi possível guardar na conta. Os dados continuam neste navegador.");
      }
    });
  }, [session?.user, refetch, toast]);

  useEffect(() => {
    if (session?.user) return;
    if (!guest) return;
    queueMicrotask(() => {
      setBoxIds(guest.boxIds);
    });
  }, [session?.user, guest]);

  useEffect(() => {
    if (shared.present) return;
    const saved = parseJourney(window.localStorage.getItem(JOURNEY_STORAGE_KEY));
    const teamIds = teamIdsForBattle(saved.battleId, saved.starterId);
    if (!teamIds) return;
    const team = pokemonFromIds(teamIds);
    if (team.length === 0) return;
    // Depois da hidratação: o time da luta só existe no localStorage.
    queueMicrotask(() => {
      setBattleSetup((prev) => ({ ...prev, opponent: team, mode: "opponent" }));
    });
  }, [shared.present]);

  useEffect(() => {
    if (!trainer || warned.current || shared.warnings.length === 0) return;
    warned.current = true;
    toast.info(shared.warnings.join(" "));
  }, [trainer, shared.warnings, toast]);

  useEffect(() => {
    if (!trainer || sharedTeamNotified.current) return;
    if (!sharedTeam.present && sharedTeam.warnings.length === 0) return;
    sharedTeamNotified.current = true;
    if (sharedTeam.present) {
      const baseMessage = sharedTeam.name
        ? `Time compartilhado "${sharedTeam.name}" carregado na arena!`
        : "Time compartilhado carregado na arena!";
      toast.success(
        sharedTeam.warnings.length > 0
          ? `${baseMessage} (${sharedTeam.warnings.join(" ")})`
          : baseMessage,
      );
    } else if (sharedTeam.warnings.length > 0) {
      toast.info(sharedTeam.warnings.join(" "));
    }
    if (activeStep === "arena" && window.location.search) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [trainer, sharedTeam, activeStep, toast]);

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
    if (guest && !session) {
      startTransition(() => {
        toggleOptimisticBox(id);
        const result = toggleGuestBox(
          guest,
          id,
          (pokemonId) => getPokemonById(pokemonId) !== undefined,
        );
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        const wrote = writeGuestState(result.state);
        if (!wrote.ok) {
          toast.error(wrote.error);
          return;
        }
        setGuest(result.state);
        setBoxIds(result.state.boxIds);
      });
      return;
    }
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

  function handleOpenTeamChange(next: OpenTeam | null) {
    setOpenTeam(next);
    setSuggestedTeamName(null);
  }

  function applySavedTeam(team: SavedTeam, pokemon: Pokemon[]) {
    setBattleSetup((prev) => ({ ...prev, team: pokemon }));
    setOpenTeam({
      id: team.id,
      name: team.name,
      savedIds: pokemon.map((poke) => poke.id),
    });
    setSuggestedTeamName(null);
    setAppliedAllyKey((key) => key + 1);
  }

  function handleStepChange(step: "arena" | "decision" | "battle") {
    if (step === "arena") {
      window.history.replaceState(null, "", window.location.pathname);
    }
    setActiveStep(step);
  }

  if (isPending || !guestReady) {
    return (
      <div className="flex min-h-full w-full flex-col">
        <V3TopBar configSlot={configSlot} />
        <div className="flex-1 px-3 py-4 sm:px-6">
          <ArenaSkeleton />
        </div>
      </div>
    );
  }

  // Tela de Login (Página 2 do Design System 8-bit v3)
  if (!session && !guest) {
    return (
      <div className="relative flex min-h-full w-full min-w-0 flex-col">
        <V3TopBar configSlot={configSlot} />

        {/* Pokébolas decorativas da cena */}
        <div
          aria-hidden="true"
          className="decorative-background pointer-events-none fixed top-20 left-6 hidden select-none opacity-90 sm:block lg:left-16"
        >
          <PixelPokeball topColor="#d3202b" className="pixelated size-16" />
        </div>
        <div
          aria-hidden="true"
          className="decorative-background pointer-events-none fixed top-56 right-6 hidden select-none opacity-90 sm:block lg:right-20"
        >
          <PixelPokeball topColor="#1f4fe0" className="pixelated size-14" />
        </div>
        <div
          aria-hidden="true"
          className="decorative-background pointer-events-none fixed right-8 bottom-24 hidden select-none opacity-90 sm:block lg:right-40"
        >
          <PixelPokeball topColor="#ffcb2f" className="pixelated size-14" />
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center gap-6 px-4 py-6 sm:px-6 sm:py-8">
          {/* Cabeçalho da marca */}
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="v3-font-pixel inline-block rounded-none border-2 border-v3-ink bg-v3-cream px-3 py-1 text-[0.75rem] font-bold tracking-[0.14em] uppercase text-v3-ink">
              PETPROJECT · SAD
            </span>

            <h1 className="v3-title-screen text-[min(2rem,10vw)] leading-none tracking-[0.06em] sm:text-[min(3rem,10vw)]">
              <span className="text-v3-cream [text-shadow:4px_4px_0_#d3202b]">
                POKE
              </span>
              <span className="text-v3-gold [text-shadow:4px_4px_0_#d3202b]">
                SAD
              </span>
            </h1>

            <p className="v3-body max-w-md text-center text-[0.9375rem] text-v3-cream/90 sm:text-[1rem]">
              Sistema de Apoio à Decisão para montagem e recomendação de times Pokémon.
            </p>
          </div>

          {/* Mascote interativo */}
          <DancingPokemon index={mascotIndex} onCycle={cycleMascot} />

          {/* Cartão central Creme */}
          <V3Panel
            tone="cream"
            className="login-card flex w-full max-w-lg flex-col items-center gap-4 p-6 text-center sm:p-7"
          >
            <p className="v3-font-pixel text-[0.875rem] font-bold tracking-[0.12em] uppercase text-v3-blue">
              PLAYER 1 · INICIAR SESSÃO
            </p>

            {sharedTeam.present && (
              <div className="w-full rounded-none border-2 border-v3-blue bg-v3-blue-soft p-3 text-left text-v3-ink">
                <p className="v3-font-pixel text-[0.75rem] font-bold uppercase text-v3-blue">
                  TIME COMPARTILHADO PRONTO
                </p>
                <p className="v3-caption mt-1 text-v3-ink">
                  {sharedTeam.name
                    ? `"${sharedTeam.name}" (${sharedTeam.pokemonIds.length} Pokémon) será carregado na sua arena assim que você entrar.`
                    : `Este time (${sharedTeam.pokemonIds.length} Pokémon) será carregado na sua arena assim que você entrar.`}
                </p>
              </div>
            )}

            <GoogleSignIn />

            <Button
              type="button"
              v3Tone="blue"
              size="lg"
              className="w-full py-3.5"
              onClick={enterAsGuest}
            >
              ENTRAR COMO CONVIDADO
            </Button>

            <p className="v3-caption max-w-sm text-v3-ink-2">
              O Google guarda seus times e sua box na conta. Como convidado, isso fica só neste navegador.
            </p>

            <button
              type="button"
              onClick={cycleMascot}
              className="v3-caption cursor-pointer text-v3-ink-2 underline underline-offset-4 hover:text-v3-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-v3-ink"
            >
              Toque no {currentMascot.name} para trocar de mascote
            </button>
          </V3Panel>

          {/* 3 passos do fluxo */}
          <div className="grid w-full max-w-3xl grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-4">
            {LOGIN_STEPS.map((step) => (
              <div
                key={step.number}
                className="flex items-start gap-3 rounded-none border-2 border-v3-cream/15 bg-v3-night-2/90 p-4 v3-bevel-night"
              >
                <span
                  className={`v3-font-pixel flex size-7 shrink-0 items-center justify-center rounded-none border-2 border-v3-ink text-[0.875rem] font-bold ${step.badgeClass}`}
                >
                  {step.number}
                </span>
                <div className="min-w-0">
                  <h2 className="v3-font-pixel text-[0.9375rem] leading-tight font-bold text-v3-cream">
                    {step.title}
                  </h2>
                  <p className="v3-caption mt-1 text-[0.8125rem] text-v3-cream/80">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Rodapé */}
          <footer className="flex flex-col items-center gap-1 pt-1 text-center">
            <p className="v3-font-pixel text-[0.875rem] font-bold tracking-[0.16em] uppercase text-v3-cream/85">
              PRESS START
            </p>
            <p className="v3-caption text-[0.75rem] tracking-[0.12em] uppercase text-v3-cream/65">
              TODAS AS GERAÇÕES
            </p>
          </footer>
        </div>
      </div>
    );
  }

  if (!trainer) {
    return (
      <div className="relative z-10 flex h-full min-h-0 w-full min-w-0 flex-col">
        <V3TopBar configSlot={configSlot} />
        <div className="flex min-h-0 flex-1 justify-center overflow-x-clip overflow-y-auto p-1 sm:p-4">
          <TrainerPicker onChosen={() => void refetch()} choose={guestChoose} />
        </div>
      </div>
    );
  }

  // Modais compartilhados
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-v3-ink/80 p-2 sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) setTrainerModalOpen(false);
      }}
    >
      <div
        ref={trainerDialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Trocar treinador"
        className="flex h-full max-h-[90vh] min-h-0 w-full max-w-5xl flex-col overflow-hidden rounded-none border-4 border-v3-ink bg-v3-cream"
        onClick={(event) => event.stopPropagation()}
      >
        <TrainerPicker
          initialTrainerId={trainerId as TrainerId}
          onClose={() => setTrainerModalOpen(false)}
          onChosen={async () => {
            await refetch();
            setTrainerModalOpen(false);
          }}
          choose={guestChoose}
        />
      </div>
    </div>
  ) : null;

  if (activeStep === "battle" && session) {
    return (
      <div className="relative z-10 flex h-full min-h-0 w-full min-w-0 flex-col lg:h-auto lg:min-h-full">
        <V3TopBar
          authenticated
          activeStep="battle"
          onStepChange={handleStepChange}
          configSlot={configSlot}
          className="hidden lg:flex"
        />

        <div className="min-h-0 flex-1 overflow-hidden lg:overflow-visible lg:px-6 lg:py-3">
          {/* Desktop Battle View */}
          <div className="hidden lg:block">
            {activeMatchId ? (
              <BattleArena
                matchId={activeMatchId}
                myUserId={session.user.id}
                onExit={() => setActiveMatchId(null)}
              />
            ) : (
              <BattleLobby
                myTeam={battleSetup.team}
                myTrainerId={trainerId || "red-gen3"}
                onStartMatch={(matchId) => setActiveMatchId(matchId)}
                onBackToArena={() => handleStepChange("arena")}
              />
            )}
          </div>

          {/* Mobile Battle View */}
          <div className="block h-full w-full lg:hidden">
            <MobilePokeSadApp
              userName={displayName}
              trainer={trainer}
              battleSetup={battleSetup}
              setBattleSetup={setBattleSetup}
              boxIds={visibleBoxIds}
              onToggleBox={toggleOwned}
              openTeam={openTeam}
              suggestedTeamName={suggestedTeamName}
              setOpenTeam={handleOpenTeamChange}
              onApplyTeam={applySavedTeam}
              sliders={sliders}
              setSliders={setSliders}
              regions={regions}
              setRegions={setRegions}
              onShare={() => void shareAnalysis()}
              onOpenTrainerPicker={() => setTrainerModalOpen(true)}
              onSignOut={handleSignOut}
              showGoogleSignIn={!!guest && !session}
              guestMode={!session}
              userId={session?.user.id}
              activeStep="arena"
              setActiveStep={handleStepChange}
              teamSource={teamSource}
            />
          </div>
        </div>

        {boxModal}
        {trainerModal}
      </div>
    );
  }

  if (activeStep === "battle" && !session) {
    return (
      <div className="relative z-10 flex h-full min-h-0 w-full min-w-0 flex-col lg:h-auto lg:min-h-full">
        <V3TopBar
          authenticated
          activeStep="battle"
          onStepChange={handleStepChange}
          configSlot={configSlot}
          className="hidden lg:flex"
        />

        <div className="min-h-0 flex-1 overflow-hidden lg:overflow-visible lg:px-6 lg:py-3">
          <div className="hidden lg:block">
            <GuestBattleGate onBack={() => handleStepChange("arena")} />
          </div>

          <div className="block h-full w-full lg:hidden">
            <MobilePokeSadApp
              userName={displayName}
              trainer={trainer}
              battleSetup={battleSetup}
              setBattleSetup={setBattleSetup}
              boxIds={visibleBoxIds}
              onToggleBox={toggleOwned}
              openTeam={openTeam}
              suggestedTeamName={suggestedTeamName}
              setOpenTeam={handleOpenTeamChange}
              onApplyTeam={applySavedTeam}
              sliders={sliders}
              setSliders={setSliders}
              regions={regions}
              setRegions={setRegions}
              onShare={() => void shareAnalysis()}
              onOpenTrainerPicker={() => setTrainerModalOpen(true)}
              onSignOut={handleSignOut}
              showGoogleSignIn={!!guest && !session}
              guestMode
              activeStep="arena"
              setActiveStep={handleStepChange}
              teamSource={teamSource}
            />
          </div>
        </div>

        {boxModal}
        {trainerModal}
      </div>
    );
  }

  if (activeStep === "decision") {
    return (
      <div className="relative z-10 flex h-full min-h-0 w-full min-w-0 flex-col lg:h-auto lg:min-h-full">
        <V3TopBar
          authenticated
          activeStep="decision"
          onStepChange={handleStepChange}
          configSlot={configSlot}
          className="hidden lg:flex"
        />

        <div className="min-h-0 flex-1 overflow-hidden lg:overflow-visible lg:px-6 lg:py-3">
          {/* Desktop Decision View */}
          <div className="hidden lg:block">
            <RecommendationView
              allyTeam={battleSetup.team}
              opponentTeam={battleSetup.opponent}
              initialMode={battleSetup.mode}
              onBack={() => handleStepChange("arena")}
              boxIds={visibleBoxIds}
              onOpenBox={() => setBoxOpen(true)}
              sliders={sliders}
              onSlidersChange={setSliders}
              regions={regions}
              onRegionsChange={setRegions}
              onShare={() => void shareAnalysis()}
              onGoToBattle={() => handleStepChange("battle")}
              openTeam={openTeam}
              suggestedTeamName={suggestedTeamName}
              onOpenTeamChange={handleOpenTeamChange}
              onApplyTeam={applySavedTeam}
              onAllyTeamChange={(team) =>
                setBattleSetup((prev) => ({ ...prev, team }))
              }
              teamSource={teamSource}
              onApplyOpponent={(team) => {
                setBattleSetup((prev) => ({ ...prev, opponent: team, mode: "opponent" }));
              }}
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
              onReplacePokemonInAlly={(outgoingId, incoming) => {
                if (lastSwapTeamRef.current === battleSetup.team) return;
                const outgoing = battleSetup.team.find((p) => p.id === outgoingId);
                if (!outgoing) return;
                if (battleSetup.team.some((p) => p.id === incoming.id)) {
                  toast.error(`${incoming.name} já faz parte do time.`);
                  return;
                }
                lastSwapTeamRef.current = battleSetup.team;
                setBattleSetup((prev) => {
                  if (
                    !prev.team.some((p) => p.id === outgoingId) ||
                    prev.team.some((p) => p.id === incoming.id)
                  ) {
                    return prev;
                  }
                  return {
                    ...prev,
                    team: prev.team.map((p) => (p.id === outgoingId ? incoming : p)),
                  };
                });
                toast.success(`${outgoing.name} substituído por ${incoming.name}.`);
              }}
            />
          </div>

          {/* Mobile Experience */}
          <div className="block h-full lg:hidden">
            <MobilePokeSadApp
              userName={displayName}
              trainer={trainer}
              battleSetup={battleSetup}
              setBattleSetup={setBattleSetup}
              boxIds={visibleBoxIds}
              onToggleBox={toggleOwned}
              openTeam={openTeam}
              suggestedTeamName={suggestedTeamName}
              setOpenTeam={handleOpenTeamChange}
              onApplyTeam={applySavedTeam}
              sliders={sliders}
              setSliders={setSliders}
              regions={regions}
              setRegions={setRegions}
              onShare={() => void shareAnalysis()}
              onOpenTrainerPicker={() => setTrainerModalOpen(true)}
              onSignOut={handleSignOut}
              showGoogleSignIn={!!guest && !session}
              guestMode={!session}
              userId={session?.user.id}
              activeStep={activeStep}
              setActiveStep={setActiveStep}
              teamSource={teamSource}
            />
          </div>
        </div>

        {boxModal}
        {trainerModal}
      </div>
    );
  }

  // Step 1: Split Battle Team Builder Arena
  return (
    <div className="relative z-10 flex min-h-0 w-full min-w-0 flex-col lg:h-full">
      <V3TopBar
        authenticated
        activeStep="arena"
        onStepChange={handleStepChange}
        configSlot={configSlot}
        className="hidden lg:flex"
      />

      {/* Desktop Arena */}
      <div className="hidden min-h-0 w-full flex-1 flex-col px-3 py-2 sm:px-6 sm:py-3 lg:flex">
        <TeamBuilderArena
          userName={displayName}
          trainer={trainer}
          initialAllyTeam={battleSetup.team}
          initialOpponentTeam={battleSetup.opponent}
          initialMode={battleSetup.mode}
          openTeam={openTeam}
          suggestedTeamName={suggestedTeamName}
          appliedAllyKey={appliedAllyKey}
          onOpenTeamChange={handleOpenTeamChange}
          onApplyTeam={applySavedTeam}
          onAdvanceToDecision={(data) => {
            setBattleSetup(data);
            setActiveStep("decision");
          }}
          onGoToBattle={(team) => {
            setBattleSetup((prev) => ({ ...prev, team }));
            setActiveStep("battle");
          }}
          onSignOut={handleSignOut}
          boxCount={visibleBoxIds.length}
          boxIds={visibleBoxIds}
          onOpenBox={() => setBoxOpen(true)}
          onOpenTrainerPicker={() => setTrainerModalOpen(true)}
          onApplyOpponent={(team) => {
            setBattleSetup((prev) => ({ ...prev, opponent: team, mode: "opponent" }));
          }}
          restoreJourney={!shared.present}
          teamSource={teamSource}
        />
      </div>

      {/* Mobile Experience */}
      <div className="block h-full w-full lg:hidden">
        <MobilePokeSadApp
          userName={displayName}
          trainer={trainer}
          battleSetup={battleSetup}
          setBattleSetup={setBattleSetup}
          boxIds={visibleBoxIds}
          onToggleBox={toggleOwned}
          openTeam={openTeam}
          suggestedTeamName={suggestedTeamName}
          setOpenTeam={handleOpenTeamChange}
          onApplyTeam={applySavedTeam}
          sliders={sliders}
          setSliders={setSliders}
          regions={regions}
          setRegions={setRegions}
          onShare={() => void shareAnalysis()}
          onOpenTrainerPicker={() => setTrainerModalOpen(true)}
          onSignOut={handleSignOut}
          showGoogleSignIn={!!guest && !session}
          guestMode={!session}
          userId={session?.user.id}
          activeStep="arena"
          setActiveStep={setActiveStep}
          teamSource={teamSource}
        />
      </div>

      {boxModal}
      {trainerModal}
    </div>
  );
}
