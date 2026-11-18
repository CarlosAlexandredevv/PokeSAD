"use client";

import Image from "@/components/accessible-image";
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

function userInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "TR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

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
  const initials = userInitials(userName);

  return (
    <header
      data-slot="arena-stage"
      className="w-full shrink-0 border-b-4 border-foreground bg-[#1A1F36] text-white shadow-md"
    >
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-6">
        {/* Left: Brand */}
        <div className="flex min-w-0 items-center gap-2.5">
          <Image
            src="/pokeball-pixel.svg"
            alt="PokeSAD"
            width={24}
            height={24}
            className="pixelated size-5 shrink-0 sm:size-6"
          />
          <span className="text-sm font-bold tracking-wider retro text-white sm:text-base">
            PokeSAD
          </span>
        </div>

        {/* Center: Mode Switcher */}
        <div
          data-tour="modes"
          className="order-3 grid w-full grid-cols-2 gap-1 border-2 border-white/25 bg-white/10 p-1 lg:order-2 lg:w-auto lg:min-w-[18.5rem]"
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
                ? "bg-[#FFC93C] font-bold text-[#1A1F36] shadow-xs"
                : "text-white/80 hover:text-white"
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
                ? "bg-[#FFC93C] font-bold text-[#1A1F36] shadow-xs"
                : "text-white/80 hover:text-white"
            }`}
          >
            Complementar
          </button>
        </div>

        {/* Right: Accessibility + Trainer Avatar + Start Menu */}
        <div className="order-2 flex shrink-0 items-center gap-2 lg:order-3">
          <AccessibilityLauncher />

          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              onOpenTrainerPicker?.();
            }}
            disabled={!onOpenTrainerPicker}
            title={`${userName} · ${trainer.name} (Trocar treinador)`}
            aria-label={`Treinador ${trainer.name} (${userName}). Clique para trocar treinador.`}
            className="hidden min-h-10 cursor-pointer items-center gap-1.5 border-2 border-white/30 bg-white text-[#1A1F36] px-2 py-1 transition-colors hover:bg-[#FFC93C] disabled:cursor-default sm:inline-flex"
          >
            <span className="flex size-6 shrink-0 items-center justify-center overflow-hidden">
              <TrainerSprite trainer={trainer} scale={0.38} />
            </span>
            <span className="text-[0.5625rem] font-black retro text-[#1A1F36]">
              {initials}
            </span>
          </button>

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
