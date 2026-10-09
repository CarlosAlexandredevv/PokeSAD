"use client";

import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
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

  return (
    <div className="relative z-50 flex shrink-0 items-start justify-end gap-2">
      <div className="flex w-max flex-col gap-1">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            const next = !sfxEnabled;
            writeSoundCookie(SFX_COOKIE, next);
            setSfxEnabled(next);
            if (next) playRetroSelectSound();
          }}
          className={`relative inline-flex w-full items-center gap-2 text-[9px] sm:text-[10px] retro py-1.5 sm:py-2 px-2.5 sm:px-3 shadow-lg transition-all active:scale-95 cursor-pointer border-2 ${
            sfxEnabled
              ? "bg-foreground text-background border-foreground shadow-yellow-500/20"
              : "bg-background text-foreground border-border hover:bg-muted"
          }`}
          title={sfxEnabled ? "Desligar efeitos sonoros" : "Ligar efeitos sonoros"}
          aria-pressed={sfxEnabled}
        >
          {sfxEnabled ? (
            <>
              <Volume2 className="size-3.5 text-yellow-400" />
              <span className="hidden sm:inline">EFEITOS: LIGADO</span>
              <span className="sm:hidden">FX</span>
            </>
          ) : (
            <>
              <VolumeX className="size-3.5 text-muted-foreground" />
              <span className="hidden sm:inline">EFEITOS: DESLIGADO</span>
              <span className="sm:hidden">FX</span>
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
      <div className="flex w-max flex-col gap-1">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            const next = !isPlaying;
            writeSoundCookie(BGM_COOKIE, next);
            retroBgm.toggle();
          }}
          className={`relative inline-flex w-full items-center gap-2 text-[9px] sm:text-[10px] retro py-1.5 sm:py-2 px-2.5 sm:px-3 shadow-lg transition-all active:scale-95 cursor-pointer border-2 ${
            isPlaying
              ? "bg-foreground text-background border-foreground shadow-yellow-500/20"
              : "bg-background text-foreground border-border hover:bg-muted"
          }`}
          title={isPlaying ? "Mutar música de fundo" : "Tocar música 8-Bit"}
        >
          {isPlaying ? (
            <>
              <Volume2 className="size-3.5 animate-bounce text-yellow-400" />
              <span className="hidden sm:inline">8-BIT BGM: ON</span>
              <span className="sm:hidden">ON</span>
            </>
          ) : (
            <>
              <VolumeX className="size-3.5 text-muted-foreground" />
              <span className="hidden sm:inline">8-BIT BGM: MUTADO</span>
              <span className="sm:hidden">MUDO</span>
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
      <span className="shrink-0 text-[8px] retro text-muted-foreground">VOL</span>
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
      <span className="shrink-0 text-right text-[8px] retro tabular-nums">{value}</span>
    </label>
  );
}
