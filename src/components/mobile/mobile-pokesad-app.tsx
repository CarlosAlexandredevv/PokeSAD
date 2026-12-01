"use client";

import { useRef, useState } from "react";
import { type Pokemon } from "@/features/pokemon/pool";
import type { RegionId } from "@/features/pokemon/generations";
import type { ShareSliders } from "@/features/share/link";
import type { OpenTeam, SavedTeam } from "@/features/teams/types";
import type { TeamLibrarySource } from "@/features/teams/library-source";
import type { TrainerDefinition } from "@/features/trainers/trainers";
import { useTeamLibrary } from "@/features/teams/use-team-library";
import { ArenaDialogs } from "@/components/arena-dialogs";
import { useToast } from "@/components/ui/retro-toast";
import { BattleLobby } from "@/components/battle/battle-lobby";
import { BattleArena } from "@/components/battle/battle-arena";
import { GuestBattleGate } from "@/components/guest-battle-gate";

import { MobileBottomNav, type MobileTab } from "./mobile-bottom-nav";
import { MobileGuidedBuilder } from "./mobile-guided-builder";
import { MobileRecommendations } from "./mobile-recommendations";
import { MobileBoxScreen } from "./mobile-box-screen";
import { MobileSettingsScreen } from "./mobile-settings-screen";
import { MobileSearchScreen } from "./mobile-search-screen";

export type BattleSetup = {
  team: Pokemon[];
  opponent: Pokemon[];
  mode: "complement" | "opponent";
};

export type MobilePokeSadAppProps = {
  userName: string;
  trainer?: TrainerDefinition;
  battleSetup: BattleSetup;
  setBattleSetup: React.Dispatch<React.SetStateAction<BattleSetup>>;
  boxIds: readonly number[];
  onToggleBox: (id: number) => void;
  openTeam: OpenTeam | null;
  suggestedTeamName?: string | null;
  setOpenTeam: (team: OpenTeam | null) => void;
  onApplyTeam: (team: SavedTeam, pokemon: Pokemon[]) => void;
  sliders: ShareSliders;
  setSliders: React.Dispatch<React.SetStateAction<ShareSliders>>;
  regions: RegionId[];
  setRegions: React.Dispatch<React.SetStateAction<RegionId[]>>;
  onShare: () => void;
  onOpenTrainerPicker: () => void;
  onSignOut: () => void;
  showGoogleSignIn?: boolean;
  guestMode?: boolean;
  userId?: string;
  activeStep?: "arena" | "decision";
  setActiveStep?: (step: "arena" | "decision") => void;
  teamSource?: TeamLibrarySource;
};

export function MobilePokeSadApp({
  userName,
  trainer,
  battleSetup,
  setBattleSetup,
  boxIds,
  onToggleBox,
  openTeam,
  suggestedTeamName = null,
  setOpenTeam,
  onApplyTeam,
  sliders,
  setSliders,
  regions,
  setRegions,
  onShare,
  onOpenTrainerPicker,
  onSignOut,
  showGoogleSignIn,
  guestMode,
  userId,
  activeStep = "arena",
  setActiveStep,
  teamSource,
}: MobilePokeSadAppProps) {
  const toast = useToast();
  const lastSwapTeamRef = useRef<Pokemon[] | null>(null);
  const [currentTab, setCurrentTab] = useState<MobileTab>(
    activeStep === "decision" ? "analysis" : "team",
  );
  const [prevActiveStep, setPrevActiveStep] = useState(activeStep);
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);

  if (prevActiveStep !== activeStep) {
    setPrevActiveStep(activeStep);
    if (activeStep === "decision") {
      setCurrentTab("analysis");
    }
  }

  const [searchTarget, setSearchTarget] = useState<{
    grid: "ally" | "opponent";
    mode: "add" | "replace";
    index?: number;
  } | null>(null);

  const library = useTeamLibrary({
    allyTeam: battleSetup.team,
    setAllyTeam: (newTeam) =>
      setBattleSetup((prev) => ({ ...prev, team: newTeam })),
    openTeam,
    suggestedName: suggestedTeamName,
    onOpenTeamChange: setOpenTeam,
    onApplyTeam,
    source: teamSource,
  });

  const handleSelectPokemon = (pokemon: Pokemon) => {
    if (!searchTarget) return;

    if (searchTarget.grid === "ally") {
      if (
        battleSetup.team.some(
          (p, i) =>
            p.id === pokemon.id &&
            (searchTarget.mode !== "replace" || i !== searchTarget.index),
        )
      ) {
        toast.error(`${pokemon.name} já faz parte do time.`);
        return;
      }

      setBattleSetup((prev) => {
        if (searchTarget.mode === "add") {
          if (prev.team.length >= 6) {
            toast.error("O time já possui o máximo de 6 Pokémon.");
            return prev;
          }
          return { ...prev, team: [...prev.team, pokemon] };
        } else if (
          searchTarget.mode === "replace" &&
          searchTarget.index !== undefined
        ) {
          const nextTeam = [...prev.team];
          nextTeam[searchTarget.index] = pokemon;
          return { ...prev, team: nextTeam };
        }
        return prev;
      });
      toast.success(`${pokemon.name} adicionado ao seu time.`);
    } else {
      setBattleSetup((prev) => {
        if (searchTarget.mode === "add") {
          if (prev.opponent.length >= 6) {
            toast.error("Oponente já possui o máximo de 6 Pokémon.");
            return prev;
          }
          return { ...prev, opponent: [...prev.opponent, pokemon] };
        } else if (
          searchTarget.mode === "replace" &&
          searchTarget.index !== undefined
        ) {
          const nextOpp = [...prev.opponent];
          nextOpp[searchTarget.index] = pokemon;
          return { ...prev, opponent: nextOpp };
        }
        return prev;
      });
      toast.success(`${pokemon.name} definido como adversário.`);
    }

    setSearchTarget(null);
  };

  if (searchTarget) {
    const isAlly = searchTarget.grid === "ally";
    const title = isAlly
      ? searchTarget.mode === "add"
        ? "Adicionar ao meu time"
        : `Substituir #${(searchTarget.index ?? 0) + 1}`
      : searchTarget.mode === "add"
        ? "Adicionar adversário"
        : `Substituir adversário #${(searchTarget.index ?? 0) + 1}`;

    const blockedIds = isAlly ? battleSetup.team.map((p) => p.id) : [];

    return (
      <div className="v3-scene-grid fixed inset-0 z-50 flex flex-col">
        <MobileSearchScreen
          title={title}
          subtitle={
            isAlly
              ? "Escolha um Pokémon para o seu time"
              : "Escolha quem você quer enfrentar"
          }
          onSelect={handleSelectPokemon}
          onBack={() => setSearchTarget(null)}
          blockedIds={blockedIds}
          boxIds={boxIds}
        />
      </div>
    );
  }

  return (
    <div className="v3-scene-grid relative flex h-full min-h-0 w-full flex-col overflow-hidden text-v3-cream">
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        {currentTab === "team" && (
          <MobileGuidedBuilder
            userName={userName}
            mode={battleSetup.mode}
            onModeChange={(mode) =>
              setBattleSetup((prev) => ({ ...prev, mode }))
            }
            allyTeam={battleSetup.team}
            opponentTeam={battleSetup.opponent}
            onAllyTeamChange={(team) =>
              setBattleSetup((prev) => ({ ...prev, team }))
            }
            onOpponentTeamChange={(opponent) =>
              setBattleSetup((prev) => ({ ...prev, opponent }))
            }
            onOpenSearch={(target) => setSearchTarget(target)}
            onAdvanceToDecision={() => {
              setCurrentTab("analysis");
              setActiveStep?.("decision");
            }}
            boxIds={boxIds}
            openTeam={openTeam}
            onOpenSavedTeams={library.openDrawer}
            onSaveCurrentTeam={library.askSave}
            onShareTeam={() => void library.shareCurrentTeam()}
          />
        )}

        {currentTab === "analysis" && (
          <MobileRecommendations
            allyTeam={battleSetup.team}
            opponentTeam={battleSetup.opponent}
            mode={battleSetup.mode}
            boxIds={boxIds}
            sliders={sliders}
            onSlidersChange={setSliders}
            regions={regions}
            onRegionsChange={setRegions}
            onAddPokemonToAlly={(chosen) => {
              setBattleSetup((prev) => {
                if (
                  prev.team.length >= 6 ||
                  prev.team.some((p) => p.id === chosen.id)
                ) {
                  return prev;
                }
                return {
                  ...prev,
                  team: [...prev.team, chosen],
                };
              });
              toast.success(`${chosen.name} adicionado ao time.`);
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
            onBack={() => {
              setCurrentTab("team");
              setActiveStep?.("arena");
            }}
            onShare={onShare}
            saveStatus={library.status}
            saveBusy={library.busy}
            saveError={library.barError}
            openTeamName={openTeam?.name ?? null}
            onSaveTeam={library.askSave}
            onApplyOpponent={(team) =>
              setBattleSetup((prev) => ({ ...prev, opponent: team, mode: "opponent" }))
            }
          />
        )}

        {currentTab === "battle" && (
          <div className="flex-1 overflow-y-auto">
            {activeMatchId ? (
              <BattleArena
                matchId={activeMatchId}
                myUserId={userId}
                onExit={() => setActiveMatchId(null)}
              />
            ) : guestMode ? (
              <GuestBattleGate onBack={() => setCurrentTab("team")} />
            ) : (
              <BattleLobby
                myTeam={battleSetup.team}
                myTrainerId={trainer?.id || "red-gen3"}
                onStartMatch={(matchId) => setActiveMatchId(matchId)}
                onBackToArena={() => setCurrentTab("team")}
              />
            )}
          </div>
        )}

        {currentTab === "box" && (
          <MobileBoxScreen
            boxIds={boxIds}
            onToggleBox={onToggleBox}
            onAddToTeam={(pokemon) => {
              if (battleSetup.team.length >= 6) {
                toast.error("O time já está completo (máx 6).");
                return;
              }
              if (battleSetup.team.some((p) => p.id === pokemon.id)) {
                toast.error(`${pokemon.name} já está no seu time.`);
                return;
              }
              setBattleSetup((prev) => ({
                ...prev,
                team: [...prev.team, pokemon],
              }));
              toast.success(`${pokemon.name} adicionado ao time!`);
            }}
            allyTeamIds={battleSetup.team.map((p) => p.id)}
          />
        )}

        {currentTab === "settings" && (
          <MobileSettingsScreen
            userName={userName}
            trainer={trainer}
            onOpenTrainerPicker={onOpenTrainerPicker}
            onSignOut={onSignOut}
            showGoogleSignIn={showGoogleSignIn}
          />
        )}
      </div>

      <MobileBottomNav
        currentTab={currentTab}
        onSelectTab={(tab) => {
          setCurrentTab(tab);
          if (tab === "analysis") {
            setActiveStep?.("decision");
          } else if (tab === "team") {
            setActiveStep?.("arena");
          }
        }}
        teamCount={battleSetup.team.length}
        boxCount={boxIds.length}
      />

      <ArenaDialogs
        library={library}
        openTeam={openTeam}
        allyCount={battleSetup.team.length}
      />
    </div>
  );
}
