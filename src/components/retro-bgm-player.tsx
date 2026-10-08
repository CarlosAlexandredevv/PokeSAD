"use client";

import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { retroBgm } from "@/lib/retro-bgm-engine";
import {
  BGM_COOKIE,
  SFX_COOKIE,
  playRetroSelectSound,
  soundCookieEnabled,
  writeSoundCookie,
} from "@/lib/sound-effects";

export function RetroBgmPlayer({ sfxOn, bgmOn }: { sfxOn: boolean; bgmOn: boolean }) {
  const [isPlaying, setIsPlaying] = useState(bgmOn);
  const [sfxEnabled, setSfxEnabled] = useState(sfxOn);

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
    <div className="fixed top-3 right-3 sm:top-4 sm:right-4 z-50 flex items-center gap-2">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          const next = !sfxEnabled;
          writeSoundCookie(SFX_COOKIE, next);
          setSfxEnabled(next);
          if (next) playRetroSelectSound();
        }}
        className={`relative inline-flex items-center gap-2 text-[9px] sm:text-[10px] retro py-1.5 sm:py-2 px-2.5 sm:px-3 shadow-lg transition-all active:scale-95 cursor-pointer border-2 ${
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
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          const next = !isPlaying;
          writeSoundCookie(BGM_COOKIE, next);
          retroBgm.toggle();
        }}
        className={`relative inline-flex items-center gap-2 text-[9px] sm:text-[10px] retro py-1.5 sm:py-2 px-2.5 sm:px-3 shadow-lg transition-all active:scale-95 cursor-pointer border-2 ${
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
    </div>
  );
}
