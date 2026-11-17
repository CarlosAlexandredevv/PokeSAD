"use client";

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
  return (
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-4 border-foreground bg-card p-2 shadow-xl sm:p-3">
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden border-2 border-foreground bg-background shadow-md sm:size-12">
          <TrainerSprite trainer={trainer} scale={0.6} />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="min-w-0 truncate text-xs font-bold sm:text-sm">
              {userName}
            </span>
            <Badge variant="outline" className="py-0.5 px-1.5 text-[0.5rem] uppercase retro sm:text-[0.5625rem]">
              {trainer.name}
            </Badge>
          </div>
          <p className="mt-0.5 truncate text-[0.5625rem] text-muted-foreground retro">
            POKESAD
          </p>
        </div>
      </div>

      {/* Mode Switcher centered in header (Page 1 layout) */}
      <div
        data-tour="modes"
        className="order-3 grid w-full grid-cols-2 gap-1 border-2 border-foreground bg-background p-1 lg:order-2 lg:w-auto lg:min-w-[19rem]"
      >
        <button
          type="button"
          onClick={() => {
            playRetroSelectSound();
            onModeChange("opponent");
          }}
          className={`min-h-9 cursor-pointer px-2.5 py-1.5 text-center text-[0.5rem] leading-snug retro transition-all sm:text-[0.625rem] ${
            mode === "opponent"
              ? "bg-red-600 font-bold text-white shadow"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          OPONENTE
        </button>
        <button
          type="button"
          onClick={() => {
            playRetroSelectSound();
            onModeChange("complement");
          }}
          className={`min-h-9 cursor-pointer px-2.5 py-1.5 text-center text-[0.5rem] leading-snug retro transition-all sm:text-[0.625rem] ${
            mode === "complement"
              ? "bg-blue-600 font-bold text-white shadow"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          COMPLEMENTAR
        </button>
      </div>

      <div className="order-2 flex shrink-0 items-center gap-1.5 lg:order-3">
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
  );
}
