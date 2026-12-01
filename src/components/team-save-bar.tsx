"use client";

import { useEffect, useRef, useState } from "react";
import { Plus, Copy, Pencil, Check, X, ShieldAlert, MoreVertical, FolderOpen, Share2 } from "lucide-react";
import { Button } from "@/components/ui/8bit/button";
import { TEAM_NAME_MAX } from "@/features/teams/types";
import { type TeamEditorStatus, canSave, saveTeamEnabled, saveTeamTitle } from "@/features/teams/editor";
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
  onShare?: () => void;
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
  onShare,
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
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex flex-wrap items-center justify-start gap-2 sm:justify-end">
        {editing ? (
          <form
            className="flex min-w-0 max-w-full flex-wrap items-center gap-1"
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
              className="v3-font-mono min-h-8 w-40 max-w-full rounded-none border-2 border-v3-ink bg-white px-2 py-1 text-[0.8125rem] text-v3-ink"
            />
            <button
              type="submit"
              disabled={busy}
              aria-label="Confirmar nome"
              className="inline-flex min-h-8 min-w-8 cursor-pointer items-center justify-center rounded-none border-2 border-v3-ink bg-v3-green text-white"
            >
              <Check className="size-3.5" />
            </button>
            <button
              type="button"
              aria-label="Cancelar renomeação"
              onClick={() => setEditing(false)}
              className="inline-flex min-h-8 min-w-8 cursor-pointer items-center justify-center rounded-none border-2 border-v3-ink bg-v3-cream-2 text-v3-ink"
            >
              <X className="size-3.5" />
            </button>
          </form>
        ) : (
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="v3-font-pixel text-[0.8125rem] font-bold tracking-[0.06em] uppercase text-v3-ink [overflow-wrap:anywhere]">
              {openName ?? "TIME ATUAL"}
            </span>

            {openName && (
              <button
                type="button"
                onClick={startRename}
                disabled={busy}
                title="Renomear time"
                aria-label="Renomear time"
                className="cursor-pointer p-1 text-v3-ink-2 hover:text-v3-ink"
              >
                <Pencil className="size-3.5" />
              </button>
            )}

            {status === "saved" && (
              <span
                data-slot="team-status-badge"
                data-status="saved"
                className="v3-font-pixel rounded-none border-2 border-v3-green bg-v3-green px-2 py-0.5 text-[0.75rem] font-bold uppercase text-white"
              >
                SALVO
              </span>
            )}
            {status === "dirty" && (
              <span
                data-slot="team-status-badge"
                data-status="dirty"
                className="v3-font-pixel rounded-none border-2 border-v3-ink bg-v3-gold px-2 py-0.5 text-[0.75rem] font-bold uppercase text-v3-ink"
              >
                NÃO SALVO
              </span>
            )}
            {status === "unsaved" && (
              <span
                data-slot="team-status-badge"
                data-status="unsaved"
                className="v3-font-pixel rounded-none border-2 border-v3-gold bg-v3-gold/30 px-2 py-0.5 text-[0.75rem] font-bold uppercase text-v3-ink"
              >
                NÃO GRAVADO
              </span>
            )}
          </div>
        )}

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            disabled={!saveEnabled || busy}
            onClick={onSave}
            title="Salvar alterações (Ctrl+S)"
            className="v3-font-pixel inline-flex min-h-8 cursor-pointer items-center justify-center rounded-none border-2 border-v3-ink bg-v3-ink px-3 py-1 text-[0.8125rem] font-bold tracking-[0.08em] uppercase text-v3-cream hover:bg-v3-night-2 disabled:cursor-not-allowed disabled:opacity-45"
          >
            SALVAR
          </button>

          {onShare && (
            <button
              type="button"
              disabled={count === 0}
              onClick={() => {
                playRetroSelectSound();
                onShare();
              }}
              aria-label="Compartilhar time"
              title="Copiar link para compartilhar este time"
              className="inline-flex min-h-8 min-w-8 cursor-pointer items-center justify-center rounded-none border-2 border-v3-ink bg-white text-v3-ink hover:bg-v3-cream-2 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Share2 className="size-4" />
            </button>
          )}

          <div ref={menuRef} className="relative">
            <button
              type="button"
              aria-label="Mais opções do time"
              title="Mais opções"
              onClick={() => {
                playRetroSelectSound();
                setMenuOpen((prev) => !prev);
              }}
              className={`inline-flex min-h-8 min-w-8 cursor-pointer items-center justify-center rounded-none border-2 border-v3-ink text-v3-ink ${
                menuOpen ? "bg-v3-gold" : "bg-white hover:bg-v3-cream-2"
              }`}
            >
              <MoreVertical className="size-4" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full z-50 mt-1 w-[min(15rem,calc(100vw-2rem))] rounded-none border-4 border-v3-ink bg-v3-cream p-1.5 text-v3-ink v3-bevel-cream"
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
                    className="v3-font-pixel flex w-full cursor-pointer items-center gap-2 px-2 py-1.5 text-left text-[0.8125rem] font-bold uppercase hover:bg-v3-cream-2"
                  >
                    <FolderOpen className="size-3.5 text-v3-blue" />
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
                    className="v3-font-pixel flex w-full cursor-pointer items-center gap-2 px-2 py-1.5 text-left text-[0.8125rem] font-bold uppercase hover:bg-v3-cream-2"
                  >
                    <Pencil className="size-3.5 text-v3-ink-2" />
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
                  className="v3-font-pixel flex w-full cursor-pointer items-center gap-2 px-2 py-1.5 text-left text-[0.8125rem] font-bold uppercase hover:bg-v3-cream-2 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Copy className="size-3.5 text-v3-ink-2" />
                  <span>Salvar como Cópia</span>
                </button>

                {onShare && (
                  <button
                    type="button"
                    disabled={count === 0}
                    onClick={() => {
                      playRetroSelectSound();
                      setMenuOpen(false);
                      onShare();
                    }}
                    className="v3-font-pixel flex w-full cursor-pointer items-center gap-2 px-2 py-1.5 text-left text-[0.8125rem] font-bold uppercase hover:bg-v3-cream-2 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Share2 className="size-3.5 text-v3-blue" />
                    <span>Compartilhar Time</span>
                  </button>
                )}

                <div className="my-1 h-0.5 bg-v3-ink/20" />

                <button
                  type="button"
                  disabled={!newEnabled || busy}
                  onClick={() => {
                    setMenuOpen(false);
                    onNew();
                  }}
                  className="v3-font-pixel flex w-full cursor-pointer items-center gap-2 px-2 py-1.5 text-left text-[0.8125rem] font-bold uppercase text-v3-red hover:bg-v3-red-soft disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="size-3.5" />
                  <span>Limpar / Novo</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {(renameError || actionError) && (
        <div
          role="alert"
          className="v3-caption flex items-center gap-1.5 border-2 border-v3-red bg-v3-red-soft px-2 py-1 text-[0.75rem] font-semibold text-v3-red"
        >
          <ShieldAlert className="size-3.5 shrink-0" />
          <span>{renameError || actionError}</span>
        </div>
      )}
    </div>
  );
}

const SAVE_STATUS_BADGE: Record<
  Exclude<TeamEditorStatus, "empty">,
  { label: string; className: string }
> = {
  saved: {
    label: "SALVO",
    className: "border-v3-green bg-v3-green text-white",
  },
  dirty: {
    label: "NÃO SALVO",
    className: "border-v3-ink bg-v3-gold text-v3-ink",
  },
  unsaved: {
    label: "NÃO GRAVADO",
    className: "border-v3-gold bg-v3-gold/30 text-v3-ink",
  },
};

export type SaveTeamButtonProps = {
  status: TeamEditorStatus;
  count: number;
  busy: boolean;
  openName?: string | null;
  onSave: () => void;
};

export function SaveTeamButton({
  status,
  count,
  busy,
  openName = null,
  onSave,
}: SaveTeamButtonProps) {
  const saveEnabled = saveTeamEnabled(status, count);
  const badge = status === "empty" ? null : SAVE_STATUS_BADGE[status];
  const title = saveTeamTitle(status, count, openName);

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {badge ? (
        <span
          data-slot="team-status-badge"
          data-status={status}
          className={`v3-font-pixel rounded-none border-2 px-2 py-0.5 text-[0.75rem] font-bold uppercase ${badge.className}`}
        >
          {badge.label}
        </span>
      ) : null}
      <Button
        type="button"
        v3Tone="gold"
        size="sm"
        disabled={!saveEnabled || busy}
        onClick={onSave}
        title={title}
        aria-label={title}
        data-slot="save-team-button"
      >
        SALVAR TIME
      </Button>
    </div>
  );
}
