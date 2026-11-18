"use client";

import Image from "@/components/accessible-image";
import { Badge } from "@/components/ui/8bit/badge";
import { RetroNavMenu } from "@/components/retro-nav-menu";
import { TrainerSprite } from "@/components/trainer-sprite";
import { AccessibilityLauncher } from "@/components/accessibility-toolbar";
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
    <header className="w-full shrink-0 border-b-4 border-foreground bg-card text-card-foreground shadow-md">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-6">
        {/* Left: Brand + Trainer badge */}
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex items-center gap-2">
            <Image
              src="/pokeball-pixel.svg"
              alt="PokeSAD"
              width={24}
              height={24}
              className="pixelated size-5 shrink-0 sm:size-6"
            />
            <span className="text-sm font-bold tracking-wider retro text-foreground sm:text-base">
              PokeSAD
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              onOpenTrainerPicker?.();
            }}
            disabled={!onOpenTrainerPicker}
            title="Trocar treinador"
            className="hidden min-w-0 cursor-pointer items-center gap-2 border-2 border-border bg-background px-2 py-1 text-left transition-colors hover:border-foreground disabled:cursor-default sm:inline-flex"
          >
            <div className="flex size-7 shrink-0 items-center justify-center overflow-hidden border border-foreground/40 bg-card">
              <TrainerSprite trainer={trainer} scale={0.42} />
            </div>
            <span className="max-w-28 truncate text-[0.625rem] font-bold text-foreground">
              {userName}
            </span>
            <Badge
              variant="outline"
              className="hidden py-0 px-1.5 text-[0.4375rem] uppercase retro xl:inline-flex"
            >
              {trainer.name}
            </Badge>
          </button>
        </div>

        {/* Center: Mode Switcher */}
        <div
          data-tour="modes"
          className="order-3 grid w-full grid-cols-2 gap-1 border-2 border-foreground bg-background p-1 lg:order-2 lg:w-auto lg:min-w-[18.5rem]"
        >
          <button
            type="button"
            aria-pressed={mode === "opponent"}
            onClick={() => {
              playRetroSelectSound();
              onModeChange("opponent");
            }}
            className={`min-h-8 cursor-pointer px-3 py-1.5 text-center text-[0.5625rem] leading-snug retro transition-all sm:text-[0.625rem] ${
              mode === "opponent"
                ? "bg-yellow-400 font-bold text-zinc-950 shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Oponente
          </button>
          <button
            type="button"
            aria-pressed={mode === "complement"}
            onClick={() => {
              playRetroSelectSound();
              onModeChange("complement");
            }}
            className={`min-h-8 cursor-pointer px-3 py-1.5 text-center text-[0.5625rem] leading-snug retro transition-all sm:text-[0.625rem] ${
              mode === "complement"
                ? "bg-yellow-400 font-bold text-zinc-950 shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Complementar
          </button>
        </div>

        {/* Right: Accessibility + Start Menu */}
        <div className="order-2 flex shrink-0 items-center gap-2 lg:order-3">
          <AccessibilityLauncher />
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
      </div>
    </header>
  );
}
