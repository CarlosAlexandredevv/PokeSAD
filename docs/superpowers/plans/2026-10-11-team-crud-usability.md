# CRUD do time na arena — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar o painel inline de times por uma barra no card azul, uma gaveta sobre a arena e gestos de adicionar, trocar, ordenar e remover no slot.

**Architecture:** Funções puras em `src/features/teams/editor.ts` decidem estado, permissão de gravar, escolhas do aviso e a troca com o vizinho. Componentes novos só desenham. `TeamBuilderArena` continua dona do elenco e chama as actions que já existem (`listTeams`, `createTeam`, `updateTeam`, `renameTeam`, `deleteTeam`).

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript estrito, Tailwind, testes com `node:test` e `node --experimental-strip-types`.

## Global Constraints

- O editor do time continua na arena. A gaveta só guarda e recupera o time aliado. A equipe inimiga segue só na análise.
- Nenhuma action nova, campo novo ou mudança de fórmula de recomendação.
- Nome passa por `validateTeamName` antes do envio. Nome repetido e limite de 12 continuam decididos no servidor.
- `canSave` é verdadeiro só para contagem de 1 a 6.
- A ordem dos ids faz parte de `saved` e `dirty`, via `samePokemonIds`.
- Textos de interface em português do Brasil, em caixa alta como o restante da arena. Identificadores em inglês.
- TypeScript estrito, sem `any`. `editor.ts` não faz I/O, `fetch` nem lê `process.env`.
- Abaixo de `lg`, a gaveta ocupa a tela. De `lg` para cima, painel fixo à direita com cerca de 360px.
- Sem gravação automática, sem arrastar para reordenar, sem aviso ao sair da conta.

---

### Task 1: Funções puras do editor

**Files:**
- Create: `src/features/teams/editor.ts`
- Test: `src/features/teams/editor.test.ts`

**Interfaces:**
- Consumes: `samePokemonIds` de `src/features/teams/validate.ts`
- Produces:
  - `TeamEditorStatus = "empty" | "unsaved" | "saved" | "dirty"`
  - `LeaveChoice = "save-and-continue" | "discard-and-continue" | "restore" | "cancel"`
  - `LeaveIntent = "new" | "open"`
  - `teamStatus(savedIds: readonly number[] | null, allyIds: readonly number[]): TeamEditorStatus`
  - `canSave(count: number): boolean`
  - `leaveChoices(status: TeamEditorStatus, allyCount: number): LeaveChoice[]`
  - `swapNeighbor(ids: readonly number[], index: number, direction: "previous" | "next"): number[]`
  - `STATUS_LABEL: Record<TeamEditorStatus, string>`
  - `leaveActionLabel(choice: LeaveChoice, intent: LeaveIntent): string`

- [ ] **Step 1: Write the failing test**

Criar `src/features/teams/editor.test.ts`:

```ts
import assert from "node:assert/strict";
import test from "node:test";
import {
  STATUS_LABEL,
  canSave,
  leaveActionLabel,
  leaveChoices,
  swapNeighbor,
  teamStatus,
} from "./editor.ts";

test("sem time aberto a arena vazia é empty e com ids é unsaved", () => {
  assert.equal(teamStatus(null, []), "empty");
  assert.equal(teamStatus(null, [25]), "unsaved");
  assert.equal(teamStatus(null, [25, 6, 9, 3, 1, 4, 7]), "unsaved");
});

test("time aberto salvo confere a ordem e ordem diferente é dirty", () => {
  assert.equal(teamStatus([25, 1], [25, 1]), "saved");
  assert.equal(teamStatus([25, 1], [1, 25]), "dirty");
  assert.equal(teamStatus([25, 1], []), "dirty");
});

test("canSave aceita 1 e 6 e recusa 0 e 7", () => {
  assert.equal(canSave(0), false);
  assert.equal(canSave(1), true);
  assert.equal(canSave(6), true);
  assert.equal(canSave(7), false);
});

test("saved e empty não pedem aviso", () => {
  assert.deepEqual(leaveChoices("saved", 3), []);
  assert.deepEqual(leaveChoices("empty", 0), []);
});

test("elenco de 1 a 6 pede salvar, descartar e cancelar", () => {
  assert.deepEqual(leaveChoices("unsaved", 3), [
    "save-and-continue",
    "discard-and-continue",
    "cancel",
  ]);
  assert.deepEqual(leaveChoices("dirty", 6), [
    "save-and-continue",
    "discard-and-continue",
    "cancel",
  ]);
});

test("dirty com 0 pokémon restaura", () => {
  assert.deepEqual(leaveChoices("dirty", 0), ["restore", "cancel"]);
});

test("unsaved fora de 1 a 6 descarta e cancela", () => {
  assert.deepEqual(leaveChoices("unsaved", 7), ["discard-and-continue", "cancel"]);
});

test("rótulos da barra e do aviso", () => {
  assert.equal(STATUS_LABEL.empty, "VAZIO");
  assert.equal(STATUS_LABEL.unsaved, "NÃO GRAVADO");
  assert.equal(STATUS_LABEL.saved, "SALVO");
  assert.equal(STATUS_LABEL.dirty, "ALTERADO");
  assert.equal(leaveActionLabel("save-and-continue", "new"), "SALVAR E COMEÇAR");
  assert.equal(leaveActionLabel("save-and-continue", "open"), "SALVAR E ABRIR");
  assert.equal(leaveActionLabel("discard-and-continue", "new"), "DESCARTAR E SEGUIR");
  assert.equal(leaveActionLabel("restore", "open"), "RESTAURAR");
  assert.equal(leaveActionLabel("cancel", "new"), "CANCELAR");
});

test("troca com o vizinho e as pontas devolvem cópia com a mesma ordem", () => {
  assert.deepEqual(swapNeighbor([1, 4, 7], 1, "previous"), [4, 1, 7]);
  assert.deepEqual(swapNeighbor([1, 4, 7], 1, "next"), [1, 7, 4]);
  assert.deepEqual(swapNeighbor([1, 4, 7], 0, "previous"), [1, 4, 7]);
  assert.deepEqual(swapNeighbor([1, 4, 7], 2, "next"), [1, 4, 7]);
  assert.deepEqual(swapNeighbor([1, 4], 5, "next"), [1, 4]);
  const original = [1, 4];
  const copy = swapNeighbor(original, 0, "previous");
  assert.notEqual(copy, original);
  assert.deepEqual(copy, original);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --experimental-strip-types --test src/features/teams/editor.test.ts`

Expected: FAIL. O módulo `./editor.ts` não existe.

- [ ] **Step 3: Write minimal implementation**

Criar `src/features/teams/editor.ts`:

```ts
import { samePokemonIds } from "./validate";

export type TeamEditorStatus = "empty" | "unsaved" | "saved" | "dirty";

export type LeaveChoice =
  | "save-and-continue"
  | "discard-and-continue"
  | "restore"
  | "cancel";

export type LeaveIntent = "new" | "open";

export const STATUS_LABEL: Record<TeamEditorStatus, string> = {
  empty: "VAZIO",
  unsaved: "NÃO GRAVADO",
  saved: "SALVO",
  dirty: "ALTERADO",
};

export function teamStatus(
  savedIds: readonly number[] | null,
  allyIds: readonly number[],
): TeamEditorStatus {
  if (savedIds === null) return allyIds.length === 0 ? "empty" : "unsaved";
  return samePokemonIds(savedIds, allyIds) ? "saved" : "dirty";
}

export function canSave(count: number): boolean {
  return count >= 1 && count <= 6;
}

export function leaveChoices(status: TeamEditorStatus, allyCount: number): LeaveChoice[] {
  if (status === "saved" || status === "empty") return [];
  if (canSave(allyCount)) {
    return ["save-and-continue", "discard-and-continue", "cancel"];
  }
  if (status === "dirty") return ["restore", "cancel"];
  return ["discard-and-continue", "cancel"];
}

export function leaveActionLabel(choice: LeaveChoice, intent: LeaveIntent): string {
  if (choice === "save-and-continue") {
    return intent === "new" ? "SALVAR E COMEÇAR" : "SALVAR E ABRIR";
  }
  if (choice === "discard-and-continue") return "DESCARTAR E SEGUIR";
  if (choice === "restore") return "RESTAURAR";
  return "CANCELAR";
}

export function swapNeighbor(
  ids: readonly number[],
  index: number,
  direction: "previous" | "next",
): number[] {
  const target = direction === "previous" ? index - 1 : index + 1;
  const copy = [...ids];
  const current = copy[index];
  const neighbor = copy[target];
  if (current === undefined || neighbor === undefined) return copy;
  copy[index] = neighbor;
  copy[target] = current;
  return copy;
}
```

`editor.ts` importa `./validate` sem sufixo, como `validate.ts` importa `./types`. O teste importa `./editor.ts` com sufixo, como `validate.test.ts`. O app Next importa `@/features/teams/editor`, sem sufixo.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --experimental-strip-types --test src/features/teams/editor.test.ts`

Expected: 9 testes ok, exit code 0.

- [ ] **Step 5: Commit**

```bash
git add src/features/teams/editor.ts src/features/teams/editor.test.ts
git commit -m "test: cobrir estado, aviso e ordem do editor de time"
```

---

### Task 2: Diálogos de nome e de saída

**Files:**
- Create: `src/components/team-name-dialog.tsx`
- Create: `src/components/team-leave-dialog.tsx`

**Interfaces:**
- Consumes: `LeaveChoice`, `LeaveIntent`, `leaveActionLabel` da Task 1. `TEAM_NAME_MAX` de `@/features/teams/types`. `Button` de `@/components/ui/8bit/button`.
- Produces:
  - `TeamNameDialog({ open, title, busy, error, onConfirm, onCancel })` com `onConfirm: (name: string) => void`
  - `TeamLeaveDialog({ open, intent, choices, busy, error, onChoice })` com `onChoice: (choice: LeaveChoice) => void`

Não há runner de componente neste repositório. A verificação desta tarefa é o typecheck. O comportamento dos rótulos já está coberto na Task 1.

- [ ] **Step 1: Write the name dialog**

Criar `src/components/team-name-dialog.tsx`:

```tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/8bit/button";
import { TEAM_NAME_MAX } from "@/features/teams/types";

export type TeamNameDialogProps = {
  open: boolean;
  title: string;
  busy: boolean;
  error: string | null;
  onConfirm: (name: string) => void;
  onCancel: () => void;
};

export function TeamNameDialog({
  open,
  title,
  busy,
  error,
  onConfirm,
  onCancel,
}: TeamNameDialogProps) {
  const [name, setName] = useState("");
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4">
      <form
        role="dialog"
        aria-label={title}
        className="w-full max-w-sm border-4 border-foreground bg-card p-4"
        onSubmit={(event) => {
          event.preventDefault();
          onConfirm(name);
        }}
      >
        <h2 className="mb-3 text-xs retro">{title}</h2>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={TEAM_NAME_MAX}
          aria-label="Nome do time"
          autoFocus
          className="h-8 w-full border-2 border-foreground bg-background px-2 text-[11px] retro"
        />
        {error ? <p className="mt-2 text-[10px] retro text-destructive">{error}</p> : null}
        <div className="mt-3 flex gap-2">
          <Button type="submit" size="sm" disabled={busy} className="text-[9px] retro">
            GRAVAR
          </Button>
          <Button type="button" size="sm" variant="outline" disabled={busy} className="text-[9px] retro" onClick={onCancel}>
            CANCELAR
          </Button>
        </div>
      </form>
    </div>
  );
}
```

Quem renderiza passa `key` mudando a cada abertura, para o campo nascer vazio.

- [ ] **Step 2: Write the leave dialog**

Criar `src/components/team-leave-dialog.tsx`:

```tsx
"use client";

import { Button } from "@/components/ui/8bit/button";
import {
  type LeaveChoice,
  type LeaveIntent,
  leaveActionLabel,
} from "@/features/teams/editor";

export type TeamLeaveDialogProps = {
  open: boolean;
  intent: LeaveIntent;
  choices: readonly LeaveChoice[];
  busy: boolean;
  error: string | null;
  onChoice: (choice: LeaveChoice) => void;
};

export function TeamLeaveDialog({
  open,
  intent,
  choices,
  busy,
  error,
  onChoice,
}: TeamLeaveDialogProps) {
  if (!open || choices.length === 0) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-background/80 p-4">
      <section role="dialog" aria-label="Alterações não gravadas" className="w-full max-w-sm border-4 border-foreground bg-card p-4">
        <h2 className="mb-3 text-xs retro">ALTERAÇÕES NÃO GRAVADAS</h2>
        {error ? <p className="mb-2 text-[10px] retro text-destructive">{error}</p> : null}
        <div className="flex flex-wrap gap-2">
          {choices.map((choice) => (
            <Button
              key={choice}
              type="button"
              size="sm"
              variant={choice === "cancel" ? "outline" : "default"}
              disabled={busy}
              className="text-[9px] retro"
              onClick={() => onChoice(choice)}
            >
              {leaveActionLabel(choice, intent)}
            </Button>
          ))}
        </div>
      </section>
    </div>
  );
}
```

- [ ] **Step 3: Typecheck**

Run: `npx tsc --noEmit --pretty false`

Expected: exit code 0. Estes dois arquivos ainda não têm quem os importe. Isso é esperado até a Task 7.

- [ ] **Step 4: Commit**

```bash
git add src/components/team-name-dialog.tsx src/components/team-leave-dialog.tsx
git commit -m "feat: diálogos de nome e de saída do time"
```

---

### Task 3: Barra de salvar

**Files:**
- Create: `src/components/team-save-bar.tsx`

**Interfaces:**
- Consumes: `TeamEditorStatus`, `STATUS_LABEL`, `canSave` da Task 1.
- Produces:

```ts
export type TeamSaveBarProps = {
  openName: string | null;
  status: TeamEditorStatus;
  count: number;
  busy: boolean;
  onSave: () => void;
  onCopy: () => void;
  onNew: () => void;
  onRename: (name: string) => Promise<string | null>;
  error: string | null;
};
```

`openName === null` significa sem time aberto.

- [ ] **Step 1: Write the bar**

Criar `src/components/team-save-bar.tsx`:

```tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/8bit/button";
import { TEAM_NAME_MAX } from "@/features/teams/types";
import { STATUS_LABEL, type TeamEditorStatus, canSave } from "@/features/teams/editor";

export type TeamSaveBarProps = {
  openName: string | null;
  status: TeamEditorStatus;
  count: number;
  busy: boolean;
  onSave: () => void;
  onCopy: () => void;
  onNew: () => void;
  onRename: (name: string) => Promise<string | null>;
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
  error: actionError,
}: TeamSaveBarProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(openName ?? "");
  const [renameError, setRenameError] = useState<string | null>(null);
  const saveEnabled = (status === "unsaved" || status === "dirty") && canSave(count);
  const copyEnabled = canSave(count);
  const newEnabled = count > 0 || openName !== null;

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
    <div className="flex shrink-0 flex-col gap-2 border-b-2 border-blue-600/20 px-3 py-2">
      {editing ? (
        <form
          className="flex gap-1"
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
            className="h-8 min-w-0 flex-1 border-2 border-foreground bg-background px-2 text-[11px] retro"
          />
          <Button type="submit" size="sm" disabled={busy} className="text-[9px] retro">
            GRAVAR
          </Button>
        </form>
      ) : (
        <button
          type="button"
          onClick={startRename}
          disabled={openName === null}
          className="text-left text-[10px] retro text-blue-600 disabled:cursor-default dark:text-blue-400"
        >
          {openName ?? "SEM NOME"}
          {" • "}
          {STATUS_LABEL[status]}
        </button>
      )}
      {renameError ? <p className="text-[10px] retro text-destructive">{renameError}</p> : null}
      {actionError ? <p className="text-[10px] retro text-destructive">{actionError}</p> : null}
      {count === 0 ? (
        <p className="text-[10px] retro text-muted-foreground">Mínimo de 1 Pokémon para gravar.</p>
      ) : null}
      <div className="flex flex-wrap gap-1">
        <Button type="button" size="sm" variant="outline" disabled={!saveEnabled || busy} onClick={onSave} className="text-[9px] retro">
          SALVAR
        </Button>
        <Button type="button" size="sm" variant="outline" disabled={!copyEnabled || busy} onClick={onCopy} className="text-[9px] retro">
          SALVAR CÓPIA
        </Button>
        <Button type="button" size="sm" variant="outline" disabled={!newEnabled || busy} onClick={onNew} className="text-[9px] retro">
          NOVO
        </Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit --pretty false`

Expected: exit code 0.

- [ ] **Step 3: Commit**

```bash
git add src/components/team-save-bar.tsx
git commit -m "feat: barra de salvar o time na arena"
```

---

### Task 4: Slot compartilhado

**Files:**
- Create: `src/components/team-slot.tsx`

**Interfaces:**
- Consumes: `Pokemon` de `@/features/pokemon/pool`, `TYPE_COLORS` de `@/features/pokemon/types`.
- Produces:

```ts
export type TeamSlotProps = {
  pokemon: Pokemon | null;
  index: number;
  tone: "ally" | "opponent";
  canMovePrevious: boolean;
  canMoveNext: boolean;
  onPick: () => void;
  onRemove: () => void;
  onMovePrevious: () => void;
  onMoveNext: () => void;
};
```

Slot vazio ignora setas e lixeira. `onPick` no vazio adiciona. `onPick` no ocupado troca aquele índice. `index` é a posição visível, começando em 0.

- [ ] **Step 1: Write the slot**

Criar `src/components/team-slot.tsx`:

```tsx
"use client";

import Image from "next/image";
import { Plus, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import type { Pokemon } from "@/features/pokemon/pool";
import { TYPE_COLORS } from "@/features/pokemon/types";

export type TeamSlotProps = {
  pokemon: Pokemon | null;
  index: number;
  tone: "ally" | "opponent";
  canMovePrevious: boolean;
  canMoveNext: boolean;
  onPick: () => void;
  onRemove: () => void;
  onMovePrevious: () => void;
  onMoveNext: () => void;
};

export function TeamSlot({
  pokemon,
  index,
  tone,
  canMovePrevious,
  canMoveNext,
  onPick,
  onRemove,
  onMovePrevious,
  onMoveNext,
}: TeamSlotProps) {
  const emptyClass =
    tone === "ally"
      ? "flex h-full min-h-0 flex-col items-center justify-center border-2 border-dashed border-blue-600/40 bg-blue-600/5 p-2 text-blue-600 cursor-pointer dark:text-blue-400"
      : "flex h-full min-h-0 flex-col items-center justify-center border-2 border-dashed border-red-600/40 bg-red-600/5 p-2 text-red-600 cursor-pointer dark:text-red-400";
  const filledClass =
    tone === "ally"
      ? "relative flex h-full min-h-0 flex-col items-center justify-center border-2 border-blue-600/60 bg-background p-2"
      : "relative flex h-full min-h-0 flex-col items-center justify-center border-2 border-red-600/60 bg-background p-2";
  const indexClass =
    tone === "ally"
      ? "absolute top-1.5 left-2 text-[8px] retro text-blue-500"
      : "absolute top-1.5 left-2 text-[8px] retro text-red-500";

  if (!pokemon) {
    return (
      <button type="button" onClick={onPick} className={emptyClass}>
        <Plus className="size-4" />
        <span className="text-[8px] retro">+ ADICIONAR</span>
      </button>
    );
  }

  return (
    <div className={filledClass}>
      <span className={indexClass}>#{index + 1}</span>
      <button type="button" onClick={onRemove} title="Remover" className="absolute top-1 right-1 p-1 text-muted-foreground hover:text-destructive">
        <Trash2 className="size-3.5" />
      </button>
      <button type="button" onClick={onPick} className="flex w-full flex-col items-center cursor-pointer">
        <Image src={pokemon.sprite} alt={pokemon.name} width={56} height={56} unoptimized className="pixelated size-14 object-contain" />
        <span className="w-full truncate text-center text-[10px] retro font-bold capitalize">{pokemon.name}</span>
      </button>
      <div className="mt-0.5 flex flex-wrap justify-center gap-1">
        {pokemon.types.map((typeName) => {
          const cfg = TYPE_COLORS[typeName] || { bg: "bg-zinc-600", text: "text-white", label: typeName };
          return (
            <span key={typeName} className={`px-1 py-0.5 text-[7px] retro uppercase ${cfg.bg} ${cfg.text}`}>
              {cfg.label}
            </span>
          );
        })}
      </div>
      <div className="mt-1 flex gap-1">
        <button type="button" onClick={onMovePrevious} disabled={!canMovePrevious} aria-label="Mover para o slot anterior" className="border border-foreground/40 px-1 disabled:opacity-30">
          <ChevronLeft className="size-3" />
        </button>
        <button type="button" onClick={onMoveNext} disabled={!canMoveNext} aria-label="Mover para o slot seguinte" className="border border-foreground/40 px-1 disabled:opacity-30">
          <ChevronRight className="size-3" />
        </button>
      </div>
    </div>
  );
}
```

As classes de cor são literais. Tailwind não enxerga cor interpolada.

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit --pretty false`

Expected: exit code 0.

- [ ] **Step 3: Commit**

```bash
git add src/components/team-slot.tsx
git commit -m "feat: slot com troca, ordem e remoção"
```

---

### Task 5: Busca marca quem já está no time

**Files:**
- Modify: `src/components/pokemon-search-modal.tsx`
- Modify: `src/components/team-builder-arena.tsx` (só a chamada do modal, para o typecheck continuar verde)

**Interfaces:**
- Consumes: props atuais do modal.
- Produces: `blockedIds?: number[]` no lugar de `excludeIds`. `closeOnSelect?: boolean`, padrão `true`.

Pokémon em `blockedIds` continua na grade, mostra `NO TIME` e o botão fica `disabled`. A lista não os esconde.

- [ ] **Step 1: Change the modal props and the filter**

Em `src/components/pokemon-search-modal.tsx`, trocar o tipo e o default:

```tsx
type PokemonSearchModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (pokemon: Pokemon) => void;
  title: string;
  blockedIds?: number[];
  teamColor?: "blue" | "red";
  closeOnSelect?: boolean;
};
```

Na função, trocar `excludeIds = []` por:

```tsx
blockedIds = [],
closeOnSelect = true,
```

Tirar `excludeIds` da desestruturação. No `useMemo`, a primeira linha deixa de filtrar por id:

```tsx
let list = POKEMON_POOL;
```

A dependência do `useMemo` passa a ser `[query, selectedType]`. `blockedIds` não entra no filtro.

No `onClick` do card do Pokémon:

```tsx
const taken = blockedIds.includes(pokemon.id);
```

O `<button>` do card ganha `disabled={taken}` e a classe `disabled:cursor-not-allowed disabled:opacity-50`. O clique:

```tsx
onClick={() => {
  if (taken) return;
  playRetroHopSound();
  onSelect(pokemon);
  if (closeOnSelect) onClose();
}}
```

Dentro do card, antes do nome, quando `taken` é verdadeiro:

```tsx
{taken ? <span className="text-[8px] retro text-foreground">NO TIME</span> : null}
```

- [ ] **Step 2: Update the current caller**

Em `src/components/team-builder-arena.tsx`, na chamada `<PokemonSearchModal>`, trocar `excludeIds={...}` por:

```tsx
blockedIds={(modalTarget === "ally" ? allyTeam : opponentTeam).map((p) => p.id)}
closeOnSelect
```

`modalTarget` e o restante da chamada permanecem. O modal ainda fecha ao escolher. A Task 7 liga o modo adicionar, que passa `closeOnSelect={false}`.

- [ ] **Step 3: Typecheck**

Run: `npx tsc --noEmit --pretty false`

Expected: exit code 0. Nenhum arquivo ainda importa `excludeIds`.

- [ ] **Step 4: Commit**

```bash
git add src/components/pokemon-search-modal.tsx src/components/team-builder-arena.tsx
git commit -m "feat: busca marca quem já está no time"
```

---

### Task 6: Gaveta de times

**Files:**
- Create: `src/components/saved-teams-drawer.tsx`

**Interfaces:**
- Consumes: `SavedTeam` de `@/features/teams/types`, `getPokemonById` de `@/features/pokemon/pool`.
- Produces:

```ts
export type SavedTeamsDrawerProps = {
  open: boolean;
  teams: SavedTeam[];
  loading: boolean;
  openTeamId: string | null;
  error: string | null;
  busy: boolean;
  onClose: () => void;
  onOpen: (team: SavedTeam) => void;
  onDelete: (id: string) => Promise<string | null>;
};
```

A gaveta não decide aviso de saída. `onOpen` só avisa a arena. Apagar pede confirmação no card.

- [ ] **Step 1: Write the drawer**

Criar `src/components/saved-teams-drawer.tsx`:

```tsx
"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/8bit/button";
import type { SavedTeam } from "@/features/teams/types";
import { getPokemonById } from "@/features/pokemon/pool";

export type SavedTeamsDrawerProps = {
  open: boolean;
  teams: SavedTeam[];
  loading: boolean;
  openTeamId: string | null;
  error: string | null;
  busy: boolean;
  onClose: () => void;
  onOpen: (team: SavedTeam) => void;
  onDelete: (id: string) => Promise<string | null>;
};

export function SavedTeamsDrawer({
  open,
  teams,
  loading,
  openTeamId,
  error,
  busy,
  onClose,
  onOpen,
  onDelete,
}: SavedTeamsDrawerProps) {
  const panelRef = useRef<HTMLElement>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    panelRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-background/80" onClick={onClose}>
      <section
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Times salvos"
        tabIndex={-1}
        className="h-full w-full overflow-y-auto border-4 border-foreground bg-card p-3 outline-none lg:w-[360px]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-[11px] retro">TIMES</h2>
          <Button type="button" size="sm" variant="outline" onClick={onClose} className="text-[9px] retro">
            FECHAR
          </Button>
        </div>
        {error ? <p className="mb-2 text-[10px] retro text-destructive">{error}</p> : null}
        {loading ? <p className="text-[10px] retro text-muted-foreground">Carregando times…</p> : null}
        <ul className="flex flex-col gap-2">
          {teams.map((team) => {
            const sprites = team.pokemonIds.flatMap((id) => {
              const pokemon = getPokemonById(id);
              return pokemon ? [pokemon] : [];
            });
            return (
              <li key={team.id} className="border-2 border-foreground/40 p-2">
                <p className="truncate text-[11px] retro">
                  {team.name}
                  {team.id === openTeamId ? " • ABERTO" : ""}
                </p>
                <p className="text-[9px] retro text-muted-foreground">{sprites.length}/6</p>
                <div className="mt-1 flex gap-1">
                  {sprites.map((pokemon) => (
                    <Image
                      key={pokemon.id}
                      src={pokemon.sprite}
                      alt=""
                      width={24}
                      height={24}
                      unoptimized
                      className="pixelated size-6"
                    />
                  ))}
                </div>
                {confirmDeleteId === team.id ? (
                  <div className="mt-2 flex gap-1">
                    <Button
                      type="button"
                      size="sm"
                      disabled={busy}
                      className="text-[9px] retro"
                      onClick={() => {
                        void (async () => {
                          const failure = await onDelete(team.id);
                          setDeleteError(failure);
                          if (!failure) setConfirmDeleteId(null);
                        })();
                      }}
                    >
                      APAGAR
                    </Button>
                    <Button type="button" size="sm" variant="outline" className="text-[9px] retro" onClick={() => setConfirmDeleteId(null)}>
                      CANCELAR
                    </Button>
                  </div>
                ) : (
                  <div className="mt-2 flex gap-1">
                    <Button type="button" size="sm" variant="outline" className="text-[9px] retro" onClick={() => onOpen(team)}>
                      ABRIR
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="text-[9px] retro"
                      onClick={() => {
                        setDeleteError(null);
                        setConfirmDeleteId(team.id);
                      }}
                    >
                      APAGAR
                    </Button>
                  </div>
                )}
                {confirmDeleteId === team.id && deleteError ? (
                  <p className="mt-2 text-[10px] retro text-destructive">{deleteError}</p>
                ) : null}
              </li>
            );
          })}
        </ul>
        {!loading && teams.length === 0 ? (
          <p className="mt-2 text-[10px] retro text-muted-foreground">Nenhum time salvo ainda.</p>
        ) : null}
      </section>
    </div>
  );
}
```

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit --pretty false`

Expected: exit code 0.

- [ ] **Step 3: Commit**

```bash
git add src/components/saved-teams-drawer.tsx
git commit -m "feat: gaveta de times por cima da arena"
```

---

### Task 7: Ligar a arena e apagar o painel inline

**Files:**
- Modify: `src/components/team-builder-arena.tsx`
- Delete: `src/components/saved-teams-panel.tsx`

**Interfaces:**
- Consumes: todas as produções das Tasks 1 a 6. Actions `createTeam`, `updateTeam`, `renameTeam`, `deleteTeam`, `listTeams`. `validateTeamName`. `getPokemonById`. Props atuais `openTeam`, `onOpenTeamChange`, `onApplyTeam`.
- Produces: a arena com barra, gaveta, slots e os dois modos da busca. `src/components/pokesad-app.tsx` não muda. Avançar para a decisão continua chamando `onAdvanceToDecision` com o elenco da tela, sem gravar.

- [ ] **Step 1: Replace imports and drop the inline panel**

Em `team-builder-arena.tsx`:

- Remover o import de `SavedTeamsPanel`.
- O import de `lucide-react` fica `Swords`, `Sparkles`, `ChevronRight`, `LogOut` e `Dices`. Saem `Plus`, `Trash2`, `Shield` e `Zap`.
- No import de `react`, incluir `Dispatch` e `SetStateAction`, e `useCallback`.
- Adicionar:

```tsx
import { TeamSaveBar } from "@/components/team-save-bar";
import { TeamLeaveDialog } from "@/components/team-leave-dialog";
import { TeamNameDialog } from "@/components/team-name-dialog";
import { SavedTeamsDrawer } from "@/components/saved-teams-drawer";
import { TeamSlot } from "@/components/team-slot";
import { validateTeamName } from "@/features/teams/validate";
import {
  canSave,
  leaveChoices,
  swapNeighbor,
  teamStatus,
  type LeaveChoice,
} from "@/features/teams/editor";
import type { SavedTeam } from "@/features/teams/types";
```

`OpenTeam` continua importado se o arquivo ainda anota `openTeam`. `samePokemonIds` sai do import se ninguém mais usar.

Apagar o JSX `<SavedTeamsPanel ... />` inteiro. Apagar o estado `panelMode` e a função que recebia `"list" | "create"`.

- [ ] **Step 2: Add the editor state and the commands**

Substituir `const [modalTarget, setModalTarget]` e o bloco de save (`saveOpen`, `createNamed`, `renameNamed`, `deleteNamed`, `useSaved`, `openPanel`) por este estado e estas funções. `allyIds`, `refreshTeams` e `dirty` antigos saem. O estado passa a ser calculado por `teamStatus`.

```tsx
type Picker =
  | { grid: "ally" | "opponent"; mode: "add" }
  | { grid: "ally" | "opponent"; mode: "replace"; index: number };

type NameRequest = { purpose: "save" | "copy" | "leave" };
type PendingLeave = { intent: "new" } | { intent: "open"; team: SavedTeam };

const [picker, setPicker] = useState<Picker | null>(null);
const [panelOpen, setPanelOpen] = useState(false);
const [drawerError, setDrawerError] = useState<string | null>(null);
const [leaveError, setLeaveError] = useState<string | null>(null);
const [nameError, setNameError] = useState<string | null>(null);
const [savedTeams, setSavedTeams] = useState<SavedTeam[]>([]);
const [teamsLoading, setTeamsLoading] = useState(false);
const [busy, setBusy] = useState(false);
const [nameRequest, setNameRequest] = useState<NameRequest | null>(null);
const [pendingLeave, setPendingLeave] = useState<PendingLeave | null>(null);
const [barError, setBarError] = useState<string | null>(null);

const allyIds = allyTeam.map((pokemon) => pokemon.id);
const status = teamStatus(openTeam ? openTeam.savedIds : null, allyIds);

async function refreshTeams() {
  setTeamsLoading(true);
  const result = await listTeams();
  setTeamsLoading(false);
  if (!result.ok) {
    setDrawerError(result.error);
    return;
  }
  setDrawerError(null);
  setSavedTeams(result.teams);
}

function openDrawer() {
  setDrawerError(null);
  setPanelOpen(true);
  void refreshTeams();
}

function pokemonFromIds(ids: readonly number[]) {
  return ids.flatMap((id) => {
    const found = getPokemonById(id);
    return found ? [found] : [];
  });
}

function clearArena() {
  setAllyTeam([]);
  onOpenTeamChange(null);
}

function restoreSaved() {
  if (!openTeam) return;
  setAllyTeam(pokemonFromIds(openTeam.savedIds));
}

function finishLeave(pending: PendingLeave) {
  setPendingLeave(null);
  setLeaveError(null);
  if (pending.intent === "new") {
    clearArena();
    return;
  }
  onApplyTeam(pending.team, pokemonFromIds(pending.team.pokemonIds));
  setPanelOpen(false);
}

async function persistOpen(): Promise<string | null> {
  if (!openTeam) return "Time não encontrado.";
  if (!canSave(allyIds.length)) return "Time inválido.";
  const result = await updateTeam(openTeam.id, allyIds);
  if (!result.ok) return result.error;
  onOpenTeamChange({
    id: result.team.id,
    name: result.team.name,
    savedIds: result.team.pokemonIds,
  });
  await refreshTeams();
  return null;
}

function askSave() {
  if (!canSave(allyIds.length)) return;
  if (!openTeam) {
    setNameError(null);
    setBarError(null);
    setNameRequest({ purpose: "save" });
    return;
  }
  setBusy(true);
  void (async () => {
    const error = await persistOpen();
    setBarError(error);
    setBusy(false);
  })();
}

function askCopy() {
  if (!canSave(allyIds.length)) return;
  setNameError(null);
  setNameRequest({ purpose: "copy" });
}

function askNew() {
  const choices = leaveChoices(status, allyIds.length);
  if (choices.length === 0) {
    clearArena();
    return;
  }
  setLeaveError(null);
  setPendingLeave({ intent: "new" });
}

function askOpen(team: SavedTeam) {
  if (openTeam?.id === team.id) {
    setPanelOpen(false);
    return;
  }
  const choices = leaveChoices(status, allyIds.length);
  if (choices.length === 0) {
    onApplyTeam(team, pokemonFromIds(team.pokemonIds));
    setPanelOpen(false);
    return;
  }
  setLeaveError(null);
  setPendingLeave({ intent: "open", team });
}

async function chooseLeave(choice: LeaveChoice) {
  if (!pendingLeave) return;
  if (choice === "cancel") {
    setPendingLeave(null);
    setLeaveError(null);
    return;
  }
  if (choice === "restore") {
    restoreSaved();
    setPendingLeave(null);
    setLeaveError(null);
    return;
  }
  if (choice === "discard-and-continue") {
    finishLeave(pendingLeave);
    return;
  }
  if (!openTeam) {
    setNameError(null);
    setNameRequest({ purpose: "leave" });
    return;
  }
  setBusy(true);
  const error = await persistOpen();
  setBusy(false);
  if (error) {
    setLeaveError(error);
    return;
  }
  finishLeave(pendingLeave);
}

async function submitName(raw: string) {
  const name = validateTeamName(raw);
  if (!name.ok) {
    setNameError(name.error);
    return;
  }
  if (!canSave(allyIds.length)) {
    setNameError("Time inválido.");
    return;
  }
  setBusy(true);
  const result = await createTeam({ name: name.name, pokemonIds: allyIds });
  setBusy(false);
  if (!result.ok) {
    setNameError(result.error);
    return;
  }
  const purpose = nameRequest?.purpose;
  setNameRequest(null);
  setNameError(null);
  setBarError(null);
  await refreshTeams();
  if (purpose === "save" || purpose === "copy") {
    onOpenTeamChange({
      id: result.team.id,
      name: result.team.name,
      savedIds: result.team.pokemonIds,
    });
    return;
  }
  const pending = pendingLeave;
  if (!pending) return;
  finishLeave(pending);
}

function cancelName() {
  setNameRequest(null);
  setNameError(null);
}

async function renameOpen(next: string): Promise<string | null> {
  if (!openTeam) return "Nome inválido.";
  const name = validateTeamName(next);
  if (!name.ok) return name.error;
  setBusy(true);
  const result = await renameTeam(openTeam.id, name.name);
  setBusy(false);
  if (!result.ok) return result.error;
  onOpenTeamChange({ ...openTeam, name: result.team.name });
  await refreshTeams();
  return null;
}

async function deleteNamed(id: string): Promise<string | null> {
  setBusy(true);
  const result = await deleteTeam(id);
  setBusy(false);
  if (!result.ok) return result.error;
  if (openTeam?.id === id) onOpenTeamChange(null);
  await refreshTeams();
  return null;
}

function moveTeam(
  team: Pokemon[],
  index: number,
  direction: "previous" | "next",
  setTeam: Dispatch<SetStateAction<Pokemon[]>>,
) {
  const ids = swapNeighbor(
    team.map((pokemon) => pokemon.id),
    index,
    direction,
  );
  setTeam(pokemonFromIds(ids));
}

function removeAt(
  team: Pokemon[],
  index: number,
  setTeam: Dispatch<SetStateAction<Pokemon[]>>,
) {
  setTeam(team.filter((_, itemIndex) => itemIndex !== index));
}

function takePokemon(pokemon: Pokemon) {
  if (!picker) return;
  const setTeam = picker.grid === "ally" ? setAllyTeam : setOpponentTeam;
  if (picker.mode === "add") {
    setTeam((prev) => {
      if (prev.length >= 6 || prev.some((item) => item.id === pokemon.id)) return prev;
      return [...prev, pokemon];
    });
    return;
  }
  setTeam((prev) => prev.map((item, index) => (index === picker.index ? pokemon : item)));
  setPicker(null);
}
```

`Pokemon` já está importado neste arquivo. `setAllyTeam` aceita valor ou função. O tipo `(next: Pokemon[]) => void` não aceita o updater do React. Ajustar `moveTeam` e `removeAt` para receber `Dispatch<SetStateAction<Pokemon[]>>` importado de `react`, e chamar `setTeam(pokemonFromIds(ids))` e `setTeam((prev) => prev.filter(...))`.

- [ ] **Step 3: Render the bar, the slots, the drawer and the dialogs**

Declarar `const closeDrawer = useCallback(() => setPanelOpen(false), []);`. O botão TIMES chama `panelOpen ? closeDrawer() : openDrawer()`. A gaveta recebe `onClose={closeDrawer}`, para o efeito de foco não reexecutar a cada render.

No card azul, substituir o bloco que mostra `SEM TIME SALVO` e os botões SALVAR e SALVAR COMO por:

```tsx
<TeamSaveBar
  openName={openTeam?.name ?? null}
  status={status}
  count={allyTeam.length}
  busy={busy}
  onSave={askSave}
  onCopy={askCopy}
  onNew={askNew}
  onRename={renameOpen}
  error={barError}
/>
```

Nos dois grids, o `map` dos ocupados e o `Array.from` dos vazios viram um único `Array.from({ length: 6 })`. Grade aliada:

```tsx
{Array.from({ length: maxSlots }, (_, index) => {
  const pokemon = allyTeam[index] ?? null;
  return (
    <TeamSlot
      key={pokemon?.id ?? `empty-ally-${index}`}
      pokemon={pokemon}
      index={index}
      tone="ally"
      canMovePrevious={pokemon !== null && index > 0}
      canMoveNext={pokemon !== null && index < allyTeam.length - 1}
      onPick={() => {
        playRetroSelectSound();
        setPicker(pokemon ? { grid: "ally", mode: "replace", index } : { grid: "ally", mode: "add" });
      }}
      onRemove={() => removeAt(allyTeam, index, setAllyTeam)}
      onMovePrevious={() => moveTeam(allyTeam, index, "previous", setAllyTeam)}
      onMoveNext={() => moveTeam(allyTeam, index, "next", setAllyTeam)}
    />
  );
})}
```

A grade inimiga:

```tsx
{Array.from({ length: maxSlots }, (_, index) => {
  const pokemon = opponentTeam[index] ?? null;
  return (
    <TeamSlot
      key={pokemon?.id ?? `empty-opponent-${index}`}
      pokemon={pokemon}
      index={index}
      tone="opponent"
      canMovePrevious={pokemon !== null && index > 0}
      canMoveNext={pokemon !== null && index < opponentTeam.length - 1}
      onPick={() => {
        playRetroSelectSound();
        setPicker(
          pokemon
            ? { grid: "opponent", mode: "replace", index }
            : { grid: "opponent", mode: "add" },
        );
      }}
      onRemove={() => removeAt(opponentTeam, index, setOpponentTeam)}
      onMovePrevious={() => moveTeam(opponentTeam, index, "previous", setOpponentTeam)}
      onMoveNext={() => moveTeam(opponentTeam, index, "next", setOpponentTeam)}
    />
  );
})}
```

O sorteio aleatório dos dois cabeçalhos permanece.

Substituir o `<PokemonSearchModal>` por:

```tsx
<PokemonSearchModal
  isOpen={picker !== null}
  onClose={() => setPicker(null)}
  onSelect={takePokemon}
  title={
    picker?.grid === "opponent"
      ? "ADICIONAR AO TIME VERMELHO (OPONENTE)"
      : "ADICIONAR AO TIME AZUL"
  }
  blockedIds={(picker?.grid === "opponent" ? opponentTeam : allyTeam).map((pokemon) => pokemon.id)}
  teamColor={picker?.grid === "opponent" ? "red" : "blue"}
  closeOnSelect={picker?.mode === "replace"}
/>
```

No fim do componente, junto do modal:

```tsx
<SavedTeamsDrawer
  open={panelOpen}
  teams={savedTeams}
  loading={teamsLoading}
  openTeamId={openTeam?.id ?? null}
  error={drawerError}
  busy={busy}
  onClose={() => setPanelOpen(false)}
  onOpen={askOpen}
  onDelete={deleteNamed}
/>
<TeamLeaveDialog
  open={pendingLeave !== null}
  intent={pendingLeave?.intent ?? "new"}
  choices={pendingLeave ? leaveChoices(status, allyIds.length) : []}
  busy={busy}
  error={leaveError}
  onChoice={(choice) => void chooseLeave(choice)}
/>
{nameRequest ? (
  <TeamNameDialog
    key={nameRequest.purpose}
    open
    title={nameRequest.purpose === "copy" ? "SALVAR CÓPIA" : "NOME DO TIME"}
    busy={busy}
    error={nameError}
    onConfirm={(value) => void submitName(value)}
    onCancel={cancelName}
  />
) : null}
```

Apagar `src/components/saved-teams-panel.tsx`. Conferir com uma busca que ninguém mais importa `SavedTeamsPanel`.

Não alterar `handleAdvance`, o modo oponente/complementar, nem `src/components/pokesad-app.tsx`. Voltar da decisão remonta a arena com `initialAllyTeam` e o `openTeam` que o pai ainda guarda, então o estado recalcula sozinho.

- [ ] **Step 4: Typecheck and run the team tests**

Run: `npx tsc --noEmit --pretty false && node --experimental-strip-types --test src/features/teams/editor.test.ts src/features/teams/validate.test.ts`

Expected: exit code 0. Os 9 testes do editor continuam ok. Os 8 testes de `validate.test.ts` continuam ok.

- [ ] **Step 5: Commit**

```bash
git add src/components/team-builder-arena.tsx src/components/saved-teams-drawer.tsx
git add -u src/components/saved-teams-panel.tsx
git commit -m "feat: ligar a barra, a gaveta e os slots na arena"
```

- [ ] **Step 6: Manual check**

Com `npm run dev`, no time aliado:

- Slot vazio abre a busca e ela permanece ao escolher um Pokémon. Quem já está no time aparece com NO TIME e não entra de novo.
- Toque num Pokémon ocupado troca só aquele slot e fecha a busca.
- As setas trocam com o vizinho. A primeira não move para antes. A última ocupada não move para depois. A lixeira fecha o buraco.
- Sem time aberto, Salvar pede o nome e o estado passa a SALVO. Salvar cópia cria outro e passa a editá-lo.
- Novo, com alteração, oferece SALVAR E COMEÇAR, DESCARTAR E SEGUIR e CANCELAR. Com 0 Pokémon num time aberto, oferece RESTAURAR e CANCELAR.
- Times abre a gaveta por cima. No celular ela cobre a tela. No desktop fica à direita. Escape, o fundo e Fechar encerram, e o foco volta ao botão TIMES.
- Abrir outro time com alteração usa o aviso. Abrir o time já aberto só fecha a gaveta.
- Apagar o time aberto mantém os Pokémon na arena e o estado fica NÃO GRAVADO.
- A equipe inimiga usa os mesmos gestos e não aparece na gaveta.
- Avançar para a decisão não grava. Voltar mostra o elenco da análise, e um Pokémon incluído pela recomendação deixa o estado ALTERADO.
