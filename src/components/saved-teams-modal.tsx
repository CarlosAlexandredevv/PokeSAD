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
  FolderOpen,
  ShieldAlert,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/8bit/button";
import { Badge } from "@/components/ui/8bit/badge";
import type { SavedTeam } from "@/features/teams/types";
import { getPokemonById, type Pokemon } from "@/features/pokemon/pool";
import { TYPE_COLORS } from "@/features/pokemon/types";
import { playRetroSelectSound, playRetroHopSound } from "@/features/audio/sound-effects";
import { SavedTeamsGridSkeleton } from "@/components/loading-skeletons";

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

  // Close on Escape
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

  // Filter teams by name or by Pokémon names in the team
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-2 sm:p-4 backdrop-blur-sm animate-in fade-in"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Biblioteca de Times Pokémon"
        className="relative flex h-[90vh] max-h-[760px] w-full max-w-4xl flex-col border-4 border-foreground bg-card shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex shrink-0 items-center justify-between border-b-4 border-foreground bg-primary px-3 py-2.5 sm:px-4 text-primary-foreground">
          <div className="flex items-center gap-2">
            <FolderOpen className="size-4 sm:size-5 text-yellow-400" />
            <h2 className="text-[0.6875rem] sm:text-xs retro uppercase tracking-wider">
              BIBLIOTECA DE TIMES
            </h2>
            <Badge variant="outline" className="text-[0.5rem] sm:text-[0.5625rem] retro bg-background text-foreground border-foreground ml-1">
              {teams.length}/12 SALVOS
            </Badge>
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              playRetroSelectSound();
              onClose();
            }}
            className="text-[0.5625rem] retro h-7 px-2 bg-background text-foreground hover:text-foreground"
          >
            <X className="size-3 mr-1" />
            FECHAR
          </Button>
        </div>

        {/* Filter and Search Bar */}
        <div className="flex shrink-0 items-center gap-2 border-b-2 border-foreground/30 bg-muted/40 p-2.5 sm:p-3">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Buscar por nome do time ou Pokémon..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-8 w-full border-2 border-foreground bg-background pl-8 pr-8 text-[0.625rem] sm:text-[0.6875rem] retro placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            )}
          </div>
        </div>

        {/* Action Error Banner */}
        {actionError && (
          <div className="flex items-center gap-2 bg-destructive/15 border-b-2 border-destructive px-3 py-1.5 text-destructive text-[0.625rem] retro">
            <ShieldAlert className="size-3.5 shrink-0" />
            <span className="flex-1">{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-xs hover:opacity-80"
            >
              ✕
            </button>
          </div>
        )}

        {/* Content Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 bg-retro-dots">
          {loading ? (
            <SavedTeamsGridSkeleton />
          ) : filteredTeams.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center p-8 text-center">
              <Image
                src="/pokeball-pixel.svg"
                alt="Pokébola"
                width={40}
                height={40}
                className="pixelated opacity-40 mb-3"
              />
              {teams.length === 0 ? (
                <>
                  <p className="text-[0.6875rem] retro font-bold mb-1">NENHUM TIME SALVO</p>
                  <p className="text-[0.5625rem] retro text-muted-foreground max-w-sm leading-relaxed">
                    Monte um time na arena de batalha e clique em &quot;GRAVAR TIME&quot; para salvá-lo aqui.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-[0.6875rem] retro font-bold mb-1">NENHUM RESULTADO ENCONTRADO</p>
                  <p className="text-[0.5625rem] retro text-muted-foreground">
                    Nenhum time corresponde ao termo &quot;{searchQuery}&quot;.
                  </p>
                </>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
              {filteredTeams.map((team) => {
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
                  <div
                    key={team.id}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest("button, input, form")) return;
                      playRetroSelectSound();
                      onOpen(team);
                    }}
                    className={`relative flex flex-col border-3 bg-card p-3 shadow-md transition-all cursor-pointer ${
                      isCurrent
                        ? "border-primary ring-2 ring-primary/40 bg-primary/5"
                        : "border-foreground/60 hover:border-foreground hover:bg-muted/10"
                    }`}
                  >
                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-2 mb-2 pb-2 border-b border-foreground/20">
                      <div className="min-w-0 flex-1">
                        {editingTeamId === team.id ? (
                          <form
                            className="flex items-center gap-1.5"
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
                              className="h-7 w-full border-2 border-foreground bg-background px-2 text-[0.625rem] retro"
                            />
                            <Button
                              type="submit"
                              size="sm"
                              disabled={busy}
                              className="text-[0.5rem] retro h-7 px-2"
                            >
                              <Check className="size-3" />
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingTeamId(null)}
                              className="text-[0.5rem] retro h-7 px-2"
                            >
                              ✕
                            </Button>
                          </form>
                        ) : (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="truncate text-[0.6875rem] sm:text-xs retro font-bold text-foreground">
                              {team.name}
                            </h3>
                            {isCurrent && (
                              <Badge className="text-[0.5rem] retro bg-emerald-600 text-white uppercase py-0 px-1.5 animate-pulse">
                                EM USO
                              </Badge>
                            )}
                          </div>
                        )}
                        <p className="text-[0.5rem] retro text-muted-foreground mt-0.5">
                          Atualizado em {formattedDate} • {members.length}/6 Pokémon
                        </p>
                      </div>

                      {/* Header quick actions */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            playRetroSelectSound();
                            setEditName(team.name);
                            setEditingTeamId(team.id);
                          }}
                          disabled={busy}
                          title="Renomear time"
                          className="p-1 hover:bg-muted text-muted-foreground hover:text-foreground border border-foreground/30 transition-colors cursor-pointer"
                        >
                          <Pencil className="size-3" />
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
                          title="Duplicar time (cria uma cópia na biblioteca)"
                          className="p-1 hover:bg-muted text-muted-foreground hover:text-foreground border border-foreground/30 transition-colors cursor-pointer"
                        >
                          <Copy className="size-3" />
                        </button>
                      </div>
                    </div>

                    {/* Pokémon Slots Preview */}
                    <div className="grid grid-cols-3 gap-1.5 sm:gap-2 my-2">
                      {members.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center gap-1.5 border border-foreground/30 bg-muted/30 p-1.5 rounded-sm"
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
                            <p className="truncate text-[0.5rem] retro uppercase font-bold leading-tight">
                              {p.name}
                            </p>
                            <div className="flex gap-0.5 mt-0.5 flex-wrap">
                              {p.types.map((type) => {
                                const style = TYPE_COLORS[type.toLowerCase()];
                                return (
                                  <span
                                    key={type}
                                    className={`text-[0.4375rem] px-1 py-0 uppercase font-mono font-bold ${
                                      style ? `${style.bg} ${style.text}` : "bg-zinc-700 text-white"
                                    }`}
                                  >
                                    {style?.label.slice(0, 3) ?? type.slice(0, 3)}
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      ))}
                      {/* Empty slots placeholders */}
                      {Array.from({ length: 6 - members.length }).map((_, idx) => (
                        <div
                          key={`empty-${idx}`}
                          className="flex items-center justify-center border border-dashed border-foreground/20 bg-muted/10 p-1.5 h-11"
                        >
                          <span className="text-[0.5rem] retro text-muted-foreground/40">VAZIO</span>
                        </div>
                      ))}
                    </div>

                    {/* Team overview pills */}
                    <div className="flex items-center justify-between text-[0.5rem] retro text-muted-foreground mt-auto pt-2 border-t border-foreground/15">
                      <div className="flex items-center gap-1 flex-wrap">
                        <span className="font-bold">Tipos:</span>
                        {uniqueTypes.map((type) => {
                          const style = TYPE_COLORS[type.toLowerCase()];
                          return (
                            <span
                              key={type}
                              className={`text-[0.4375rem] px-1 py-0 uppercase font-mono font-bold ${
                                style ? `${style.bg} ${style.text}` : "bg-zinc-700 text-white"
                              }`}
                            >
                              {style?.label ?? type}
                            </span>
                          );
                        })}
                      </div>
                      <span className="shrink-0 ml-1 font-mono">
                        BST Médio: <strong className="text-foreground">{avgBst}</strong>
                      </span>
                    </div>

                    {/* Card Footer Actions */}
                    <div className="mt-3 pt-2 flex items-center justify-between gap-2 border-t border-foreground/20">
                      {confirmDeleteId === team.id ? (
                        <div className="flex items-center justify-between w-full gap-2 bg-destructive/10 p-1 border border-destructive">
                          <span className="text-[0.5rem] retro text-destructive font-bold">
                            APAGAR TIME?
                          </span>
                          <div className="flex gap-1">
                            <Button
                              type="button"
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
                              className="text-[0.5rem] retro h-6 px-2 bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              SIM, APAGAR
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-[0.5rem] retro h-6 px-2"
                            >
                              CANCELAR
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant={isCurrent ? "outline" : "default"}
                            disabled={busy}
                            onClick={() => {
                              playRetroSelectSound();
                              onOpen(team);
                            }}
                            className={`text-[0.5625rem] retro h-8 flex-1 flex items-center justify-center gap-1 cursor-pointer ${
                              isCurrent ? "border-emerald-600 text-emerald-600" : "bg-primary text-primary-foreground"
                            }`}
                          >
                            <Play className="size-3 fill-current" />
                            {isCurrent ? "RECARREGAR NA ARENA" : "USAR / CARREGAR TIME"}
                          </Button>

                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => {
                              playRetroSelectSound();
                              setActionError(null);
                              setConfirmDeleteId(team.id);
                            }}
                            className="text-[0.5625rem] retro h-8 px-2 text-destructive hover:bg-destructive/10 border-destructive/50"
                            title="Excluir time"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex shrink-0 items-center justify-between border-t-2 border-foreground/30 bg-muted/50 px-3 py-2 text-[0.5625rem] retro text-muted-foreground">
          <span>DICA: Use &quot;CARREGAR NA ARENA&quot; para enviar a equipe para simulação.</span>
          <span className="font-mono">Total: {teams.length} times</span>
        </div>
      </div>
    </div>
  );
}
