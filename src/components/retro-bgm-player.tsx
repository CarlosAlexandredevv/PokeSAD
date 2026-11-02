"use client";

import { useEffect, useRef, useState } from "react";
import { LogOut, Settings, Volume2, VolumeX } from "lucide-react";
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
} from "@/features/audio/sound-effects";
import { authClient } from "@/lib/auth-client";

export function RetroBgmPlayer({
  sfxOn,
  bgmOn,
  sfxVolume,
  bgmVolume,
}: {
  sfxOn: boolean;
  bgmOn: boolean;
  sfxVolume: number;
  bgmVolume: number;
}) {
  const [isPlaying, setIsPlaying] = useState(bgmOn);
  const [sfxEnabled, setSfxEnabled] = useState(sfxOn);
  const [sfxLevel, setSfxLevel] = useState(sfxVolume);
  const [bgmLevel, setBgmLevel] = useState(bgmVolume);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const { data: session } = authClient.useSession();

  useEffect(() => {
    retroBgm.setVolume(bgmVolume);
  }, [bgmVolume]);

  useEffect(() => {
    const unsubscribe = retroBgm.subscribe((playing) => {
      setIsPlaying(playing);
    });

    if (!bgmOn) {
      return unsubscribe;
    }

    const start = () => {
      if (!soundCookieEnabled(BGM_COOKIE)) return;
      retroBgm.start();
    };

    start();
    window.addEventListener("pointerdown", start, { once: true });
    window.addEventListener("keydown", start, { once: true });

    return () => {
      unsubscribe();
      window.removeEventListener("pointerdown", start);
      window.removeEventListener("keydown", start);
    };
  }, [bgmOn]);

  useEffect(() => {
    if (!open) return;

    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        rootRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
      }
    };

    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // No celular autenticado, os controles ficam na aba Ajustes.
  // No desktop e antes do login, CONFIG permanece disponível no cabeçalho.
  return (
    <div
      ref={rootRef}
      className={`relative z-50 shrink-0 justify-end ${session ? "hidden lg:flex" : "flex"}`}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls="app-settings"
        onClick={(e) => {
          e.stopPropagation();
          playRetroSelectSound();
          setOpen((current) => !current);
        }}
        className={`inline-flex items-center gap-2 border-2 px-2.5 py-1.5 text-[0.5625rem] retro shadow-lg transition-all active:scale-95 cursor-pointer sm:px-3 sm:py-2 sm:text-[0.625rem] ${
          open
            ? "border-foreground bg-foreground text-background shadow-yellow-500/20"
            : "border-border bg-background text-foreground hover:bg-muted"
        }`}
      >
        <Settings className="size-3.5 text-yellow-400" />
        <span>CONFIG</span>
      </button>

      {open && (
        <div
          id="app-settings"
          role="region"
          aria-label="Configurações de áudio"
          className="absolute right-0 top-full mt-1 flex w-[min(18rem,calc(100vw-2.75rem))] max-w-[calc(100vw-2.75rem)] flex-col gap-2 border-4 border-foreground bg-card p-2 shadow-xl"
        >
          <p className="px-0.5 text-[0.5rem] retro text-muted-foreground">CONFIGURAÇÕES</p>
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                const next = !sfxEnabled;
                writeSoundCookie(SFX_COOKIE, next);
                setSfxEnabled(next);
                if (next) playRetroSelectSound();
              }}
              className={`relative inline-flex w-full items-center gap-2 border-2 px-2.5 py-1.5 text-[0.5625rem] retro shadow-lg transition-all active:scale-95 cursor-pointer sm:px-3 sm:py-2 sm:text-[0.625rem] ${
                sfxEnabled
                  ? "border-foreground bg-foreground text-background shadow-yellow-500/20"
                  : "border-border bg-background text-foreground hover:bg-muted"
              }`}
              title={sfxEnabled ? "Desligar efeitos sonoros" : "Ligar efeitos sonoros"}
              aria-pressed={sfxEnabled}
            >
              {sfxEnabled ? (
                <>
                  <Volume2 className="size-3.5 text-yellow-400" />
                  <span>EFEITOS: LIGADO</span>
                </>
              ) : (
                <>
                  <VolumeX className="size-3.5 text-muted-foreground" />
                  <span>EFEITOS: DESLIGADO</span>
                </>
              )}
            </button>
            <VolumeSlider
              label="Volume dos efeitos"
              value={sfxLevel}
              onChange={(value) => {
                setSfxLevel(value);
                writeSoundVolume(SFX_VOL_COOKIE, value);
              }}
              onCommit={() => {
                if (sfxEnabled) playRetroSelectSound();
              }}
            />
          </div>
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                const next = !isPlaying;
                writeSoundCookie(BGM_COOKIE, next);
                retroBgm.toggle();
              }}
              className={`relative inline-flex w-full items-center gap-2 border-2 px-2.5 py-1.5 text-[0.5625rem] retro shadow-lg transition-all active:scale-95 cursor-pointer sm:px-3 sm:py-2 sm:text-[0.625rem] ${
                isPlaying
                  ? "border-foreground bg-foreground text-background shadow-yellow-500/20"
                  : "border-border bg-background text-foreground hover:bg-muted"
              }`}
              title={isPlaying ? "Mutar música de fundo" : "Tocar música 8-Bit"}
            >
              {isPlaying ? (
                <>
                  <Volume2 className="size-3.5 animate-bounce text-yellow-400" />
                  <span>8-BIT BGM: ON</span>
                </>
              ) : (
                <>
                  <VolumeX className="size-3.5 text-muted-foreground" />
                  <span>8-BIT BGM: MUTADO</span>
                </>
              )}
            </button>
            <VolumeSlider
              label="Volume da música"
              value={bgmLevel}
              onChange={(value) => {
                setBgmLevel(value);
                writeSoundVolume(BGM_VOL_COOKIE, value);
                retroBgm.setVolume(value);
              }}
            />
          </div>
          {session ? (
            <button
              type="button"
              onClick={() => void authClient.signOut()}
              className="inline-flex w-full items-center justify-center gap-2 border-2 border-foreground bg-background px-3 py-2 text-[0.625rem] retro text-foreground shadow-md transition-all hover:bg-muted active:scale-95 cursor-pointer"
            >
              <LogOut className="size-3.5" />
              SAIR
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}

function VolumeSlider({
  label,
  value,
  onChange,
  onCommit,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  onCommit?: () => void;
}) {
  return (
    <label className="flex w-full items-center gap-1.5 border-2 border-border bg-background/95 px-2 py-1 shadow-lg">
      <span className="shrink-0 text-[0.5rem] retro text-muted-foreground">VOL</span>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        onPointerDown={(e) => e.stopPropagation()}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={onCommit}
        onKeyUp={onCommit}
        className="h-3 min-w-0 flex-1 cursor-pointer accent-yellow-400"
      />
      <span className="shrink-0 text-right text-[0.5rem] retro tabular-nums">{value}</span>
    </label>
  );
}
