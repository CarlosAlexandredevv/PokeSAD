"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Image from "@/components/accessible-image";
import { ChevronLeft, ChevronRight, MapPin, Sparkles, Swords, UserCheck, X } from "lucide-react";
import { chooseTrainer } from "@/actions/trainer/choose";
import { Button } from "@/components/ui/8bit/button";
import { Badge } from "@/components/ui/8bit/badge";
import { TrainerSprite } from "@/components/trainer-sprite";
import { TRAINERS, type TrainerDefinition, type TrainerId } from "@/features/trainers/trainers";
import { playRetroConfirmSound, playRetroSelectSound } from "@/features/audio/sound-effects";

type TrainerPickerProps = {
  onChosen: () => void;
  onClose?: () => void;
  initialTrainerId?: TrainerId;
};

const REGIONS = ["TODAS", "KANTO", "JOHTO", "HOENN", "SINNOH", "UNOVA", "GALAR"] as const;
type RegionFilterOption = (typeof REGIONS)[number];

const REGION_THEMES: Record<string, { bg: string; text: string; border: string }> = {
  Kanto: {
    bg: "bg-rose-500/15 dark:bg-rose-500/20",
    text: "text-rose-700 dark:text-rose-300",
    border: "border-rose-600/40 dark:border-rose-400/40",
  },
  Johto: {
    bg: "bg-amber-500/15 dark:bg-amber-500/20",
    text: "text-amber-800 dark:text-amber-300",
    border: "border-amber-600/40 dark:border-amber-400/40",
  },
  Hoenn: {
    bg: "bg-emerald-500/15 dark:bg-emerald-500/20",
    text: "text-emerald-800 dark:text-emerald-300",
    border: "border-emerald-600/40 dark:border-emerald-400/40",
  },
  Sinnoh: {
    bg: "bg-cyan-500/15 dark:bg-cyan-500/20",
    text: "text-cyan-800 dark:text-cyan-300",
    border: "border-cyan-600/40 dark:border-cyan-400/40",
  },
  Unova: {
    bg: "bg-indigo-500/15 dark:bg-indigo-500/20",
    text: "text-indigo-800 dark:text-indigo-300",
    border: "border-indigo-600/40 dark:border-indigo-400/40",
  },
  Galar: {
    bg: "bg-pink-500/15 dark:bg-pink-500/20",
    text: "text-pink-800 dark:text-pink-300",
    border: "border-pink-600/40 dark:border-pink-400/40",
  },
};

export function TrainerPicker({ onChosen, onClose, initialTrainerId }: TrainerPickerProps) {
  const [selectedId, setSelectedId] = useState<TrainerId>(initialTrainerId ?? "red-gen3");
  const [regionFilter, setRegionFilter] = useState<RegionFilterOption>("TODAS");
  const [busyId, setBusyId] = useState<TrainerId | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  useEffect(() => {
    if (!onClose) return;
    const close = onClose;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      close();
    }
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [onClose]);

  const filteredTrainers = useMemo(() => {
    if (regionFilter === "TODAS") return TRAINERS;
    return TRAINERS.filter(
      (t) => t.region.toUpperCase() === regionFilter.toUpperCase(),
    );
  }, [regionFilter]);

  const selectedTrainer = useMemo(() => {
    const found = TRAINERS.find((t) => t.id === selectedId);
    return found ?? filteredTrainers[0] ?? TRAINERS[0];
  }, [selectedId, filteredTrainers]);

  const currentIndex = filteredTrainers.findIndex((t) => t.id === selectedTrainer.id);

  function handleSelectTrainer(trainer: TrainerDefinition) {
    playRetroSelectSound();
    setSelectedId(trainer.id);
    setError(null);
  }

  function handleFilterChange(region: RegionFilterOption) {
    playRetroSelectSound();
    setRegionFilter(region);
    setError(null);
    if (region !== "TODAS") {
      const match = TRAINERS.find(
        (t) => t.region.toUpperCase() === region.toUpperCase(),
      );
      if (match) {
        setSelectedId(match.id);
      }
    }
  }

  function navigatePrevious() {
    if (filteredTrainers.length <= 1) return;
    playRetroSelectSound();
    const nextIndex =
      currentIndex <= 0 ? filteredTrainers.length - 1 : currentIndex - 1;
    setSelectedId(filteredTrainers[nextIndex].id);
  }

  function navigateNext() {
    if (filteredTrainers.length <= 1) return;
    playRetroSelectSound();
    const nextIndex =
      currentIndex >= filteredTrainers.length - 1 ? 0 : currentIndex + 1;
    setSelectedId(filteredTrainers[nextIndex].id);
  }

  function confirmSelection() {
    playRetroConfirmSound();
    setBusyId(selectedTrainer.id);
    setError(null);
    startTransition(async () => {
      try {
        const result = await chooseTrainer(selectedTrainer.id);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        onChosen();
      } catch {
        setError("Não foi possível salvar o treinador.");
      } finally {
        setBusyId(null);
      }
    });
  }

  const regionTheme = REGION_THEMES[selectedTrainer.region] ?? {
    bg: "bg-muted",
    text: "text-foreground",
    border: "border-border",
  };
  const inModal = onClose !== undefined;

  return (
    <div
      className={
        inModal
          ? "flex h-full min-h-0 w-full flex-col gap-3 overflow-hidden px-2 py-2 sm:px-4 sm:py-3"
          : "mx-auto flex w-full max-w-lg flex-col gap-3 px-1 py-1 sm:px-2 sm:py-3"
      }
    >
      <div className="flex shrink-0 flex-col gap-3">
      {/* Header Retrô */}
      <header className={`relative flex flex-col items-center text-center gap-1 ${inModal ? "pr-10" : ""}`}>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute right-0 top-0 z-20 flex size-8 cursor-pointer items-center justify-center border-2 border-foreground bg-background text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
            aria-label="Fechar"
          >
            <X className="size-4" />
          </button>
        )}
        <div className="flex items-center gap-2">
          <Image
            src="/pokeball-pixel.svg"
            alt="Pokeball"
            width={18}
            height={18}
            className="pixelated size-4 sm:size-5 -rotate-6 animate-pulse"
          />
          <Badge
            variant="outline"
            className="max-w-full whitespace-normal bg-muted/40 px-2 py-1 text-center text-[0.5rem] leading-relaxed tracking-normal retro uppercase sm:text-[0.5625rem]"
          >
            {initialTrainerId ? "TROCAR TREINADOR" : "NOVO TREINADOR"}
          </Badge>
        </div>
        <h1 className="max-w-full px-2 text-center text-[0.75rem] leading-relaxed font-bold tracking-wide text-foreground retro sm:text-xl">
          {initialTrainerId ? "TROQUE SEU TREINADOR" : "ESCOLHA SEU TREINADOR"}
        </h1>
        <p className="text-[0.6875rem] sm:text-xs text-muted-foreground leading-tight max-w-sm">
          Selecione seu avatar oficial para comandar as recomendações e táticas na arena.
        </p>
      </header>

      {/* Filtros de região quebram linha; a rolagem fica só na ficha */}
      <div className="w-full min-w-0">
        <div className="flex flex-wrap items-center gap-1.5 py-1 px-0.5 text-[0.5625rem] retro">
          <span className="text-muted-foreground mr-0.5 text-[0.5rem] uppercase tracking-wider">
            Região:
          </span>
          {REGIONS.map((region) => {
            const active = regionFilter === region;
            const count =
              region === "TODAS"
                ? TRAINERS.length
                : TRAINERS.filter(
                    (t) => t.region.toUpperCase() === region.toUpperCase(),
                  ).length;
            return (
              <button
                key={region}
                type="button"
                onClick={() => handleFilterChange(region)}
                className={`px-2.5 py-1 border-2 cursor-pointer transition-colors uppercase flex items-center gap-1 ${
                  active
                    ? "bg-foreground text-background border-foreground font-bold shadow-sm"
                    : "bg-background text-muted-foreground border-border hover:text-foreground hover:border-foreground/50"
                }`}
              >
                <span>{region}</span>
                <span className="opacity-70 text-[0.5rem]">({count})</span>
              </button>
            );
          })}
        </div>
      </div>
      </div>

      <div
        className={
          inModal
            ? "flex min-h-0 flex-1 flex-col gap-3 overflow-x-hidden overflow-y-auto overscroll-contain"
            : "flex flex-col gap-3"
        }
      >

      {/* Trainer ID Card - O Card Principal Completo */}
      <div className="relative w-full border-3 border-foreground dark:border-ring bg-card text-card-foreground shadow-2xl p-3 sm:p-4 flex flex-col gap-3">
        {/* Top Badges do Card */}
        <div className="flex items-center justify-between gap-2 border-b-2 border-border/70 pb-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`text-[0.5rem] sm:text-[0.5625rem] retro px-2 py-0.5 border font-bold uppercase rounded-none ${regionTheme.bg} ${regionTheme.text} ${regionTheme.border}`}
            >
              {selectedTrainer.region}
            </span>
            <span className="text-[0.5rem] sm:text-[0.5625rem] retro px-1.5 py-0.5 border border-border bg-muted/60 text-muted-foreground uppercase">
              {selectedTrainer.generation}
            </span>
          </div>
          <span className="text-[0.5rem] sm:text-[0.5625rem] retro text-muted-foreground font-semibold uppercase truncate">
            {selectedTrainer.title}
          </span>
        </div>

        {/* Vitrine Central do Personagem: Sprite + Plataforma + Nome */}
        <div className="flex flex-col items-center justify-center pt-1 pb-2">
          <div className="relative flex flex-col items-center justify-center size-28 sm:size-32">
            {/* Pokébola d'água de fundo */}
            <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none select-none">
              <Image
                src="/pokeball-pixel.svg"
                alt=""
                width={96}
                height={96}
                className="pixelated size-20 sm:size-24"
              />
            </div>

            {/* Sprite do Treinador */}
            <div className="relative z-10 drop-shadow-md">
              <TrainerSprite trainer={selectedTrainer} scale={1.25} />
            </div>

            {/* Sombra / Plataforma de Arena Retrô */}
            <div className="relative -mt-3.5 z-0 w-24 sm:w-28 h-4 rounded-[100%] bg-foreground/15 dark:bg-ring/25 border border-foreground/20 dark:border-ring/30" />
          </div>

          <h2 className="text-lg sm:text-xl retro font-black text-foreground tracking-wider uppercase mt-1">
            {selectedTrainer.name}
          </h2>

          <p className="text-[0.6875rem] sm:text-xs text-muted-foreground italic text-center px-4 mt-0.5 max-w-sm">
            &ldquo;{selectedTrainer.quote}&rdquo;
          </p>
        </div>

        {/* Ficha Técnica de Informações */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          {/* Parceiro Assinatura */}
          <div className="flex items-center gap-2 p-2 border border-border/80 bg-muted/20">
            <Sparkles className="size-4 shrink-0 text-amber-500" />
            <div className="min-w-0 flex flex-col">
              <span className="text-[0.5rem] retro text-muted-foreground uppercase">
                Parceiro Assinatura
              </span>
              <span className="text-[0.625rem] sm:text-[0.6875rem] retro font-bold text-foreground truncate">
                {selectedTrainer.partner}
              </span>
            </div>
          </div>

          {/* Estilo de Jogo */}
          <div className="flex items-center gap-2 p-2 border border-border/80 bg-muted/20">
            <Swords className="size-4 shrink-0 text-rose-500" />
            <div className="min-w-0 flex flex-col">
              <span className="text-[0.5rem] retro text-muted-foreground uppercase">
                Estilo de Batalha
              </span>
              <span className="text-[0.625rem] sm:text-[0.6875rem] retro font-bold text-foreground truncate">
                {selectedTrainer.style}
              </span>
            </div>
          </div>

          {/* Cidade Natal */}
          <div className="flex items-center gap-2 p-2 border border-border/80 bg-muted/20 sm:col-span-2">
            <MapPin className="size-4 shrink-0 text-cyan-500" />
            <div className="min-w-0 flex flex-col">
              <span className="text-[0.5rem] retro text-muted-foreground uppercase">
                Origem & Cidade Natal
              </span>
              <span className="text-[0.625rem] sm:text-[0.6875rem] retro font-bold text-foreground truncate">
                {selectedTrainer.homeTown} ({selectedTrainer.region})
              </span>
            </div>
          </div>
        </div>

        {/* Lore / Biografia Caixa de Diálogo RPG */}
        <div className="p-2.5 sm:p-3 border-2 border-border/90 bg-muted/40 rounded-none text-[0.6875rem] sm:text-xs text-muted-foreground leading-relaxed">
          <p className="font-sans text-[0.75rem] sm:text-[0.8125rem] leading-snug text-foreground/90">
            {selectedTrainer.bio}
          </p>
        </div>

        {/* Mensagem de Erro se houver */}
        {error && (
          <div className="p-2 border border-destructive bg-destructive/10 text-destructive text-[0.625rem] retro text-center">
            {error}
          </div>
        )}

        {/* Botão de Confirmação Grande e Touch-Friendly */}
        <Button
          type="button"
          disabled={busyId !== null}
          onClick={confirmSelection}
          className="mt-1 flex h-auto min-h-12 w-full cursor-pointer items-center justify-center gap-2 whitespace-normal bg-primary px-3 py-3 text-center text-[0.625rem] leading-snug text-primary-foreground shadow-lg retro hover:bg-primary/90 sm:text-sm"
        >
          <UserCheck className="size-4" />
          <span>
            {busyId === selectedTrainer.id ? "SALVANDO..." : `ESCOLHER ${selectedTrainer.name.toUpperCase()}`}
          </span>
        </Button>
      </div>

      {/* Seletor Rápido de Treinadores (Grid Touch para Celular) */}
      <section className="flex flex-col gap-2 pt-1 pb-3">
        <div className="flex items-center justify-between px-1">
          <span className="text-[0.5625rem] retro text-muted-foreground uppercase tracking-wider">
            Personagens ({filteredTrainers.length}):
          </span>

          {/* Controles de Navegação Anterior / Próximo para uma mão só */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={navigatePrevious}
              aria-label="Treinador anterior"
              className="p-1 border border-border hover:bg-muted text-foreground cursor-pointer text-[0.5625rem] retro flex items-center justify-center size-7"
            >
              <ChevronLeft className="size-3.5" />
            </button>
            <span className="text-[0.5625rem] retro text-muted-foreground px-1">
              {currentIndex + 1}/{filteredTrainers.length}
            </span>
            <button
              type="button"
              onClick={navigateNext}
              aria-label="Próximo treinador"
              className="p-1 border border-border hover:bg-muted text-foreground cursor-pointer text-[0.5625rem] retro flex items-center justify-center size-7"
            >
              <ChevronRight className="size-3.5" />
            </button>
          </div>
        </div>

        {/* Grid de Avatares Tappables */}
        <ul className="grid grid-cols-4 sm:grid-cols-6 gap-2 w-full" aria-label="Lista de treinadores">
          {filteredTrainers.map((t) => {
            const isSelected = t.id === selectedTrainer.id;
            return (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => handleSelectTrainer(t)}
                  className={`flex flex-col items-center justify-center w-full p-1.5 sm:p-2 border-2 transition-all cursor-pointer ${
                    isSelected
                      ? "border-foreground bg-primary/10 ring-2 ring-primary dark:border-ring scale-102 shadow-md"
                      : "border-border bg-card hover:border-foreground/50 hover:bg-muted/50 opacity-80 hover:opacity-100"
                  }`}
                  aria-pressed={isSelected}
                  aria-label={`Selecionar ${t.name}`}
                >
                  <div className="size-11 sm:size-12 flex items-center justify-center overflow-hidden">
                    <TrainerSprite trainer={t} scale={0.7} />
                  </div>
                  <span
                    className={`text-[0.5rem] sm:text-[0.5625rem] retro truncate max-w-full mt-1 ${
                      isSelected
                        ? "text-foreground font-black"
                        : "text-muted-foreground"
                    }`}
                  >
                    {t.name}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      </div>
    </div>
  );
}
