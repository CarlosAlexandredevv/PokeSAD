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
              <span className="min-w-0 truncate text-xs font-bold sm:text-sm">
                {userName}
              </span>
              <Badge variant="outline" className="text-[0.5rem] sm:text-[0.5625rem] retro uppercase py-0.5 px-1.5">
                {trainer.name}
              </Badge>
            </div>
            <p className="mt-0.5 truncate text-[0.5625rem] text-muted-foreground retro">
              <span className="sm:hidden">POKESAD</span>
              <span className="hidden sm:inline">POKESAD • DECISION SYSTEM</span>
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
        <div className="inline-flex max-w-full items-center gap-1.5 border-2 border-foreground bg-primary px-2.5 py-1 text-center text-[0.5rem] leading-snug text-primary-foreground retro shadow-md sm:text-[0.625rem]">
          <Sparkles className="size-3 shrink-0 text-yellow-400" />
          <span>{showOpponent ? "PASSO 1: MONTE OS TIMES" : "PASSO 1: MONTE SEU TIME"}</span>
        </div>

        <h1 className="max-w-full px-1 text-[0.625rem] leading-relaxed tracking-wide text-foreground retro sm:max-w-3xl sm:text-sm">
          {showOpponent ? "ESCOLHA SEU TIME E A EQUIPE INIMIGA" : "ESCOLHA SEU TIME"}
        </h1>

        <div data-tour="modes" className="mt-0.5 grid w-full max-w-xl grid-cols-2 gap-1 border-2 border-foreground bg-card p-1 shadow-md">
          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              onModeChange("opponent");
            }}
            className={`min-h-11 cursor-pointer px-1.5 py-2 text-center text-[0.5rem] leading-snug retro transition-all sm:min-h-9 sm:px-3 sm:text-[0.625rem] ${
              mode === "opponent"
                ? "bg-red-600 text-white font-bold shadow"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span className="sm:hidden">OPONENTE</span>
            <span className="hidden sm:inline">MODO OPONENTE</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              onModeChange("complement");
            }}
            className={`min-h-11 cursor-pointer px-1.5 py-2 text-center text-[0.5rem] leading-snug retro transition-all sm:min-h-9 sm:px-3 sm:text-[0.625rem] ${
              mode === "complement"
                ? "bg-blue-600 text-white font-bold shadow"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span className="sm:hidden">COMPLEMENTAR</span>
            <span className="hidden sm:inline">MODO COMPLEMENTAR</span>
          </button>
        </div>
      </div>
    </>
  );
}
