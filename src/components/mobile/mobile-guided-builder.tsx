"use client";

import { useMemo, useState } from "react";
import Image from "@/components/accessible-image";
import {
  Plus,
  ArrowRight,
  ArrowLeft,
  Trash2,
  Bookmark,
  FolderOpen,
  X,
  Archive,
  ChevronRight,
  SlidersHorizontal,
} from "lucide-react";
import { type Pokemon, POKEMON_POOL } from "@/features/pokemon/pool";
import { TYPE_COLORS } from "@/features/pokemon/types";
import {
  rollRandomTeam,
  randomSource,
  drawableCount,
  randomDrawBlock,
  randomDrawMessage,
} from "@/features/pokemon/roll-random-team";
import { playRetroConfirmSound, playRetroSelectSound } from "@/features/audio/sound-effects";
import type { OpenTeam } from "@/features/teams/types";
import { useToast } from "@/components/ui/retro-toast";

export type MobileGuidedBuilderProps = {
  userName: string;
  mode: "complement" | "opponent";
  onModeChange: (mode: "complement" | "opponent") => void;
  allyTeam: Pokemon[];
  opponentTeam: Pokemon[];
  onAllyTeamChange: (team: Pokemon[]) => void;
  onOpponentTeamChange: (team: Pokemon[]) => void;
  onOpenSearch: (target: { grid: "ally" | "opponent"; mode: "add" | "replace"; index?: number }) => void;
  onAdvanceToDecision: () => void;
  boxIds: readonly number[];
  openTeam: OpenTeam | null;
  onOpenSavedTeams: () => void;
  onSaveCurrentTeam: () => void;
};

export function MobileGuidedBuilder({
  userName,
  mode,
  onModeChange,
  allyTeam,
  opponentTeam,
  onAllyTeamChange,
  onOpponentTeamChange,
  onOpenSearch,
  onAdvanceToDecision,
  boxIds,
  openTeam,
  onOpenSavedTeams,
  onSaveCurrentTeam,
}: MobileGuidedBuilderProps) {
  const toast = useToast();
  const [selectedMember, setSelectedMember] = useState<{ pokemon: Pokemon; index: number; side: "ally" | "opponent" } | null>(null);
  const [teamOptionsOpen, setTeamOptionsOpen] = useState(false);
  const [randomCount, setRandomCount] = useState(3);
  const [randomFromBox, setRandomFromBox] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("pokesad-random-box") === "on";
  });

  const toggleRandomFromBox = () => {
    setRandomFromBox((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem("pokesad-random-box", next ? "on" : "off");
        window.dispatchEvent(new Event("pokesad-random-box"));
      }
      return next;
    });
  };

  // Reorganizar membros
  const moveMember = (index: number, direction: "prev" | "next", side: "ally" | "opponent") => {
    playRetroSelectSound();
    const team = side === "ally" ? [...allyTeam] : [...opponentTeam];
    const targetIdx = direction === "prev" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= team.length) return;

    const temp = team[index];
    team[index] = team[targetIdx];
    team[targetIdx] = temp;

    if (side === "ally") {
      onAllyTeamChange(team);
    } else {
      onOpponentTeamChange(team);
    }
    setSelectedMember(null);
  };

  // Remover membro
  const removeMember = (index: number, side: "ally" | "opponent") => {
    playRetroSelectSound();
    if (side === "ally") {
      onAllyTeamChange(allyTeam.filter((_, i) => i !== index));
    } else {
      onOpponentTeamChange(opponentTeam.filter((_, i) => i !== index));
    }
    setSelectedMember(null);
  };

  // Sorteio aleatório
  const handleRandomize = (replace: boolean) => {
    playRetroConfirmSound();
    const source = randomSource(POKEMON_POOL, randomFromBox ? boxIds : null);
    const drawable = drawableCount(allyTeam, replace, source);
    const block = randomDrawBlock(randomFromBox, source.length, drawable);

    if (block) {
      toast.info(randomDrawMessage(block, randomFromBox));
      return;
    }

    const next = rollRandomTeam(allyTeam, randomCount, replace, 6, source);
    onAllyTeamChange(next);
    setTeamOptionsOpen(false);
  };

  // Validação de avanço
  const canAdvance = useMemo(() => {
    if (mode === "opponent") {
      return opponentTeam.length > 0;
    }
    return allyTeam.length > 0;
  }, [mode, opponentTeam.length, allyTeam.length]);

  return (
    <div className="flex h-full min-h-0 flex-col bg-background p-4 pb-28 overflow-y-auto animate-in fade-in duration-200">
      {/* Top Header info */}
      <div className="mb-4">
        <div className="flex items-center justify-between">
          <span className="text-[0.6875rem] font-bold tracking-wider text-muted-foreground uppercase">
            PREPARAR ANÁLISE
          </span>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-muted-foreground">
              {userName}
            </span>
            <span className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">
              {userName.charAt(0).toUpperCase()}
            </span>
          </div>
        </div>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Vamos montar<br />seu próximo time?
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Uma decisão por vez.
        </p>
      </div>

      {/* Objetivo: Modo Opponent vs Complement */}
      <div className="mb-6 flex rounded-2xl bg-muted/60 p-1">
        <button
          type="button"
          onClick={() => {
            playRetroSelectSound();
            onModeChange("opponent");
          }}
          aria-pressed={mode === "opponent"}
          className={`flex-1 min-h-[44px] cursor-pointer rounded-xl text-xs font-semibold transition-all ${
            mode === "opponent"
              ? "bg-card text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Enfrentar adversário
        </button>
        <button
          type="button"
          onClick={() => {
            playRetroSelectSound();
            onModeChange("complement");
          }}
          aria-pressed={mode === "complement"}
          className={`flex-1 min-h-[44px] cursor-pointer rounded-xl text-xs font-semibold transition-all ${
            mode === "complement"
              ? "bg-card text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Completar meu time
        </button>
      </div>

      <div className="flex flex-col gap-5">
        {/* ========================================================
            ETAPA 1: ESCOLHA SEU TIME
            ======================================================== */}
        <section className="flex gap-3.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-card text-xs font-bold text-foreground">
            1
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-foreground">
                  Escolha seu time
                </h3>
                {openTeam && (
                  <p className="text-[0.625rem] text-primary font-medium">
                    Time aberto: {openTeam.name}
                  </p>
                )}
              </div>
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-mono font-bold text-foreground tabular-nums">
                {allyTeam.length}/6
              </span>
            </div>

            {/* Compact team visual row */}
            <div className="my-2.5 flex flex-wrap gap-2">
              {allyTeam.map((pokemon, idx) => (
                <button
                  key={`${pokemon.id}-${idx}`}
                  type="button"
                  onClick={() => {
                    playRetroSelectSound();
                    setSelectedMember({ pokemon, index: idx, side: "ally" });
                  }}
                  className="group relative flex size-14 cursor-pointer items-center justify-center rounded-xl border border-border bg-card p-1 shadow-xs transition-transform hover:scale-105 active:scale-95"
                  title={`${pokemon.name} (toque para opções)`}
                  aria-label={`${pokemon.name}, posição ${idx + 1}. Toque para opções.`}
                >
                  <Image
                    src={pokemon.sprite}
                    alt=""
                    width={48}
                    height={48}
                    unoptimized
                    className="pixelated size-12 object-contain"
                  />
                </button>
              ))}

              {Array.from({ length: Math.max(0, 6 - allyTeam.length) }).map((_, i) => (
                <div
                  key={`empty-${i}`}
                  className="flex size-14 items-center justify-center rounded-xl border border-dashed border-border/50 bg-muted/10 text-muted-foreground/40 text-xs font-mono"
                  aria-hidden="true"
                >
                  {allyTeam.length + i + 1}
                </div>
              ))}
            </div>

            {/* Primary Action Button: Adicionar */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={allyTeam.length >= 6}
                onClick={() => {
                  playRetroSelectSound();
                  onOpenSearch({ grid: "ally", mode: "add" });
                }}
                className="flex-1 inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-bold text-foreground hover:bg-muted active:scale-98 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
              >
                <Plus className="size-4" />
                <span>Adicionar Pokémon</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playRetroSelectSound();
                  setTeamOptionsOpen(true);
                }}
                className="flex size-11 cursor-pointer items-center justify-center rounded-xl border border-border bg-card text-foreground hover:bg-muted active:scale-95 transition-all shadow-xs"
                title="Opções do time (sortear, salvar, abrir)"
                aria-label="Opções do time"
              >
                <SlidersHorizontal className="size-4" />
              </button>
            </div>
          </div>
        </section>

        {/* ========================================================
            ETAPA 2: QUEM VOCÊ VAI ENFRENTAR? (Apenas no modo Oponente)
            ======================================================== */}
        {mode === "opponent" && (
          <section className="flex gap-3.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-card text-xs font-bold text-foreground">
              2
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-foreground">
                    Quem você vai enfrentar?
                  </h3>
                  <p className="text-[0.6875rem] text-muted-foreground">
                    Adicione de 1 a 6 adversários para análise.
                  </p>
                </div>
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-mono font-bold text-foreground tabular-nums">
                  {opponentTeam.length}/6
                </span>
              </div>

              {/* Adversary cards list */}
              <div className="my-2.5 flex flex-col gap-2">
                {opponentTeam.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-red-500/40 bg-red-500/5 p-4 text-center">
                    <p className="text-xs font-semibold text-red-600 dark:text-red-400">
                      Nenhum adversário escolhido
                    </p>
                    <p className="text-[0.6875rem] text-muted-foreground mt-0.5">
                      Adicione o primeiro oponente para calcular as vantagens.
                    </p>
                  </div>
                ) : (
                  opponentTeam.map((foe, index) => (
                    <div
                      key={`${foe.id}-${index}`}
                      className="flex items-center justify-between rounded-2xl border border-border bg-card p-3 shadow-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex size-12 shrink-0 items-center justify-center">
                          <Image
                            src={foe.sprite}
                            alt=""
                            width={48}
                            height={48}
                            unoptimized
                            className="pixelated size-12 object-contain"
                          />
                        </div>
                        <div className="min-w-0">
                          <h4 className="truncate text-sm font-bold capitalize text-foreground">
                            {foe.name}
                          </h4>
                          <div className="flex items-center gap-1 mt-0.5">
                            {foe.types.map((type) => (
                              <span
                                key={type}
                                className="rounded px-1.5 py-0.2 text-[0.5625rem] font-medium capitalize bg-muted text-muted-foreground"
                              >
                                {TYPE_COLORS[type.toLowerCase()]?.label ?? type}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            playRetroSelectSound();
                            onOpenSearch({ grid: "opponent", mode: "replace", index });
                          }}
                          className="min-h-[36px] rounded-lg border border-border bg-muted/40 px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-muted cursor-pointer"
                        >
                          Trocar
                        </button>
                        <button
                          type="button"
                          onClick={() => removeMember(index, "opponent")}
                          className="flex size-9 items-center justify-center rounded-lg border border-red-500/30 text-red-600 hover:bg-red-500/10 cursor-pointer"
                          aria-label={`Remover ${foe.name}`}
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Action Button: Adicionar outro adversário */}
              {opponentTeam.length < 6 && (
                <button
                  type="button"
                  onClick={() => {
                    playRetroSelectSound();
                    onOpenSearch({ grid: "opponent", mode: "add" });
                  }}
                  className="flex w-full min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-bold text-foreground hover:bg-muted active:scale-98 transition-all shadow-xs"
                >
                  <Plus className="size-4" />
                  <span>
                    {opponentTeam.length === 0 ? "Adicionar primeiro adversário" : "Adicionar outro adversário"}
                  </span>
                </button>
              )}
            </div>
          </section>
        )}

        {/* ========================================================
            ETAPA 3: ENCONTRE SEU PRÓXIMO POKÉMON
            ======================================================== */}
        <section className="flex gap-3.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-card text-xs font-bold text-foreground">
            {mode === "opponent" ? "3" : "2"}
          </span>

          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold text-foreground">
              Encontre seu próximo Pokémon
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {canAdvance
                ? mode === "opponent"
                  ? `Pronto para calcular as melhores opções contra ${opponentTeam.length} oponente(s).`
                  : `Pronto para analisar as opções para completar seu time de ${allyTeam.length} Pokémon.`
                : mode === "opponent"
                  ? "Adicione pelo menos 1 Pokémon adversário para continuar."
                  : "Adicione pelo menos 1 Pokémon ao seu time para continuar."}
            </p>

            {/* Big Primary Action: Ver recomendações */}
            <button
              type="button"
              disabled={!canAdvance}
              onClick={() => {
                playRetroConfirmSound();
                onAdvanceToDecision();
              }}
              className="mt-3 flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-red-600 px-4 py-3 text-sm font-bold text-white shadow-lg transition-all hover:bg-red-700 active:scale-98 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span>Ver recomendações</span>
              <ArrowRight className="size-4" />
            </button>
          </div>
        </section>
      </div>

      {/* Member Management Sheet / Modal */}
      {selectedMember && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Ações para ${selectedMember.pokemon.name}`}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs animate-in fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedMember(null);
          }}
        >
          <div
            className="flex max-h-[85vh] w-full flex-col rounded-t-3xl border-t border-border bg-card p-5 shadow-2xl animate-in slide-in-from-bottom"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-3">
                <Image
                  src={selectedMember.pokemon.sprite}
                  alt=""
                  width={48}
                  height={48}
                  unoptimized
                  className="pixelated size-12 object-contain"
                />
                <div>
                  <h3 className="text-base font-bold capitalize text-foreground">
                    {selectedMember.pokemon.name}
                  </h3>
                  <span className="text-xs text-muted-foreground font-mono">
                    Posição {selectedMember.index + 1} de {selectedMember.side === "ally" ? allyTeam.length : opponentTeam.length}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-muted text-foreground hover:bg-muted/80"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex flex-col gap-2.5 py-4">
              {/* Substituir */}
              <button
                type="button"
                onClick={() => {
                  playRetroSelectSound();
                  const target = {
                    grid: selectedMember.side,
                    mode: "replace" as const,
                    index: selectedMember.index,
                  };
                  setSelectedMember(null);
                  onOpenSearch(target);
                }}
                className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-xs font-semibold text-foreground hover:bg-muted"
              >
                <span>Substituir este Pokémon</span>
                <ChevronRight className="size-4 text-muted-foreground" />
              </button>

              {/* Mover para a esquerda */}
              <button
                type="button"
                disabled={selectedMember.index === 0}
                onClick={() => moveMember(selectedMember.index, "prev", selectedMember.side)}
                className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <span>Mover para a esquerda (posição anterior)</span>
                <ArrowLeft className="size-4 text-muted-foreground" />
              </button>

              {/* Mover para a direita */}
              <button
                type="button"
                disabled={
                  selectedMember.index ===
                  (selectedMember.side === "ally" ? allyTeam.length : opponentTeam.length) - 1
                }
                onClick={() => moveMember(selectedMember.index, "next", selectedMember.side)}
                className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <span>Mover para a direita (próxima posição)</span>
                <ArrowRight className="size-4 text-muted-foreground" />
              </button>

              {/* Remover */}
              <button
                type="button"
                onClick={() => removeMember(selectedMember.index, selectedMember.side)}
                className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-red-500/30 bg-red-500/5 px-4 py-3 text-xs font-semibold text-red-600 hover:bg-red-500/10 dark:text-red-400"
              >
                <span>Remover do time</span>
                <Trash2 className="size-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Team Options Drawer */}
      {teamOptionsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Opções do Time"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs animate-in fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setTeamOptionsOpen(false);
          }}
        >
          <div
            className="flex max-h-[85vh] w-full flex-col rounded-t-3xl border-t border-border bg-card p-5 shadow-2xl animate-in slide-in-from-bottom"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <span className="text-[0.625rem] font-semibold text-muted-foreground uppercase">
                  GERENCIAMENTO
                </span>
                <h3 className="text-lg font-bold text-foreground">Opções do Time</h3>
              </div>
              <button
                type="button"
                onClick={() => setTeamOptionsOpen(false)}
                className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-muted text-foreground hover:bg-muted/80"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3 py-4">
              {/* Salvar time */}
              <button
                type="button"
                onClick={() => {
                  playRetroSelectSound();
                  setTeamOptionsOpen(false);
                  onSaveCurrentTeam();
                }}
                className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-xs font-semibold text-foreground hover:bg-muted"
              >
                <div className="flex items-center gap-2.5">
                  <Bookmark className="size-4 text-primary" />
                  <span>Salvar time atual</span>
                </div>
                <ChevronRight className="size-4 text-muted-foreground" />
              </button>

              {/* Meus times salvos */}
              <button
                type="button"
                onClick={() => {
                  playRetroSelectSound();
                  setTeamOptionsOpen(false);
                  onOpenSavedTeams();
                }}
                className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-xs font-semibold text-foreground hover:bg-muted"
              >
                <div className="flex items-center gap-2.5">
                  <FolderOpen className="size-4 text-amber-500" />
                  <span>Meus times salvos</span>
                </div>
                <ChevronRight className="size-4 text-muted-foreground" />
              </button>

              {/* Sorteio Aleatório Section */}
              <div className="flex flex-col gap-2 rounded-2xl border border-border bg-muted/20 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground">Sorteio Aleatório</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[0.625rem] text-muted-foreground">Qtd:</span>
                    <select
                      value={randomCount}
                      onChange={(e) => setRandomCount(Number(e.target.value))}
                      className="rounded border border-border bg-background px-2 py-1 text-xs font-mono font-bold text-foreground"
                    >
                      <option value={1}>1</option>
                      <option value={2}>2</option>
                      <option value={3}>3</option>
                      <option value={4}>4</option>
                      <option value={5}>5</option>
                      <option value={6}>6</option>
                    </select>
                  </div>
                </div>

                {/* Sorteio da Box toggle */}
                <label className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <Archive className="size-3.5 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">Sortear apenas da minha Box</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={randomFromBox}
                    onChange={toggleRandomFromBox}
                    className="size-4 cursor-pointer accent-primary"
                  />
                </label>

                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleRandomize(false)}
                    className="min-h-[38px] rounded-xl border border-border bg-background px-2 py-1 text-xs font-semibold text-foreground hover:bg-muted cursor-pointer"
                  >
                    Completar vagas
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRandomize(true)}
                    className="min-h-[38px] rounded-xl border border-border bg-background px-2 py-1 text-xs font-semibold text-foreground hover:bg-muted cursor-pointer"
                  >
                    Substituir tudo
                  </button>
                </div>
              </div>

              {/* Limpar time */}
              <button
                type="button"
                disabled={allyTeam.length === 0}
                onClick={() => {
                  playRetroSelectSound();
                  onAllyTeamChange([]);
                  setTeamOptionsOpen(false);
                }}
                className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-red-500/30 bg-red-500/5 px-4 py-3 text-xs font-semibold text-red-600 hover:bg-red-500/10 dark:text-red-400 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <div className="flex items-center gap-2.5">
                  <Trash2 className="size-4" />
                  <span>Limpar todo o time</span>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
