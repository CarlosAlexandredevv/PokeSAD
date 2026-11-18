"use client";

import { useEffect, useRef, useState } from "react";
import { Save, Plus, Copy, Pencil, Check, X, ShieldAlert, MoreVertical, FolderOpen } from "lucide-react";
import { Button } from "@/components/ui/8bit/button";
import { Badge } from "@/components/ui/8bit/badge";
import { TEAM_NAME_MAX } from "@/features/teams/types";
import { type TeamEditorStatus, canSave } from "@/features/teams/editor";
import { playRetroSelectSound } from "@/features/audio/sound-effects";

export type TeamSaveBarProps = {
  openName: string | null;
  status: TeamEditorStatus;
  count: number;
  busy: boolean;
  onSave: () => void;
  onCopy: () => void;
  onNew: () => void;
  onRename: (name: string) => Promise<string | null>;
  onOpenLibrary?: () => void;
  error: string | null;
};

export function TeamSaveBar({
  openName,
  status,
  count,
  busy,
  onSave,
  onCopy,
  onNew,
  onRename,
  onOpenLibrary,
  error: actionError,
}: TeamSaveBarProps) {
  const [editing, setEditing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [draft, setDraft] = useState(openName ?? "");
  const [renameError, setRenameError] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const saveEnabled = (status === "unsaved" || status === "dirty") && canSave(count);
  const copyEnabled = canSave(count);
  const newEnabled = count > 0 || openName !== null;

  // Keyboard shortcut Ctrl+S / Cmd+S
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        if (saveEnabled && !busy) {
          onSave();
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [saveEnabled, busy, onSave]);

  // Handle outside click & escape for 3 dots menu
  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(e: PointerEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    }

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  function startRename() {
    if (openName === null) return;
    setDraft(openName);
    setRenameError(null);
    setEditing(true);
  }

  async function commitRename() {
    const error = await onRename(draft);
    setRenameError(error);
    if (!error) setEditing(false);
  }

  return (
    <div className="flex shrink-0 flex-col gap-1 border-2 border-foreground bg-card px-2.5 py-1.5 text-card-foreground shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Left: Team name & status badge */}
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          {editing ? (
            <form
              className="flex min-w-0 flex-1 items-center gap-1"
              onSubmit={(event) => {
                event.preventDefault();
                void commitRename();
              }}
            >
              <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.preventDefault();
                    setEditing(false);
                    setRenameError(null);
                    setDraft(openName ?? "");
                  }
                }}
                maxLength={TEAM_NAME_MAX}
                aria-label="Novo nome do time"
                autoFocus
                className="h-8 min-w-0 w-full max-w-44 flex-1 border-2 border-foreground bg-background px-2 text-[0.625rem] retro"
              />
              <Button type="submit" size="sm" disabled={busy} className="h-7 text-[0.5rem] retro px-2">
                <Check className="size-3" />
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 text-[0.5rem] retro px-2"
                onClick={() => setEditing(false)}
              >
                <X className="size-3" />
              </Button>
            </form>
          ) : (
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <span className="truncate text-[0.625rem] sm:text-[0.6875rem] retro font-bold text-foreground">
                {openName ?? "TIME ATUAL"}
              </span>

              {openName && (
                <button
                  type="button"
                  onClick={startRename}
                  disabled={busy}
                  title="Renomear time"
                  className="p-0.5 text-muted-foreground hover:text-foreground opacity-70 hover:opacity-100 cursor-pointer"
                >
                  <Pencil className="size-3" />
                </button>
              )}

              {/* Status Badge */}
              {status === "saved" && (
                <Badge
                  data-slot="team-status-badge"
                  data-status="saved"
                  className="bg-emerald-600/90 text-white text-[0.5rem] retro py-0 px-1.5 border-emerald-700"
                >
                  SALVO
                </Badge>
              )}
              {status === "dirty" && (
                <Badge
                  data-slot="team-status-badge"
                  data-status="dirty"
                  className="bg-amber-500/90 text-zinc-950 text-[0.5rem] retro py-0 px-1.5 border-amber-600 animate-pulse"
                >
                  NÃO SALVO
                </Badge>
              )}
              {status === "unsaved" && (
                <Badge
                  data-slot="team-status-badge"
                  data-status="unsaved"
                  className="bg-blue-600/90 text-white text-[0.5rem] retro py-0 px-1.5 border-blue-700"
                >
                  NÃO GRAVADO
                </Badge>
              )}
            </div>
          )}
        </div>

        {/* Right: Primary Save Button + 3 Dots Menu (More Options) */}
        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!saveEnabled || busy}
            onClick={onSave}
            title="Salvar alterações (Ctrl+S)"
            className={`text-[0.5625rem] retro h-7 px-2.5 flex items-center gap-1 cursor-pointer ${
              saveEnabled
                ? "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm"
                : "bg-background text-foreground opacity-60"
            }`}
          >
            <Save className="size-3" />
            <span>SALVAR</span>
          </Button>

          {/* 3 Dots Menu Button */}
          <div ref={menuRef} className="relative">
            <Button
              type="button"
              size="sm"
              variant="outline"
              aria-label="Mais opções do time"
              title="Mais opções"
              onClick={() => {
                playRetroSelectSound();
                setMenuOpen((prev) => !prev);
              }}
              className={`h-7 px-1.5 text-[0.5625rem] retro flex items-center justify-center cursor-pointer ${
                menuOpen ? "bg-muted border-foreground" : ""
              }`}
            >
              <MoreVertical className="size-3.5" />
            </Button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-1 w-52 border-3 border-foreground bg-card p-1.5 shadow-xl z-50 animate-in fade-in zoom-in-95 text-foreground"
              >
                {onOpenLibrary && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      playRetroSelectSound();
                      setMenuOpen(false);
                      onOpenLibrary();
                    }}
                    className="flex items-center gap-2 w-full p-1.5 text-left text-[0.5625rem] retro hover:bg-muted cursor-pointer transition-colors"
                  >
                    <FolderOpen className="size-3 text-muted-foreground" />
                    <span>Usar Time Existente</span>
                  </button>
                )}

                {openName && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setMenuOpen(false);
                      startRename();
                    }}
                    className="flex items-center gap-2 w-full p-1.5 text-left text-[0.5625rem] retro hover:bg-muted cursor-pointer transition-colors"
                  >
                    <Pencil className="size-3 text-muted-foreground" />
                    <span>Renomear Time</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={!copyEnabled || busy}
                  onClick={() => {
                    setMenuOpen(false);
                    onCopy();
                  }}
                  className="flex items-center gap-2 w-full p-1.5 text-left text-[0.5625rem] retro hover:bg-muted cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Copy className="size-3 text-muted-foreground" />
                  <span>Salvar como Cópia</span>
                </button>

                <div className="h-px bg-foreground/20 my-1" />

                <button
                  type="button"
                  disabled={!newEnabled || busy}
                  onClick={() => {
                    setMenuOpen(false);
                    onNew();
                  }}
                  className="flex items-center gap-2 w-full p-1.5 text-left text-[0.5625rem] retro text-destructive hover:bg-destructive/10 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Plus className="size-3" />
                  <span>Limpar / Novo</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Error messages banner */}
      {(renameError || actionError) && (
        <div className="flex items-center gap-1 text-[0.5625rem] retro text-destructive bg-destructive/10 p-1 border border-destructive/40">
          <ShieldAlert className="size-3 shrink-0" />
          <span>{renameError || actionError}</span>
        </div>
      )}
    </div>
  );
}
