"use client";

import { useEffect, useRef, useState } from "react";
import { LogOut, Volume2, VolumeX } from "lucide-react";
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
import { startGoogleSignIn } from "@/components/google-sign-in";
import {
  GUEST_CHANGE_EVENT,
  clearGuestState,
  readGuestState,
} from "@/features/guest/state";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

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
  const [guestOn, setGuestOn] = useState(
    () => typeof window !== "undefined" && readGuestState() !== null,
  );
  const [googleError, setGoogleError] = useState<string | null>(null);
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
    function syncGuest() {
      setGuestOn(readGuestState() !== null);
    }
    syncGuest();
    window.addEventListener(GUEST_CHANGE_EVENT, syncGuest);
    return () => window.removeEventListener(GUEST_CHANGE_EVENT, syncGuest);
  }, []);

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

  return (
    <div
      ref={rootRef}
      className={`relative z-50 shrink-0 justify-end ${session || guestOn ? "hidden lg:flex" : "flex"}`}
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
        className={cn(
          "v3-font-pixel inline-flex min-h-10 cursor-pointer items-center justify-center rounded-none border-4 border-v3-ink px-3 py-1.5 text-[0.8125rem] font-bold tracking-[0.08em] uppercase transition-transform active:translate-y-0.5 sm:text-[0.875rem]",
          open
            ? "bg-v3-gold text-v3-ink v3-bevel-gold"
            : "bg-v3-cream text-v3-ink v3-bevel-cream hover:bg-v3-cream-2",
        )}
      >
        <span>CONFIG</span>
      </button>

      {open && (
        <div
          id="app-settings"
          role="region"
          aria-label="Configurações"
          data-slot="v3-panel"
          className="absolute right-0 top-full mt-2 flex w-[min(19rem,calc(100vw-2rem))] max-w-[calc(100vw-2rem)] flex-col gap-2.5 rounded-none border-4 border-v3-ink bg-v3-cream p-3 text-v3-ink v3-bevel-cream"
        >
          <p className="v3-font-pixel border-b-2 border-v3-ink/20 pb-1.5 text-[0.875rem] font-bold tracking-[0.08em] uppercase text-v3-ink">
            CONFIGURAÇÕES
          </p>

          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                const next = !sfxEnabled;
                writeSoundCookie(SFX_COOKIE, next);
                setSfxEnabled(next);
                if (next) playRetroSelectSound();
              }}
              className={cn(
                "v3-font-pixel inline-flex w-full cursor-pointer items-center justify-between gap-2 rounded-none border-2 border-v3-ink px-2.5 py-1.5 text-[0.8125rem] font-bold uppercase tracking-[0.06em]",
                sfxEnabled
                  ? "bg-v3-green text-white"
                  : "bg-v3-cream-2 text-v3-ink",
              )}
              title={sfxEnabled ? "Desligar efeitos sonoros" : "Ligar efeitos sonoros"}
              aria-pressed={sfxEnabled}
            >
              <span className="flex items-center gap-1.5">
                {sfxEnabled ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
                <span>EFEITOS</span>
              </span>
              <span>{sfxEnabled ? "ON" : "OFF"}</span>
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

          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                const next = !isPlaying;
                writeSoundCookie(BGM_COOKIE, next);
                retroBgm.toggle();
              }}
              className={cn(
                "v3-font-pixel inline-flex w-full cursor-pointer items-center justify-between gap-2 rounded-none border-2 border-v3-ink px-2.5 py-1.5 text-[0.8125rem] font-bold uppercase tracking-[0.06em]",
                isPlaying
                  ? "bg-v3-gold text-v3-ink"
                  : "bg-v3-cream-2 text-v3-ink",
              )}
              title={isPlaying ? "Mutar música de fundo" : "Tocar música 8-Bit"}
              aria-pressed={isPlaying}
            >
              <span className="flex items-center gap-1.5">
                {isPlaying ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
                <span>8-BIT BGM</span>
              </span>
              <span>{isPlaying ? "ON" : "OFF"}</span>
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

          {session || guestOn ? (
            <div className="flex flex-col gap-1.5 pt-1 border-t-2 border-v3-ink/20">
              <button
                type="button"
                onClick={() => {
                  playRetroSelectSound();
                  setOpen(false);
                  window.dispatchEvent(new Event("pokesad-replay-tour"));
                }}
                className="v3-font-pixel inline-flex w-full cursor-pointer items-center justify-center rounded-none border-2 border-v3-ink bg-v3-cream-2 px-3 py-1.5 text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-v3-ink hover:bg-v3-gold"
              >
                VER TUTORIAL
              </button>
              {!session && guestOn ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      playRetroSelectSound();
                      setGoogleError(null);
                      void startGoogleSignIn().then((message) => {
                        if (message) setGoogleError(message);
                      });
                    }}
                    className="v3-font-pixel inline-flex w-full cursor-pointer items-center justify-center rounded-none border-2 border-v3-ink bg-v3-cream-2 px-3 py-1.5 text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-v3-ink hover:bg-v3-gold"
                  >
                    ENTRAR COM GOOGLE
                  </button>
                  {googleError ? (
                    <p role="alert" className="v3-caption text-center font-semibold text-v3-red">
                      {googleError}
                    </p>
                  ) : null}
                </>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  if (session) void authClient.signOut();
                  else clearGuestState();
                }}
                className="v3-font-pixel inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none border-2 border-v3-ink bg-v3-red px-3 py-2 text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-white hover:brightness-110"
              >
                <LogOut className="size-4" />
                <span>ENCERRAR SESSÃO</span>
              </button>
            </div>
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
    <label className="flex w-full items-center gap-2 rounded-none border-2 border-v3-ink bg-white px-2.5 py-1.5">
      <span className="v3-font-pixel shrink-0 text-[0.75rem] font-bold uppercase tracking-[0.06em] text-v3-ink-2">
        VOL
      </span>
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
        className="h-3 min-w-0 flex-1 cursor-pointer accent-v3-blue"
      />
      <span className="v3-font-mono w-7 shrink-0 text-right text-[0.75rem] font-semibold tabular-nums text-v3-ink">
        {value}
      </span>
    </label>
  );
}
