"use client";

import { useEffect, useRef, useState } from "react";
import Image from "@/components/accessible-image";
import {
  Menu,
  X,
  FolderOpen,
  Box,
  User,
  Volume2,
  VolumeX,
  LogOut,
  Sliders,
  Sun,
  Moon,
  CircleHelp,
} from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { Button } from "@/components/ui/8bit/button";
import { Badge } from "@/components/ui/8bit/badge";
import { retroBgm } from "@/features/audio/retro-bgm-engine";
import {
  BGM_COOKIE,
  BGM_VOL_COOKIE,
  SFX_COOKIE,
  SFX_VOL_COOKIE,
  playRetroSelectSound,
  soundCookieEnabled,
  writeSoundCookie,
  writeSoundVolume,
  readSoundVolume,
} from "@/features/audio/sound-effects";

export type RetroNavMenuProps = {
  savedTeamsCount: number;
  onOpenLibrary: () => void;
  boxCount: number;
  onOpenBox: () => void;
  onOpenTrainerPicker?: () => void;
  onSignOut?: () => void;
  forceOpen?: boolean;
  onReplayTour?: () => void;
};

export function RetroNavMenu({
  savedTeamsCount,
  onOpenLibrary,
  boxCount,
  onOpenBox,
  onOpenTrainerPicker,
  onSignOut,
  forceOpen = false,
  onReplayTour,
}: RetroNavMenuProps) {
  const [open, setOpen] = useState(false);
  const [sfxEnabled, setSfxEnabled] = useState(() =>
    typeof document !== "undefined" ? soundCookieEnabled(SFX_COOKIE) : false,
  );
  const [bgmEnabled, setBgmEnabled] = useState(() =>
    typeof document !== "undefined" ? soundCookieEnabled(BGM_COOKIE) : false,
  );
  const [sfxLevel, setSfxLevel] = useState(() =>
    typeof document !== "undefined" ? readSoundVolume(SFX_VOL_COOKIE) : 100,
  );
  const [bgmLevel, setBgmLevel] = useState(() =>
    typeof document !== "undefined" ? readSoundVolume(BGM_VOL_COOKIE) : 100,
  );
  const menuRef = useRef<HTMLDivElement>(null);
  const { theme, toggleTheme } = useTheme();
  const shown = open || forceOpen;

  // Subscribe to BGM playing changes
  useEffect(() => {
    const unsubscribe = retroBgm.subscribe((playing) => {
      setBgmEnabled(playing);
    });
    return () => unsubscribe();
  }, []);

  // Handle outside click & escape key
  useEffect(() => {
    if (!shown || forceOpen) return;

    function handlePointerDown(e: PointerEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        menuRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
      }
    }

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [shown, forceOpen]);

  const toggleSfx = () => {
    const next = !sfxEnabled;
    writeSoundCookie(SFX_COOKIE, next);
    setSfxEnabled(next);
    if (next) playRetroSelectSound();
  };

  const toggleBgm = () => {
    const next = !bgmEnabled;
    writeSoundCookie(BGM_COOKIE, next);
    setBgmEnabled(next);
    retroBgm.toggle();
  };

  const handleSfxVolume = (val: number) => {
    setSfxLevel(val);
    writeSoundVolume(SFX_VOL_COOKIE, val);
  };

  const handleBgmVolume = (val: number) => {
    setBgmLevel(val);
    writeSoundVolume(BGM_VOL_COOKIE, val);
    retroBgm.setVolume(val);
  };

  return (
    <div ref={menuRef} className="relative shrink-0">
      {/* Menu Sanduíche Trigger Button */}
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-expanded={shown}
        aria-controls="main-menu-options"
        aria-label="Menu principal"
        onClick={() => {
          playRetroSelectSound();
          setOpen((prev) => !prev);
        }}
        className={`flex items-center gap-1.5 px-2.5 sm:px-3 text-[0.5625rem] sm:text-[0.625rem] retro transition-all cursor-pointer ${
          shown
            ? "border-foreground bg-foreground text-background shadow-md"
            : "border-foreground bg-card text-card-foreground hover:bg-muted"
        }`}
      >
        <Menu className="size-3.5 sm:size-4" />
        <span className="hidden sm:inline">MENU</span>
        <Badge
          variant="outline"
          className={`text-[0.5rem] retro py-0 px-1 border-foreground/40 ml-0.5 ${
            shown ? "bg-background text-foreground" : "bg-card text-foreground"
          }`}
        >
          {savedTeamsCount}/12
        </Badge>
      </Button>

      {/* Retro Dropdown Panel (Start Menu Style) */}
      {shown && (
        <div
          role="region"
          id="main-menu-options"
          aria-label="Opções do menu principal"
          className="absolute right-0 top-full z-50 mt-2 max-h-[min(32rem,calc(100dvh-5.5rem))] w-[min(20rem,calc(100vw-2.75rem))] overflow-y-auto border-4 border-foreground bg-card p-3 text-card-foreground shadow-2xl animate-in fade-in zoom-in-95"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-2 mb-2 border-b-2 border-foreground/30">
            <div className="flex items-center gap-1.5">
              <Image
                src="/pokeball-pixel.svg"
                alt=""
                width={16}
                height={16}
                className="pixelated size-4"
              />
              <span className="text-[0.625rem] retro font-bold tracking-wider text-foreground">
                START MENU
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 hover:bg-muted text-muted-foreground hover:text-foreground text-xs"
              aria-label="Fechar menu"
            >
              <X className="size-3.5" />
            </button>
          </div>

          <div className="flex flex-col gap-2.5">
            {/* 1. Biblioteca de Times */}
            <div>
              <p className="px-1 text-[0.5rem] retro text-muted-foreground uppercase mb-1">
                GERENCIAMENTO
              </p>
              <button
                type="button"
                onClick={() => {
                  playRetroSelectSound();
                  setOpen(false);
                  onOpenLibrary();
                }}
                className="flex w-full cursor-pointer items-center justify-between gap-2 border-2 border-foreground/60 bg-background p-2 text-left transition-all hover:border-foreground hover:bg-muted active:scale-95"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <FolderOpen className="size-4 shrink-0 text-yellow-500" />
                  <span className="min-w-0 text-[0.625rem] leading-snug font-bold retro">BIBLIOTECA</span>
                </div>
                <Badge className="text-[0.5rem] retro py-0 px-1.5 bg-primary text-primary-foreground">
                  {savedTeamsCount}/12
                </Badge>
              </button>
              <button
                type="button"
                onClick={() => {
                  playRetroSelectSound();
                  setOpen(false);
                  onOpenBox();
                }}
                data-tour="box"
                className="mt-1.5 flex w-full cursor-pointer items-center justify-between gap-2 border-2 border-foreground/60 bg-background p-2 text-left transition-all hover:border-foreground hover:bg-muted active:scale-95"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <Box className="size-4 shrink-0 text-yellow-500" />
                  <span className="min-w-0 text-[0.625rem] leading-snug font-bold retro">MINHA BOX</span>
                </div>
                <Badge className="text-[0.5rem] retro py-0 px-1.5 bg-primary text-primary-foreground">
                  {boxCount}
                </Badge>
              </button>
              {onOpenTrainerPicker && (
                <button
                  type="button"
                  onClick={() => {
                    playRetroSelectSound();
                    setOpen(false);
                    onOpenTrainerPicker();
                  }}
                  data-tour="trainer"
                  className="mt-1.5 flex w-full cursor-pointer items-center justify-between gap-2 border-2 border-foreground/60 bg-background p-2 text-left transition-all hover:border-foreground hover:bg-muted active:scale-95"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <User className="size-4 shrink-0 text-yellow-500" />
                    <span className="min-w-0 text-[0.625rem] leading-snug font-bold retro">TROCAR TREINADOR</span>
                  </div>
                </button>
              )}
            </div>

            {/* Divisor */}
            <div className="h-0.5 bg-foreground/20" />

            {/* 2. Áudio & Configurações */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-1 px-1">
                <Sliders className="size-3 text-muted-foreground" />
                <p className="text-[0.5rem] retro text-muted-foreground uppercase">
                  ÁUDIO & CONFIGURAÇÕES
                </p>
              </div>

              {/* SFX Toggle & Slider */}
              <div className="flex flex-col gap-1 border border-foreground/30 bg-muted/20 p-2">
                <button
                  type="button"
                  onClick={toggleSfx}
                  className={`flex w-full flex-wrap items-center justify-between gap-1 border-2 px-2 py-1.5 text-[0.5625rem] retro transition-all cursor-pointer ${
                    sfxEnabled
                      ? "border-emerald-600 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 font-bold"
                      : "border-border bg-background text-muted-foreground"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    {sfxEnabled ? (
                      <Volume2 className="size-3.5 text-emerald-500" />
                    ) : (
                      <VolumeX className="size-3.5" />
                    )}
                    EFEITOS SONOROS
                  </span>
                  <span className="text-[0.5rem] uppercase">
                    {sfxEnabled ? "LIGADO" : "DESLIGADO"}
                  </span>
                </button>

                <div className="flex items-center gap-2 px-1 pt-1">
                  <span className="text-[0.5rem] retro text-muted-foreground">VOL</span>
                  <input
                    type="range"
                    aria-label="Volume dos efeitos sonoros"
                    min={0}
                    max={100}
                    value={sfxLevel}
                    onChange={(e) => handleSfxVolume(Number(e.target.value))}
                    className="h-2 flex-1 cursor-pointer accent-primary"
                  />
                  <span className="text-[0.5rem] font-mono tabular-nums text-muted-foreground w-6 text-right">
                    {sfxLevel}
                  </span>
                </div>
              </div>

              {/* BGM Toggle & Slider */}
              <div className="flex flex-col gap-1 border border-foreground/30 bg-muted/20 p-2">
                <button
                  type="button"
                  onClick={toggleBgm}
                  className={`flex w-full flex-wrap items-center justify-between gap-1 border-2 px-2 py-1.5 text-[0.5625rem] retro transition-all cursor-pointer ${
                    bgmEnabled
                      ? "border-yellow-600 bg-yellow-600/10 text-yellow-700 dark:text-yellow-400 font-bold"
                      : "border-border bg-background text-muted-foreground"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    {bgmEnabled ? (
                      <Volume2 className="size-3.5 animate-bounce text-yellow-500" />
                    ) : (
                      <VolumeX className="size-3.5" />
                    )}
                    MÚSICA 8-BIT (BGM)
                  </span>
                  <span className="text-[0.5rem] uppercase">
                    {bgmEnabled ? "TOCANDO" : "MUTADO"}
                  </span>
                </button>

                <div className="flex items-center gap-2 px-1 pt-1">
                  <span className="text-[0.5rem] retro text-muted-foreground">VOL</span>
                  <input
                    type="range"
                    aria-label="Volume da música de fundo"
                    min={0}
                    max={100}
                    value={bgmLevel}
                    onChange={(e) => handleBgmVolume(Number(e.target.value))}
                    className="h-2 flex-1 cursor-pointer accent-yellow-400"
                  />
                  <span className="text-[0.5rem] font-mono tabular-nums text-muted-foreground w-6 text-right">
                    {bgmLevel}
                  </span>
                </div>
              </div>

              {/* Tema Visual (Claro / Escuro) */}
              <div className="flex flex-col gap-1 border border-foreground/30 bg-muted/20 p-2">
                <button
                  type="button"
                  onClick={() => {
                    playRetroSelectSound();
                    toggleTheme();
                  }}
                  className="flex w-full flex-wrap items-center justify-between gap-1 border-2 border-foreground/60 bg-background px-2 py-1.5 text-[0.5625rem] retro transition-all cursor-pointer hover:bg-muted"
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    {theme === "dark" ? (
                      <Moon className="size-3.5 text-indigo-400" />
                    ) : (
                      <Sun className="size-3.5 text-amber-500" />
                    )}
                    TEMA VISUAL
                  </span>
                  <span className="text-[0.5rem] uppercase font-bold">
                    {theme === "dark" ? "ESCURO" : "CLARO"}
                  </span>
                </button>
              </div>
              {onReplayTour && (
                <button
                  type="button"
                  onClick={() => {
                    playRetroSelectSound();
                    setOpen(false);
                    onReplayTour();
                  }}
                  className="flex w-full items-center justify-between border-2 border-foreground/60 bg-background px-2 py-1.5 text-[0.5625rem] retro text-foreground transition-all cursor-pointer hover:bg-muted"
                >
                  <span className="flex items-center gap-1.5">
                    <CircleHelp className="size-3.5 text-yellow-500" />
                    VER TUTORIAL
                  </span>
                </button>
              )}
            </div>

            {/* Divisor */}
            <div className="h-0.5 bg-foreground/20" />

            {/* 3. Encerrar Sessão (Sair) */}
            <div>
              <button
                type="button"
                onClick={() => {
                  playRetroSelectSound();
                  setOpen(false);
                  onSignOut?.();
                }}
                className="flex items-center justify-center gap-2 w-full border-2 border-destructive bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground hover:border-destructive-foreground p-2 text-center text-[0.5625rem] retro transition-all active:scale-95 cursor-pointer font-bold"
              >
                <LogOut className="size-3.5" />
                <span>ENCERRAR SESSÃO</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
