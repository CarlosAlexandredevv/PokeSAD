"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { chooseTrainer, type ChooseTrainerResult } from "@/actions/trainer/choose";
import { Button } from "@/components/ui/8bit/button";
import { TrainerSprite } from "@/components/trainer-sprite";
import { TRAINERS, type TrainerDefinition, type TrainerId } from "@/features/trainers/trainers";
import { playRetroConfirmSound, playRetroSelectSound } from "@/features/audio/sound-effects";

type TrainerPickerProps = {
  onChosen: () => void;
  onClose?: () => void;
  initialTrainerId?: TrainerId;
  choose?: (id: string) => Promise<ChooseTrainerResult>;
};

const REGIONS = ["TODAS", "KANTO", "JOHTO", "HOENN", "SINNOH", "UNOVA", "GALAR"] as const;
type RegionFilterOption = (typeof REGIONS)[number];

const PAGE_SIZE = 6;

const REGION_HEADER_TONE: Record<string, string> = {
  Kanto: "bg-v3-red text-white",
  Johto: "bg-v3-gold text-v3-ink",
  Hoenn: "bg-v3-green text-white",
  Sinnoh: "bg-v3-blue text-white",
  Unova: "bg-v3-night-2 text-v3-cream",
  Galar: "bg-v3-red text-white",
};

export function TrainerPicker({ onChosen, onClose, initialTrainerId, choose }: TrainerPickerProps) {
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
    const found = filteredTrainers.find((t) => t.id === selectedId);
    return found ?? filteredTrainers[0] ?? TRAINERS[0];
  }, [selectedId, filteredTrainers]);

  const currentIndex = Math.max(
    0,
    filteredTrainers.findIndex((t) => t.id === selectedTrainer.id),
  );
  const currentPage = Math.floor(currentIndex / PAGE_SIZE);
  const visibleTrainers = filteredTrainers.slice(
    currentPage * PAGE_SIZE,
    currentPage * PAGE_SIZE + PAGE_SIZE,
  );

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
        const result = await (choose ?? chooseTrainer)(selectedTrainer.id);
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

  const headerTone = REGION_HEADER_TONE[selectedTrainer.region] ?? "bg-v3-red text-white";
  const inModal = onClose !== undefined;

  return (
    <div
      data-slot="v3-panel"
      className={
        inModal
          ? "flex h-full min-h-0 w-full flex-col overflow-hidden bg-v3-cream text-v3-ink"
          : "mx-auto my-4 flex w-full max-w-5xl flex-col overflow-hidden rounded-none border-4 border-v3-ink bg-v3-cream text-v3-ink"
      }
    >
      {/* Header escuro */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b-4 border-v3-ink bg-v3-night px-4 py-3 text-v3-cream sm:px-5">
        <div className="min-w-0 flex-1">
          <h1 className="v3-title-panel text-[min(1rem,5.5vw)] sm:text-[min(1.25rem,5.5vw)]">
            {initialTrainerId ? "TROQUE SEU TREINADOR" : "ESCOLHA SEU TREINADOR"}
          </h1>
          <p className="v3-caption mt-0.5 text-[0.8125rem] text-v3-cream/80">
            Selecione seu avatar oficial para comandar as recomendações e táticas na arena.
          </p>
        </div>

        {onClose && (
          <Button type="button" v3Tone="cream" size="sm" onClick={onClose}>
            <X className="size-4" aria-hidden="true" />
            <span>FECHAR</span>
          </Button>
        )}
      </header>

      {/* Corpo em 2 colunas */}
      <div className="@container min-h-0 flex-1 overflow-y-auto">
      <div className="grid grid-cols-1 gap-5 p-4 sm:p-5 @[50rem]:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        {/* Esquerda: Região + Grade 3x2 */}
        <div className="flex flex-col gap-4">
          <div>
            <p className="v3-font-pixel mb-2 text-[0.75rem] font-bold tracking-[0.1em] uppercase text-v3-ink-2">
              REGIÃO
            </p>
            <div className="flex flex-wrap gap-1.5">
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
                    aria-pressed={active}
                    onClick={() => handleFilterChange(region)}
                    className={`v3-font-pixel cursor-pointer rounded-none border-2 border-v3-ink px-2.5 py-1 text-[0.75rem] font-bold uppercase transition-colors ${
                      active
                        ? "bg-v3-ink text-v3-cream"
                        : "bg-white text-v3-ink hover:bg-v3-cream-2"
                    }`}
                  >
                    {region} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="v3-font-pixel text-[0.8125rem] font-bold tracking-[0.08em] uppercase text-v3-ink-2">
                PERSONAGENS ({filteredTrainers.length})
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={navigatePrevious}
                  aria-label="Treinador anterior"
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-none border-2 border-v3-ink bg-white text-v3-ink hover:bg-v3-cream-2"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <span className="v3-font-mono min-w-[3.25rem] text-center text-[0.8125rem] font-semibold tabular-nums text-v3-ink">
                  {currentIndex + 1}/{filteredTrainers.length}
                </span>
                <button
                  type="button"
                  onClick={navigateNext}
                  aria-label="Próximo treinador"
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-none border-2 border-v3-ink bg-white text-v3-ink hover:bg-v3-cream-2"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </div>

            <ul
              className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-2.5"
              aria-label="Lista de treinadores"
            >
              {visibleTrainers.map((t) => {
                const isSelected = t.id === selectedTrainer.id;
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectTrainer(t)}
                      aria-pressed={isSelected}
                      aria-label={`Selecionar ${t.name}`}
                      className={`flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-none p-3 transition-colors ${
                        isSelected
                          ? "border-4 border-v3-ink bg-v3-gold"
                          : "border-2 border-v3-ink bg-white hover:bg-v3-cream-2"
                      }`}
                    >
                      <div className="flex size-16 items-center justify-center overflow-hidden rounded-none border-2 border-dashed border-v3-ink-2/40 bg-v3-cream/40">
                        <TrainerSprite trainer={t} scale={0.75} />
                      </div>
                      <span className="v3-font-pixel max-w-full truncate text-[0.9375rem] font-bold text-v3-ink">
                        {t.name}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Direita: Ficha técnica */}
        <section
          aria-label="Ficha do treinador selecionado"
          className="flex flex-col overflow-hidden rounded-none border-4 border-v3-ink bg-white text-v3-ink"
        >
          <header
            className={`flex flex-wrap items-center justify-between gap-2 border-b-4 border-v3-ink px-4 py-2.5 ${headerTone}`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="v3-font-pixel rounded-none border-2 border-v3-ink bg-v3-cream px-2 py-0.5 text-[0.75rem] font-bold uppercase text-v3-ink">
                {selectedTrainer.region}
              </span>
              <span className="v3-font-pixel text-[0.8125rem] font-bold uppercase tracking-[0.06em]">
                {selectedTrainer.generation}
              </span>
            </div>
            <span className="v3-font-pixel text-[0.8125rem] font-bold uppercase tracking-[0.08em]">
              {selectedTrainer.title}
            </span>
          </header>

          <div className="flex flex-1 flex-col gap-3 p-4">
            {/* Retrato + Nome + Citação */}
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-none border-2 border-dashed border-v3-ink-2/60 bg-v3-cream/60">
                <TrainerSprite trainer={selectedTrainer} scale={1.1} />
              </div>
              <div className="min-w-[min(100%,10rem)] flex-1">
                <h2 className="v3-title-panel text-[min(1.25rem,5.5vw)] uppercase text-v3-ink">
                  {selectedTrainer.name}
                </h2>
                <p className="v3-body mt-1 text-[0.9375rem] italic text-v3-ink-2">
                  &ldquo;{selectedTrainer.quote}&rdquo;
                </p>
              </div>
            </div>

            {/* Metadados */}
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-2">
              <div className="rounded-none border-2 border-v3-ink bg-white p-2.5">
                <p className="v3-font-pixel text-[0.75rem] font-bold tracking-[0.06em] uppercase text-v3-blue">
                  PARCEIRO ASSINATURA
                </p>
                <p className="v3-font-pixel mt-1 text-[0.9375rem] font-bold text-v3-ink">
                  {selectedTrainer.partner}
                </p>
              </div>

              <div className="rounded-none border-2 border-v3-ink bg-white p-2.5">
                <p className="v3-font-pixel text-[0.75rem] font-bold tracking-[0.06em] uppercase text-v3-red">
                  ESTILO DE BATALHA
                </p>
                <p className="v3-font-pixel mt-1 text-[0.9375rem] font-bold text-v3-ink">
                  {selectedTrainer.style}
                </p>
              </div>

              <div className="col-span-full rounded-none border-2 border-v3-ink bg-white p-2.5">
                <p className="v3-font-pixel text-[0.75rem] font-bold tracking-[0.06em] uppercase text-v3-green">
                  ORIGEM &amp; CIDADE NATAL
                </p>
                <p className="v3-font-pixel mt-1 text-[0.9375rem] font-bold text-v3-ink">
                  {selectedTrainer.homeTown} ({selectedTrainer.region})
                </p>
              </div>
            </div>

            {/* Biografia */}
            <div className="rounded-none border-2 border-v3-cream-2 bg-v3-cream p-3">
              <p className="v3-body text-[0.875rem] leading-relaxed text-v3-ink">
                {selectedTrainer.bio}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="v3-caption border-2 border-v3-red bg-v3-red-soft p-2 text-center font-semibold text-v3-red"
              >
                {error}
              </div>
            )}

            <Button
              type="button"
              v3Tone="gold"
              size="lg"
              disabled={busyId !== null}
              onClick={confirmSelection}
              className="mt-auto w-full"
            >
              <span>
                {busyId === selectedTrainer.id
                  ? "SALVANDO..."
                  : `ESCOLHER ${selectedTrainer.name.toUpperCase()} ▶`}
              </span>
            </Button>
          </div>
        </section>
      </div>
      </div>
    </div>
  );
}
