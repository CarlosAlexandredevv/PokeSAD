"use client";

import { useEffect, useMemo, useState } from "react";
import { useModalFocus } from "@/hooks/use-modal-focus";
import Image from "@/components/accessible-image";
import {
  Search,
  X,
  Play,
  Copy,
  Pencil,
  Trash2,
  ShieldAlert,
  Check,
  Share2,
} from "lucide-react";
import { Button } from "@/components/ui/8bit/button";
import { TypeChip } from "@/components/ui/8bit/type-chip";
import type { SavedTeam } from "@/features/teams/types";
import { getPokemonById, type Pokemon } from "@/features/pokemon/pool";
import { playRetroSelectSound, playRetroHopSound } from "@/features/audio/sound-effects";
import { SavedTeamsGridSkeleton } from "@/components/loading-skeletons";

const TOTAL_SLOTS = 12;

export type SavedTeamsModalProps = {
  open: boolean;
  teams: SavedTeam[];
  loading: boolean;
  openTeamId: string | null;
  busy: boolean;
  onClose: () => void;
  onOpen: (team: SavedTeam) => void;
  onDelete: (id: string) => Promise<string | null>;
  onRename: (id: string, newName: string) => Promise<string | null>;
  onDuplicate: (team: SavedTeam) => Promise<string | null>;
  onShare?: (team: SavedTeam) => void;
};

export function SavedTeamsModal({
  open,
  teams,
  loading,
  openTeamId,
  busy,
  onClose,
  onOpen,
  onDelete,
  onRename,
  onDuplicate,
  onShare,
}: SavedTeamsModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const dialogRef = useModalFocus<HTMLDivElement>(open, () => {
    if (editingTeamId) setEditingTeamId(null);
    else if (confirmDeleteId) setConfirmDeleteId(null);
    else onClose();
  });

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (editingTeamId) {
          setEditingTeamId(null);
        } else if (confirmDeleteId) {
          setConfirmDeleteId(null);
        } else {
          onClose();
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose, editingTeamId, confirmDeleteId]);

  const filteredTeams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return teams;

    return teams.filter((team) => {
      if (team.name.toLowerCase().includes(q)) return true;
      const members = team.pokemonIds
        .map((id) => getPokemonById(id)?.name.toLowerCase())
        .filter(Boolean);
      return members.some((name) => name?.includes(q));
    });
  }, [teams, searchQuery]);

  if (!open) return null;

  const isFiltering = searchQuery.trim().length > 0;
  const emptySlotsCount = isFiltering ? 0 : Math.max(0, TOTAL_SLOTS - filteredTeams.length);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-v3-ink/80 p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Biblioteca de Times Pokémon"
        data-slot="v3-panel"
        className="relative flex h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-none border-4 border-v3-ink bg-v3-cream text-v3-ink"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header escuro */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b-4 border-v3-ink bg-v3-night px-4 py-3 text-v3-cream sm:px-5">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <h2 className="v3-title-panel text-[1rem] sm:text-[1.25rem]">
              BIBLIOTECA DE TIMES
            </h2>
            <span className="v3-font-pixel rounded-none border-2 border-v3-ink bg-v3-gold px-2.5 py-0.5 text-[0.8125rem] font-bold uppercase text-v3-ink">
              {teams.length}/12 SALVOS
            </span>
          </div>

          <Button
            type="button"
            v3Tone="cream"
            size="sm"
            onClick={onClose}
            aria-label="Fechar biblioteca"
          >
            <X className="size-4" aria-hidden="true" />
            <span>FECHAR</span>
          </Button>
        </header>

        {/* Barra de busca */}
        <div className="shrink-0 border-b-2 border-v3-cream-2 bg-v3-cream px-4 py-3 sm:px-5">
          <label className="v3-font-pixel mb-1.5 block text-[0.75rem] font-bold tracking-[0.1em] uppercase text-v3-ink-2">
            BUSCAR
          </label>
          <div className="relative flex items-center">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 size-4 text-v3-ink-2"
            />
            <input
              type="text"
              placeholder="Buscar por nome do time ou Pokémon..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="v3-font-mono h-10 w-full rounded-none border-2 border-v3-ink bg-white pr-9 pl-9 text-[0.875rem] text-v3-ink placeholder:text-v3-ink-2/70 outline-none focus-visible:border-v3-blue"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Limpar busca"
                onClick={() => setSearchQuery("")}
                className="absolute right-2 cursor-pointer p-1 text-v3-ink-2 hover:text-v3-ink"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </div>

        {/* Banner de erro */}
        {actionError && (
          <div
            role="alert"
            className="flex shrink-0 items-center gap-2 border-b-2 border-v3-red bg-v3-red-soft px-4 py-2 text-[0.8125rem] text-v3-red"
          >
            <ShieldAlert className="size-4 shrink-0" />
            <span className="v3-caption flex-1 font-semibold">{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="cursor-pointer font-bold"
              aria-label="Dispensar erro"
            >
              ✕
            </button>
          </div>
        )}

        {/* Conteúdo */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          {loading ? (
            <SavedTeamsGridSkeleton />
          ) : (
            <div className="flex flex-col gap-4">
              {filteredTeams.length === 0 && (
                <div className="flex items-center gap-4 rounded-none border-2 border-v3-ink bg-v3-night p-4 text-v3-cream">
                  <Image
                    src="/pokeball-pixel.svg"
                    alt=""
                    width={40}
                    height={40}
                    className="pixelated size-10 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="v3-font-pixel text-[0.9375rem] font-bold tracking-[0.08em] uppercase text-v3-gold">
                      {teams.length === 0 ? "NENHUM TIME SALVO" : "NENHUM RESULTADO ENCONTRADO"}
                    </p>
                    <p className="v3-caption mt-1 text-v3-cream/85">
                      {teams.length === 0
                        ? 'Monte um time na arena de batalha e clique em "GRAVAR TIME" para salvá-lo aqui.'
                        : `Nenhum time corresponde ao termo "${searchQuery}".`}
                    </p>
                  </div>
                </div>
              )}

              {/* Grade de times salvos */}
              {filteredTeams.length > 0 && (
                <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] gap-3">
                  {filteredTeams.map((team, idx) => {
                    const isCurrent = team.id === openTeamId;
                    const members = team.pokemonIds
                      .map((id) => getPokemonById(id))
                      .filter((p): p is Pokemon => p !== undefined);

                    const avgBst = members.length
                      ? Math.round(members.reduce((acc, p) => acc + p.bst, 0) / members.length)
                      : 0;

                    const uniqueTypes = Array.from(new Set(members.flatMap((p) => p.types)));
                    const formattedDate = new Date(team.updatedAt).toLocaleDateString("pt-BR", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "2-digit",
                    });

                    return (
                      <article
                        key={team.id}
                        onClick={(e) => {
                          if ((e.target as HTMLElement).closest("button, input, form")) return;
                          playRetroSelectSound();
                          onOpen(team);
                        }}
                        className={`flex cursor-pointer flex-col rounded-none border-4 p-3.5 transition-colors ${
                          isCurrent
                            ? "border-v3-ink bg-white ring-2 ring-v3-gold"
                            : "border-v3-ink bg-white hover:bg-v3-cream-2/35"
                        }`}
                      >
                        <div className="mb-2 flex items-start justify-between gap-2 border-b-2 border-v3-cream-2 pb-2">
                          <div className="min-w-0 flex-1">
                            <span className="v3-font-pixel text-[0.75rem] font-bold uppercase text-v3-blue">
                              SLOT {String(idx + 1).padStart(2, "0")}
                            </span>

                            {editingTeamId === team.id ? (
                              <form
                                className="mt-1 flex items-center gap-1.5"
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  void (async () => {
                                    const err = await onRename(team.id, editName);
                                    if (err) {
                                      setActionError(err);
                                    } else {
                                      setEditingTeamId(null);
                                      setActionError(null);
                                    }
                                  })();
                                }}
                              >
                                <input
                                  type="text"
                                  value={editName}
                                  onChange={(e) => setEditName(e.target.value)}
                                  autoFocus
                                  maxLength={24}
                                  className="v3-font-mono h-8 w-full rounded-none border-2 border-v3-ink bg-white px-2 text-[0.8125rem] text-v3-ink"
                                />
                                <button
                                  type="submit"
                                  disabled={busy}
                                  aria-label="Salvar nome"
                                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-none border-2 border-v3-ink bg-v3-green text-white"
                                >
                                  <Check className="size-3.5" />
                                </button>
                                <button
                                  type="button"
                                  aria-label="Cancelar"
                                  onClick={() => setEditingTeamId(null)}
                                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-none border-2 border-v3-ink bg-v3-cream-2 text-v3-ink"
                                >
                                  ✕
                                </button>
                              </form>
                            ) : (
                              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                                <h3 className="v3-font-pixel truncate text-[1.125rem] font-bold text-v3-ink">
                                  {team.name}
                                </h3>
                                {isCurrent && (
                                  <span className="v3-font-pixel rounded-none border-2 border-v3-ink bg-v3-green px-1.5 py-0.5 text-[0.75rem] font-bold uppercase text-white">
                                    EM USO
                                  </span>
                                )}
                              </div>
                            )}

                            <p className="v3-caption mt-0.5 text-[0.75rem] text-v3-ink-2">
                              Atualizado em {formattedDate} · {members.length}/6 Pokémon
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                playRetroSelectSound();
                                setEditName(team.name);
                                setEditingTeamId(team.id);
                              }}
                              disabled={busy}
                              title="Renomear time"
                              aria-label={`Renomear ${team.name}`}
                              className="cursor-pointer rounded-none border-2 border-v3-ink bg-v3-cream p-1.5 text-v3-ink hover:bg-v3-cream-2"
                            >
                              <Pencil className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                playRetroHopSound();
                                void (async () => {
                                  const err = await onDuplicate(team);
                                  if (err) setActionError(err);
                                })();
                              }}
                              disabled={busy}
                              title="Duplicar time"
                              aria-label={`Duplicar ${team.name}`}
                              className="cursor-pointer rounded-none border-2 border-v3-ink bg-v3-cream p-1.5 text-v3-ink hover:bg-v3-cream-2"
                            >
                              <Copy className="size-3.5" />
                            </button>
                            {onShare && (
                              <button
                                type="button"
                                onClick={() => {
                                  playRetroSelectSound();
                                  onShare(team);
                                }}
                                title="Compartilhar time (copiar link)"
                                aria-label={`Compartilhar ${team.name}`}
                                className="cursor-pointer rounded-none border-2 border-v3-ink bg-v3-cream p-1.5 text-v3-ink hover:bg-v3-cream-2"
                              >
                                <Share2 className="size-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Mini slots do time */}
                        <div className="my-2 grid grid-cols-[repeat(auto-fit,minmax(min(100%,7.5rem),1fr))] gap-1.5">
                          {members.map((p) => (
                            <div
                              key={p.id}
                              className="flex items-center gap-1.5 rounded-none border-2 border-v3-cream-2 bg-v3-cream/40 p-1.5"
                            >
                              <Image
                                src={p.sprite}
                                alt={p.name}
                                width={32}
                                height={32}
                                unoptimized
                                className="pixelated size-8 shrink-0 object-contain"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="v3-font-pixel truncate text-[0.75rem] font-bold capitalize text-v3-ink">
                                  {p.name}
                                </p>
                              </div>
                            </div>
                          ))}
                          {Array.from({ length: Math.max(0, 6 - members.length) }).map((_, emptyIdx) => (
                            <div
                              key={`empty-${emptyIdx}`}
                              className="flex min-h-11 items-center justify-center rounded-none border-2 border-dashed border-v3-ink-2/30 bg-v3-cream/25 p-1"
                            >
                              <span className="v3-caption text-[0.75rem] text-v3-ink-2/60">
                                vazio
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Resumo de tipos e BST */}
                        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t-2 border-v3-cream-2 pt-2">
                          <div className="flex flex-wrap items-center gap-1">
                            {uniqueTypes.slice(0, 5).map((type) => (
                              <TypeChip key={type} type={type} className="px-1.5 py-0.5 text-[0.75rem]" />
                            ))}
                          </div>
                          <span className="v3-font-mono text-[0.75rem] font-semibold text-v3-ink-2">
                            BST Médio: <strong className="text-v3-ink">{avgBst}</strong>
                          </span>
                        </div>

                        {/* Ações do card */}
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t-2 border-v3-cream-2 pt-2.5">
                          {confirmDeleteId === team.id ? (
                            <div className="flex w-full flex-wrap items-center justify-between gap-2 border-2 border-v3-red bg-v3-red-soft p-1.5">
                              <span className="v3-font-pixel text-[0.75rem] font-bold uppercase text-v3-red">
                                APAGAR TIME?
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                <Button
                                  type="button"
                                  v3Tone="red"
                                  size="sm"
                                  disabled={busy}
                                  onClick={() => {
                                    void (async () => {
                                      const err = await onDelete(team.id);
                                      if (err) {
                                        setActionError(err);
                                      } else {
                                        setConfirmDeleteId(null);
                                        setActionError(null);
                                      }
                                    })();
                                  }}
                                >
                                  SIM, APAGAR
                                </Button>
                                <Button
                                  type="button"
                                  v3Tone="cream"
                                  size="sm"
                                  onClick={() => setConfirmDeleteId(null)}
                                >
                                  CANCELAR
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <Button
                                type="button"
                                v3Tone={isCurrent ? "green" : "blue"}
                                size="sm"
                                disabled={busy}
                                className="flex-1"
                                onClick={() => onOpen(team)}
                              >
                                <Play className="size-3.5 fill-current" aria-hidden="true" />
                                <span>
                                  {isCurrent ? "RECARREGAR NA ARENA" : "CARREGAR NA ARENA"}
                                </span>
                              </Button>

                              <Button
                                type="button"
                                v3Tone="cream"
                                size="sm"
                                disabled={busy}
                                onClick={() => {
                                  setActionError(null);
                                  setConfirmDeleteId(team.id);
                                }}
                                aria-label={`Excluir ${team.name}`}
                                title="Excluir time"
                                className="px-2.5 text-v3-red"
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Slots vazios restantes (até 12, conforme Página 6) */}
              {emptySlotsCount > 0 && (
                <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-3">
                  {Array.from({ length: emptySlotsCount }, (_, idx) => {
                    const slotNum = filteredTeams.length + idx + 1;
                    return (
                      <div
                        key={`slot-empty-${slotNum}`}
                        className="flex min-h-[5.5rem] flex-col justify-between rounded-none border-2 border-dashed border-v3-ink-2/55 bg-v3-cream-2/40 p-3"
                      >
                        <span className="v3-font-pixel text-[0.75rem] font-bold tracking-[0.08em] uppercase text-v3-blue">
                          SLOT {String(slotNum).padStart(2, "0")}
                        </span>
                        <span className="v3-caption text-center text-[0.8125rem] text-v3-ink-2">
                          — vazio —
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Rodapé */}
        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t-4 border-v3-ink bg-v3-cream px-4 py-2.5 sm:px-5">
          <span className="v3-caption text-[0.75rem] text-v3-ink-2">
            DICA: use &quot;CARREGAR NA ARENA&quot; para enviar a equipe para simulação.
          </span>
          <span className="v3-font-mono text-[0.8125rem] font-semibold text-v3-ink">
            Total: {teams.length} times
          </span>
        </footer>
      </div>
    </div>
  );
}
