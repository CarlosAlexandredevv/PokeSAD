"use client";

import { useEffect, useState } from "react";
import {
  Sun,
  Moon,
  Sparkles,
  RotateCcw,
  Volume2,
  VolumeX,
  LogOut,
  Accessibility,
} from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { useAccessibility } from "@/components/accessibility-provider";
import { GovBrContrastIcon } from "@/components/accessibility-toolbar";
import { TrainerSprite } from "@/components/trainer-sprite";
import type { TrainerDefinition } from "@/features/trainers/trainers";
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

export type MobileSettingsScreenProps = {
  userName: string;
  trainer?: TrainerDefinition;
  onOpenTrainerPicker?: () => void;
  onSignOut?: () => void;
};

export function MobileSettingsScreen({
  userName,
  trainer,
  onOpenTrainerPicker,
  onSignOut,
}: MobileSettingsScreenProps) {
  const { theme, toggleTheme } = useTheme();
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
    <div className="flex h-full min-h-0 flex-col bg-background p-4 pb-28 overflow-y-auto animate-in fade-in duration-200">
      <div className="mb-4">
        <span className="text-[0.625rem] font-semibold tracking-wider text-muted-foreground uppercase">
          CONFIGURAÇÕES DO SISTEMA
        </span>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Ajustes & Acessibilidade
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Personalize sua experiência visual, sonora e de suporte à decisão.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {/* 1. Treinador Selecionado */}
        {trainer && (
          <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 shadow-xs">
            <span className="text-[0.625rem] font-bold tracking-wider text-muted-foreground uppercase">
              SEU PERFIL
            </span>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-background shadow-xs">
                  <TrainerSprite trainer={trainer} scale={0.75} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-foreground">
                    {userName}
                  </h3>
                  <p className="text-xs text-muted-foreground font-medium">
                    Treinador {trainer.name}
                  </p>
                </div>
              </div>
              {onOpenTrainerPicker && (
                <button
                  type="button"
                  onClick={() => {
                    playRetroSelectSound();
                    onOpenTrainerPicker();
                  }}
                  className="min-h-[44px] cursor-pointer rounded-xl border border-border bg-muted/50 px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted active:scale-95 transition-all"
                >
                  Trocar
                </button>
              )}
            </div>
          </section>
        )}

        {/* 2. Tema & Aparência */}
        <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
          <span className="text-[0.625rem] font-bold tracking-wider text-muted-foreground uppercase">
            TEMA VISUAL
          </span>
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-foreground">Tema do Sistema</p>
              <p className="text-xs text-muted-foreground">Alternar entre claro e escuro</p>
            </div>
            <button
              type="button"
              onClick={() => {
                playRetroSelectSound();
                toggleTheme();
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-muted/60 px-3.5 py-2 text-xs font-semibold text-foreground cursor-pointer hover:bg-muted active:scale-95 transition-all"
            >
              {theme === "dark" ? (
                <>
                  <Moon className="size-4 text-primary" />
                  <span>Modo Escuro</span>
                </>
              ) : (
                <>
                  <Sun className="size-4 text-amber-500" />
                  <span>Modo Claro</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* 3. Acessibilidade */}
        <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[0.625rem] font-bold tracking-wider text-muted-foreground uppercase">
              RECURSOS DE ACESSIBILIDADE
            </span>
            {isCustomized && (
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1 text-[0.625rem] font-bold text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <RotateCcw className="size-3" />
                <span>Restaurar padrões</span>
              </button>
            )}
          </div>

          {/* Alto Contraste */}
          <div className="flex items-center justify-between gap-2 py-1 border-b border-border/50">
            <div>
              <p className="text-sm font-semibold text-foreground">Alto Contraste</p>
              <p className="text-xs text-muted-foreground">Fundo preto puro e bordas nítidas</p>
            </div>
            <button
              type="button"
              aria-pressed={highContrast}
              onClick={() => update({ highContrast: !highContrast })}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer transition-all ${
                highContrast
                  ? "border-white bg-white text-black font-bold shadow-xs"
                  : "border-border bg-muted/50 text-foreground hover:bg-muted"
              }`}
            >
              <GovBrContrastIcon className="size-3.5" />
              <span>{highContrast ? "Ativo" : "Desativado"}</span>
            </button>
          </div>

          {/* Tamanho da Fonte */}
          <div className="flex items-center justify-between gap-2 py-1 border-b border-border/50">
            <div>
              <p className="text-sm font-semibold text-foreground">Tamanho do Texto</p>
              <p className="text-xs text-muted-foreground">Ampliação até 200%</p>
            </div>
            <div className="inline-flex items-center rounded-xl border border-border bg-background p-1">
              <button
                type="button"
                disabled={textScale <= 100}
                onClick={() => update({ textScale: Math.max(100, textScale - 25) })}
                className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-sm font-bold text-foreground hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed"
                aria-label="Diminuir texto"
              >
                A−
              </button>
              <span className="w-12 text-center text-xs font-bold tabular-nums text-foreground">
                {textScale}%
              </span>
              <button
                type="button"
                disabled={textScale >= 200}
                onClick={() => update({ textScale: Math.min(200, textScale + 25) })}
                className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-sm font-bold text-foreground hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed"
                aria-label="Aumentar texto"
              >
                A+
              </button>
            </div>
          </div>

          {/* Redução de Estímulos */}
          <div className="flex items-center justify-between gap-2 py-1">
            <div>
              <p className="text-sm font-semibold text-foreground">Reduzir Estímulos</p>
              <p className="text-xs text-muted-foreground">Desativa animações e usa imagens estáticas</p>
            </div>
            <button
              type="button"
              aria-pressed={motionReduced}
              onClick={() => update({ reduceMotion: !reduceMotion })}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer transition-all ${
                motionReduced
                  ? "border-emerald-600 bg-emerald-600/20 text-emerald-700 dark:text-emerald-400 font-bold"
                  : "border-border bg-muted/50 text-foreground hover:bg-muted"
              }`}
            >
              <Sparkles className="size-3.5" />
              <span>{motionReduced ? "Ativo" : "Desativado"}</span>
            </button>
          </div>
        </section>

        {/* 4. Áudio & Efeitos Sonoros */}
        <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
          <span className="text-[0.625rem] font-bold tracking-wider text-muted-foreground uppercase">
            ÁUDIO & MÚSICA
          </span>

          {/* SFX */}
          <div className="flex flex-col gap-2 pb-2 border-b border-border/50">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-foreground">Efeitos Sonoros</span>
              <button
                type="button"
                onClick={toggleSfx}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-all ${
                  sfxEnabled
                    ? "border-emerald-600 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400"
                    : "border-border bg-muted/40 text-muted-foreground"
                }`}
              >
                {sfxEnabled ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
                <span>{sfxEnabled ? "Ligado" : "Desligado"}</span>
              </button>
            </div>
            {sfxEnabled && (
              <div className="flex items-center gap-2 pt-1">
                <span className="text-[0.6875rem] font-medium text-muted-foreground w-8">Vol</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={sfxLevel}
                  onChange={(e) => handleSfxVolume(Number(e.target.value))}
                  className="h-2 flex-1 cursor-pointer accent-primary"
                  aria-label="Volume dos efeitos sonoros"
                />
                <span className="text-xs font-mono tabular-nums text-muted-foreground w-8 text-right">
                  {sfxLevel}%
                </span>
              </div>
            )}
          </div>

          {/* BGM */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-foreground">Música Retrô (BGM)</span>
              <button
                type="button"
                onClick={toggleBgm}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-all ${
                  bgmEnabled
                    ? "border-yellow-600 bg-yellow-600/10 text-yellow-700 dark:text-yellow-400"
                    : "border-border bg-muted/40 text-muted-foreground"
                }`}
              >
                {bgmEnabled ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
                <span>{bgmEnabled ? "Ligado" : "Desligado"}</span>
              </button>
            </div>
            {bgmEnabled && (
              <div className="flex items-center gap-2 pt-1">
                <span className="text-[0.6875rem] font-medium text-muted-foreground w-8">Vol</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={bgmLevel}
                  onChange={(e) => handleBgmVolume(Number(e.target.value))}
                  className="h-2 flex-1 cursor-pointer accent-primary"
                  aria-label="Volume da música de fundo"
                />
                <span className="text-xs font-mono tabular-nums text-muted-foreground w-8 text-right">
                  {bgmLevel}%
                </span>
              </div>
            )}
          </div>
        </section>

        {/* 5. VLibras Information Banner */}
        <section className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600 dark:text-blue-400">
              <Accessibility className="size-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Tradução em Libras</p>
              <p className="text-xs text-muted-foreground">
                Botão flutuante oficial do VLibras ativo na lateral direita da tela.
              </p>
            </div>
          </div>
        </section>

        {/* 6. Logout Button */}
        {onSignOut && (
          <div className="pt-2">
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/5 text-xs font-semibold text-red-600 hover:bg-red-500/10 dark:text-red-400 cursor-pointer transition-all active:scale-98"
            >
              <LogOut className="size-4" />
              <span>Sair da conta</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
