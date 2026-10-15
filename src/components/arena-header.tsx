"use client";

import { Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/8bit/badge";
import { RetroNavMenu } from "@/components/retro-nav-menu";
import { TrainerSprite } from "@/components/trainer-sprite";
import type { TrainerDefinition } from "@/features/trainers/trainers";
import { authClient } from "@/lib/auth-client";
import { playRetroSelectSound } from "@/features/audio/sound-effects";

export type ArenaHeaderProps = {
  userName: string;
  trainer: TrainerDefinition;
  savedTeamsCount: number;
  boxCount: number;
  mode: "complement" | "opponent";
  onToggleLibrary: () => void;
  onOpenBox: () => void;
  onOpenTrainerPicker?: () => void;
  onSignOut?: () => void;
  onModeChange: (mode: "complement" | "opponent") => void;
  forceMenuOpen?: boolean;
  onReplayTour?: () => void;
};

export function ArenaHeader({
  userName,
  trainer,
  savedTeamsCount,
  boxCount,
  mode,
  onToggleLibrary,
  onOpenBox,
  onOpenTrainerPicker,
  onSignOut,
  onModeChange,
  forceMenuOpen = false,
  onReplayTour,
}: ArenaHeaderProps) {
  const showOpponent = mode === "opponent";

  return (
    <>
      {/* Top Trainer Header Bar */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-4 border-foreground bg-card p-2 shadow-xl sm:p-3">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden border-2 border-foreground bg-background shadow-md sm:size-14">
            <TrainerSprite trainer={trainer} scale={0.65} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs sm:text-sm font-bold truncate max-w-[120px] sm:max-w-none">
                {userName}
              </span>
              <Badge variant="outline" className="text-[8px] sm:text-[9px] retro uppercase py-0.5 px-1.5">
                {trainer.name}
              </Badge>
            </div>
            <p className="text-[9px] text-muted-foreground retro mt-0.5 truncate">
              POKESAD • DECISION SYSTEM
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <RetroNavMenu
            savedTeamsCount={savedTeamsCount}
            onOpenLibrary={onToggleLibrary}
            boxCount={boxCount}
            onOpenBox={onOpenBox}
            onOpenTrainerPicker={onOpenTrainerPicker}
            onSignOut={() => (onSignOut ? onSignOut() : void authClient.signOut())}
            forceOpen={forceMenuOpen}
            onReplayTour={onReplayTour}
          />
        </div>
      </header>

      {/* Main Mode / Question Selector */}
      <div className="flex shrink-0 flex-col items-center gap-1 px-1 text-center sm:gap-1.5">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-primary text-primary-foreground text-[9px] sm:text-[10px] retro border-2 border-foreground shadow-md">
          <Sparkles className="size-3 text-yellow-400" />
          <span>{showOpponent ? "PASSO 1: MONTE OS TIMES" : "PASSO 1: MONTE SEU TIME"}</span>
        </div>

        <h1 className="max-w-3xl text-[11px] leading-none! tracking-wide text-foreground retro sm:text-sm">
          {showOpponent ? "ESCOLHA SEU TIME E A EQUIPE INIMIGA" : "ESCOLHA SEU TIME"}
        </h1>

        <div data-tour="modes" className="mt-0.5 flex items-center gap-1.5 border-2 border-foreground bg-card p-1 shadow-md">
          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              onModeChange("opponent");
            }}
            className={`px-2.5 sm:px-3 py-1 text-[9px] sm:text-[10px] retro cursor-pointer transition-all ${
              mode === "opponent"
                ? "bg-red-600 text-white font-bold shadow"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            MODO OPONENTE (COUNTER)
          </button>
          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              onModeChange("complement");
            }}
            className={`px-2.5 sm:px-3 py-1 text-[9px] sm:text-[10px] retro cursor-pointer transition-all ${
              mode === "complement"
                ? "bg-blue-600 text-white font-bold shadow"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            MODO COMPLEMENTAR (6 SLOTS)
          </button>
        </div>
      </div>
    </>
  );
}
