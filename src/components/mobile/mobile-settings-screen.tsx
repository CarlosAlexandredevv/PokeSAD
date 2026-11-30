"use client";

import { useEffect, useState } from "react";
import {
  Sparkles,
  RotateCcw,
  Volume2,
  VolumeX,
  LogOut,
  Accessibility,
} from "lucide-react";
import { useAccessibility } from "@/components/accessibility-provider";
import { GovBrContrastIcon } from "@/components/accessibility-toolbar";
import { TrainerSprite } from "@/components/trainer-sprite";
import { Button } from "@/components/ui/8bit/button";
import { V3Panel } from "@/components/ui/8bit/v3-panel";
import type { TrainerDefinition } from "@/features/trainers/trainers";
import { retroBgm } from "@/features/audio/retro-bgm-engine";
import { startGoogleSignIn } from "@/components/google-sign-in";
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

export type MobileSettingsScreenProps = {
  userName: string;
  trainer?: TrainerDefinition;
  onOpenTrainerPicker?: () => void;
  onSignOut?: () => void;
  showGoogleSignIn?: boolean;
};

export function MobileSettingsScreen({
  userName,
  trainer,
  onOpenTrainerPicker,
  onSignOut,
  showGoogleSignIn,
}: MobileSettingsScreenProps) {
  const {
    highContrast,
    reduceMotion,
    motionReduced,
    textScale,
    isCustomized,
    update,
    reset,
  } = useAccessibility();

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
  const [googleError, setGoogleError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = retroBgm.subscribe((playing) => {
      setBgmEnabled(playing);
    });
    return () => unsubscribe();
  }, []);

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
    retroBgm.setVolume(val / 100);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-x-clip overflow-y-auto p-[min(1rem,3.5vw)] pb-20 text-v3-cream">
      <div className="mb-4">
        <span className="v3-font-pixel text-[0.75rem] font-bold tracking-[0.12em] uppercase text-v3-gold">
          CONFIGURAÇÕES DO SISTEMA
        </span>
        <h2 className="v3-title-panel mt-1 text-[min(1.125rem,5.2vw)] text-v3-cream">
          Ajustes &amp; Acessibilidade
        </h2>
        <p className="v3-caption mt-1 text-v3-cream/80">
          Personalize sua experiência sonora e de acessibilidade.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {/* 1. Perfil do Treinador */}
        {trainer && (
          <V3Panel tone="cream" className="p-[min(1rem,3vw)]">
            <span className="v3-font-pixel text-[0.75rem] font-bold uppercase text-v3-blue">
              SEU PERFIL
            </span>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-[min(100%,11rem)] flex-1 flex-wrap items-center gap-3">
                <div className="flex size-[56px] shrink-0 items-center justify-center overflow-hidden rounded-none border-2 border-dashed border-v3-ink-2/50 bg-v3-cream-2/50">
                  <TrainerSprite trainer={trainer} scale={0.7} />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="v3-font-pixel text-[1rem] font-bold text-v3-ink [overflow-wrap:anywhere]">
                    {userName}
                  </h3>
                  <p className="v3-caption text-[0.8125rem] text-v3-ink-2">
                    Treinador {trainer.name}
                  </p>
                </div>
              </div>
              {onOpenTrainerPicker && (
                <Button
                  type="button"
                  v3Tone="gold"
                  size="sm"
                  onClick={onOpenTrainerPicker}
                >
                  TROCAR
                </Button>
              )}
            </div>
          </V3Panel>
        )}

        {/* 2. Acessibilidade */}
        <V3Panel tone="cream" className="flex flex-col gap-3 p-[min(1rem,3vw)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="v3-font-pixel text-[0.75rem] font-bold uppercase text-v3-blue">
              ACESSIBILIDADE
            </span>
            {isCustomized && (
              <button
                type="button"
                onClick={reset}
                className="v3-font-pixel inline-flex cursor-pointer items-center gap-1 text-[0.75rem] font-bold uppercase text-v3-ink hover:underline"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>Restaurar</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-v3-cream-2 pb-3">
            <div className="min-w-[min(100%,10rem)] flex-1">
              <p className="v3-font-pixel text-[0.9375rem] font-bold text-v3-ink [overflow-wrap:anywhere]">
                Alto Contraste
              </p>
              <p className="v3-caption text-[0.75rem] text-v3-ink-2">
                Fundo preto puro e bordas nítidas
              </p>
            </div>
            <button
              type="button"
              aria-pressed={highContrast}
              onClick={() => update({ highContrast: !highContrast })}
              className={`v3-font-pixel inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-none border-2 border-v3-ink px-3 py-1.5 text-[0.75rem] font-bold uppercase ${
                highContrast
                  ? "bg-white text-black"
                  : "bg-v3-cream-2 text-v3-ink"
              }`}
            >
              <GovBrContrastIcon className="size-3.5" />
              <span>{highContrast ? "Ativo" : "Off"}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-v3-cream-2 pb-3">
            <div className="min-w-[min(100%,10rem)] flex-1">
              <p className="v3-font-pixel text-[0.9375rem] font-bold text-v3-ink [overflow-wrap:anywhere]">
                Tamanho do Texto
              </p>
              <p className="v3-caption text-[0.75rem] text-v3-ink-2">
                Ampliação até 200%
              </p>
            </div>
            <div className="inline-flex max-w-full shrink-0 items-center rounded-none border-2 border-v3-ink bg-white">
              <button
                type="button"
                disabled={textScale <= 100}
                onClick={() => update({ textScale: Math.max(100, textScale - 25) })}
                className="v3-font-pixel flex min-h-9 min-w-9 cursor-pointer items-center justify-center border-r-2 border-v3-ink px-2 text-[0.875rem] font-bold text-v3-ink hover:bg-v3-cream-2 disabled:cursor-not-allowed disabled:opacity-35"
                aria-label="Diminuir texto"
              >
                A−
              </button>
              <span className="v3-font-mono min-w-[3.25rem] px-1 text-center text-[0.8125rem] font-bold tabular-nums text-v3-ink">
                {textScale}%
              </span>
              <button
                type="button"
                disabled={textScale >= 200}
                onClick={() => update({ textScale: Math.min(200, textScale + 25) })}
                className="v3-font-pixel flex min-h-9 min-w-9 cursor-pointer items-center justify-center border-l-2 border-v3-ink px-2 text-[0.875rem] font-bold text-v3-ink hover:bg-v3-cream-2 disabled:cursor-not-allowed disabled:opacity-35"
                aria-label="Aumentar texto"
              >
                A+
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-[min(100%,10rem)] flex-1">
              <p className="v3-font-pixel text-[0.9375rem] font-bold text-v3-ink [overflow-wrap:anywhere]">
                Reduzir Estímulos
              </p>
              <p className="v3-caption text-[0.75rem] text-v3-ink-2">
                Sprites estáticos sem animação
              </p>
            </div>
            <button
              type="button"
              aria-pressed={motionReduced}
              onClick={() => update({ reduceMotion: !reduceMotion })}
              className={`v3-font-pixel inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-none border-2 border-v3-ink px-3 py-1.5 text-[0.75rem] font-bold uppercase ${
                motionReduced
                  ? "bg-v3-green text-white"
                  : "bg-v3-cream-2 text-v3-ink"
              }`}
            >
              <Sparkles className="size-3.5" aria-hidden="true" />
              <span>{motionReduced ? "Ativo" : "Off"}</span>
            </button>
          </div>
        </V3Panel>

        {/* 3. Áudio */}
        <V3Panel tone="cream" className="flex flex-col gap-3 p-[min(1rem,3vw)]">
          <span className="v3-font-pixel text-[0.75rem] font-bold uppercase text-v3-blue">
            ÁUDIO &amp; MÚSICA
          </span>

          <div className="flex flex-col gap-2 border-b-2 border-v3-cream-2 pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="v3-font-pixel min-w-[min(100%,9rem)] flex-1 text-[0.9375rem] font-bold text-v3-ink">
                Efeitos Sonoros
              </span>
              <button
                type="button"
                onClick={toggleSfx}
                className={`v3-font-pixel inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-none border-2 border-v3-ink px-3 py-1.5 text-[0.75rem] font-bold uppercase ${
                  sfxEnabled ? "bg-v3-green text-white" : "bg-v3-cream-2 text-v3-ink"
                }`}
              >
                {sfxEnabled ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
                <span>{sfxEnabled ? "Ligado" : "Desligado"}</span>
              </button>
            </div>
            {sfxEnabled && (
              <div className="flex items-center gap-2 pt-1">
                <span className="v3-font-pixel w-8 shrink-0 text-[0.75rem] font-bold text-v3-ink-2">
                  VOL
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={sfxLevel}
                  onChange={(e) => handleSfxVolume(Number(e.target.value))}
                  className="h-2 min-w-0 flex-1 cursor-pointer accent-v3-blue"
                  aria-label="Volume dos efeitos sonoros"
                />
                <span className="v3-font-mono min-w-[2.5rem] shrink-0 text-right text-[0.75rem] font-semibold tabular-nums text-v3-ink">
                  {sfxLevel}%
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="v3-font-pixel min-w-[min(100%,9rem)] flex-1 text-[0.9375rem] font-bold text-v3-ink">
                Música Retrô (BGM)
              </span>
              <button
                type="button"
                onClick={toggleBgm}
                className={`v3-font-pixel inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-none border-2 border-v3-ink px-3 py-1.5 text-[0.75rem] font-bold uppercase ${
                  bgmEnabled ? "bg-v3-gold text-v3-ink" : "bg-v3-cream-2 text-v3-ink"
                }`}
              >
                {bgmEnabled ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
                <span>{bgmEnabled ? "Ligado" : "Desligado"}</span>
              </button>
            </div>
            {bgmEnabled && (
              <div className="flex items-center gap-2 pt-1">
                <span className="v3-font-pixel w-8 shrink-0 text-[0.75rem] font-bold text-v3-ink-2">
                  VOL
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={bgmLevel}
                  onChange={(e) => handleBgmVolume(Number(e.target.value))}
                  className="h-2 min-w-0 flex-1 cursor-pointer accent-v3-blue"
                  aria-label="Volume da música de fundo"
                />
                <span className="v3-font-mono min-w-[2.5rem] shrink-0 text-right text-[0.75rem] font-semibold tabular-nums text-v3-ink">
                  {bgmLevel}%
                </span>
              </div>
            )}
          </div>
        </V3Panel>

        {/* 4. VLibras */}
        <V3Panel tone="cream" className="flex flex-wrap items-center gap-3 p-[min(1rem,3vw)]">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-none border-2 border-v3-ink bg-v3-blue text-white">
            <Accessibility className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-[min(100%,10rem)] flex-1">
            <p className="v3-font-pixel text-[0.9375rem] font-bold text-v3-ink">
              Tradução em Libras
            </p>
            <p className="v3-caption text-[0.75rem] text-v3-ink-2">
              Botão flutuante oficial do VLibras ativo na lateral direita da tela.
            </p>
          </div>
        </V3Panel>

        {/* 5. Conta */}
        {showGoogleSignIn ? (
          <div className="flex flex-col gap-2">
            <Button
              type="button"
              v3Tone="gold"
              size="lg"
              className="w-full"
              onClick={() => {
                setGoogleError(null);
                void startGoogleSignIn().then((message) => {
                  if (message) setGoogleError(message);
                });
              }}
            >
              ENTRAR COM GOOGLE
            </Button>
            {googleError ? (
              <p role="alert" className="v3-caption text-center font-semibold text-v3-red">
                {googleError}
              </p>
            ) : null}
          </div>
        ) : null}
        {onSignOut && (
          <Button
            type="button"
            v3Tone="red"
            size="lg"
            onClick={onSignOut}
            className="w-full"
          >
            <LogOut className="size-4" aria-hidden="true" />
            <span>ENCERRAR SESSÃO</span>
          </Button>
        )}
      </div>
    </div>
  );
}
