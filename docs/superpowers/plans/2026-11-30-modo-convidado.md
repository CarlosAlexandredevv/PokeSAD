# Modo convidado — plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entrar no PokeSAD sem Google, guardar treinador, box e times neste navegador, e juntar esses dados na conta quando a pessoa entra com o Google.

**Architecture:** `mergeGuestIntoAccount` é pura e cobre a junção. `pokesad-guest` no `localStorage` é o estado do convidado. A action `importGuest` trava a linha do usuário, aplica a junção e só então o cliente apaga a chave. Box e times do convidado não chamam as actions de conta. A batalha online continua exigindo sessão.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript estrito, Better Auth, Prisma, `node --test` via `npm test`.

## Global Constraints

- Textos de interface e de `AGENTS.md` em português do Brasil. Identificadores em inglês.
- Sem `any`. A junção não faz I/O, `fetch` nem lê `process.env`.
- Chave `localStorage`: `pokesad-guest`.
- Box no máximo 300. Times no máximo 12. Nome de 1 a 24 caracteres, único. Time com 1 a 6 Pokémon, sem repetir, só espécies conhecidas.
- A junção não remove id da box da conta nem time da conta. O treinador da conta permanece se já existir.
- A chave local só é apagada depois que `importGuest` responde ok.
- Tema, jornada, filtros e o time solto na arena não entram na junção.
- A batalha online não abre lobby sem sessão Google.
- Um commit por task, mensagem `tipo: descrição no infinitivo`, sem ponto final, sem `Co-authored-by`.
- `src/components/retro-nav-menu.tsx` não é renderizado. Não alterar esse arquivo. O controle vivo é `RetroBgmPlayer`.

## Mapa de arquivos

- **Create:** `src/features/guest/merge.ts` — junção pura e texto do aviso.
- **Test:** `src/features/guest/merge.test.ts`
- **Create:** `src/features/guest/state.ts` — ler, gravar e mutar o objeto local.
- **Test:** `src/features/guest/state.test.ts`
- **Create:** `src/features/teams/library-source.ts` — tipo da fonte de times.
- **Create:** `src/features/guest/source.ts` — fonte local para `useTeamLibrary`.
- **Modify:** `src/features/teams/use-team-library.ts` — aceita `source`.
- **Modify:** `src/features/teams/types.ts` — erro de gravação local.
- **Create:** `src/actions/guest/import.ts` — aplica a junção na conta.
- **Modify:** `src/components/pokesad-app.tsx` — login, hidratação, box, treinador, importação.
- **Modify:** `src/components/trainer-picker.tsx` — persistência injetável.
- **Modify:** `src/components/team-builder-arena.tsx` e `src/components/mobile/mobile-pokesad-app.tsx` — fonte de times.
- **Modify:** `src/components/retro-bgm-player.tsx` e `src/components/mobile/mobile-settings-screen.tsx` — Google e sair.
- **Create:** `src/components/guest-battle-gate.tsx`
- **Modify:** `AGENTS.md` — RN18.

---

### Task 1: Junção pura

**Files:**
- Create: `src/features/guest/merge.ts`
- Test: `src/features/guest/merge.test.ts`

**Interfaces:**
- Consumes: `TEAM_CAPACITY` e `TEAM_NAME_MAX` de `src/features/teams/validate.ts`, `BOX_CAPACITY_MAX` de `src/features/box/validate.ts`, `samePokemonIds` de `src/features/teams/validate.ts`, `validateTeamName` e `validatePokemonIds`.
- Produces:

```ts
export type GuestImport = {
  trainer: string | null;
  boxIds: number[];
  teams: { name: string; pokemonIds: number[] }[];
};

export type AccountSnapshot = GuestImport;

export type MergeSkip =
  | { kind: "box-unknown" }
  | { kind: "box-capacity" }
  | { kind: "team-invalid" }
  | { kind: "team-name" }
  | { kind: "team-capacity" };

export type MergeResult = {
  trainer: string | null;
  trainerApplied: boolean;
  boxIds: number[];
  boxAdded: number;
  teamsToCreate: { name: string; pokemonIds: number[] }[];
  skipped: MergeSkip[];
};

export function mergeGuestIntoAccount(
  account: AccountSnapshot,
  guest: GuestImport,
  isKnown: (id: number) => boolean,
  isTrainer: (id: string) => boolean,
): MergeResult;

export function guestImportNotice(result: MergeResult): string | null;
```

- [ ] **Step 1: Write the failing test**

Criar `src/features/guest/merge.test.ts`:

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { guestImportNotice, mergeGuestIntoAccount } from "./merge.ts";

const isKnown = (id: number) => Number.isInteger(id) && id >= 1 && id <= 151;
const isTrainer = (id: string) => id === "red-gen3" || id === "blue-gen3";

const empty = { trainer: null, boxIds: [] as number[], teams: [] as { name: string; pokemonIds: number[] }[] };

test("une a box até 300 e não remove id da conta", () => {
  const account = { ...empty, boxIds: [1, 4] };
  const guest = { ...empty, boxIds: [4, 7, 0, 7] };
  const result = mergeGuestIntoAccount(account, guest, isKnown, isTrainer);
  assert.deepEqual(result.boxIds, [1, 4, 7]);
  assert.equal(result.boxAdded, 1);
  assert.deepEqual(result.skipped, [{ kind: "box-unknown" }]);
});

test("não acrescenta na box quando a conta já tem 300", () => {
  const account = { ...empty, boxIds: Array.from({ length: 300 }, (_, index) => index + 1) };
  const guest = { ...empty, boxIds: [301] };
  const result = mergeGuestIntoAccount(account, guest, () => true, isTrainer);
  assert.equal(result.boxIds.length, 300);
  assert.equal(result.boxIds.includes(301), false);
  assert.equal(result.boxAdded, 0);
  assert.deepEqual(result.skipped, [{ kind: "box-capacity" }]);
});

test("preserva o treinador da conta e aplica o local só quando a conta não tem", () => {
  const kept = mergeGuestIntoAccount(
    { ...empty, trainer: "red-gen3" },
    { ...empty, trainer: "blue-gen3" },
    isKnown,
    isTrainer,
  );
  assert.equal(kept.trainer, "red-gen3");
  assert.equal(kept.trainerApplied, false);

  const applied = mergeGuestIntoAccount(empty, { ...empty, trainer: "blue-gen3" }, isKnown, isTrainer);
  assert.equal(applied.trainer, "blue-gen3");
  assert.equal(applied.trainerApplied, true);

  const invalid = mergeGuestIntoAccount(empty, { ...empty, trainer: "nope" }, isKnown, isTrainer);
  assert.equal(invalid.trainer, null);
  assert.equal(invalid.trainerApplied, false);
});

test("ignora time idêntico e time já salvo com sufixo", () => {
  const account = {
    ...empty,
    teams: [
      { name: "Azul", pokemonIds: [1, 4] },
      { name: "Verde (2)", pokemonIds: [7, 25] },
    ],
  };
  const guest = {
    ...empty,
    teams: [
      { name: "Azul", pokemonIds: [1, 4] },
      { name: "Verde", pokemonIds: [7, 25] },
    ],
  };
  const result = mergeGuestIntoAccount(account, guest, isKnown, isTrainer);
  assert.deepEqual(result.teamsToCreate, []);
  assert.deepEqual(result.skipped, []);
});

test("renomeia nome repetido com outro elenco e recusa nome sem sufixo", () => {
  const renamed = mergeGuestIntoAccount(
    { ...empty, teams: [{ name: "Azul", pokemonIds: [1] }] },
    { ...empty, teams: [{ name: "Azul", pokemonIds: [4, 7] }] },
    isKnown,
    isTrainer,
  );
  assert.deepEqual(renamed.teamsToCreate, [{ name: "Azul (2)", pokemonIds: [4, 7] }]);

  const longName = "a".repeat(24);
  const blocked = mergeGuestIntoAccount(
    { ...empty, teams: [{ name: longName, pokemonIds: [1] }] },
    { ...empty, teams: [{ name: longName, pokemonIds: [4] }] },
    isKnown,
    isTrainer,
  );
  assert.deepEqual(blocked.teamsToCreate, []);
  assert.deepEqual(blocked.skipped, [{ kind: "team-name" }]);
});

test("deixa de fora o time que passaria de 12", () => {
  const teams = Array.from({ length: 12 }, (_, index) => ({
    name: `Time ${index + 1}`,
    pokemonIds: [1],
  }));
  const result = mergeGuestIntoAccount(
    { ...empty, teams },
    { ...empty, teams: [{ name: "Extra", pokemonIds: [4] }] },
    isKnown,
    isTrainer,
  );
  assert.deepEqual(result.teamsToCreate, []);
  assert.deepEqual(result.skipped, [{ kind: "team-capacity" }]);
});

test("aviso vazio não gera texto e a sobra só entra quando existe", () => {
  assert.equal(guestImportNotice(mergeGuestIntoAccount(empty, empty, isKnown, isTrainer)), null);
  const notice = guestImportNotice(
    mergeGuestIntoAccount(
      empty,
      { trainer: "blue-gen3", boxIds: [25, 0], teams: [{ name: "Azul", pokemonIds: [1, 4] }] },
      isKnown,
      isTrainer,
    ),
  );
  assert.equal(
    notice,
    "Entrou na sua conta: 1 Pokémon na box, 1 time e o treinador. Ficaram de fora: Pokémon inválido.",
  );
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/features/guest/merge.test.ts`

Expected: FAIL porque `./merge.ts` não existe.

- [ ] **Step 3: Write minimal implementation**

Criar `src/features/guest/merge.ts` com a implementação abaixo.

```ts
import { BOX_CAPACITY_MAX } from "@/features/box/validate";
import {
  samePokemonIds,
  TEAM_CAPACITY,
  TEAM_NAME_MAX,
  validatePokemonIds,
  validateTeamName,
} from "@/features/teams/validate";

export type GuestImport = {
  trainer: string | null;
  boxIds: number[];
  teams: { name: string; pokemonIds: number[] }[];
};

export type AccountSnapshot = GuestImport;

export type MergeSkip =
  | { kind: "box-unknown" }
  | { kind: "box-capacity" }
  | { kind: "team-invalid" }
  | { kind: "team-name" }
  | { kind: "team-capacity" };

export type MergeResult = {
  trainer: string | null;
  trainerApplied: boolean;
  boxIds: number[];
  boxAdded: number;
  teamsToCreate: { name: string; pokemonIds: number[] }[];
  skipped: MergeSkip[];
};

function alreadyImported(
  teams: readonly { name: string; pokemonIds: number[] }[],
  name: string,
  ids: readonly number[],
): boolean {
  return teams.some((team) => {
    if (!samePokemonIds(team.pokemonIds, ids)) return false;
    if (team.name === name) return true;
    const suffix = team.name.slice(name.length);
    return team.name.startsWith(name) && /^ \(\d+\)$/.test(suffix);
  });
}

function suffixedName(base: string, taken: ReadonlySet<string>): string | null {
  for (let n = 2; n < 100; n += 1) {
    const candidate = `${base} (${n})`;
    if (candidate.length > TEAM_NAME_MAX) return null;
    if (!taken.has(candidate)) return candidate;
  }
  return null;
}

export function mergeGuestIntoAccount(
  account: AccountSnapshot,
  guest: GuestImport,
  isKnown: (id: number) => boolean,
  isTrainer: (id: string) => boolean,
): MergeResult {
  const boxIds = [...account.boxIds];
  const seen = new Set(boxIds);
  const skipped: MergeSkip[] = [];
  let boxAdded = 0;
  let unknown = false;
  let capacity = false;
  for (const id of guest.boxIds) {
    if (!Number.isInteger(id) || !isKnown(id)) {
      unknown = true;
      continue;
    }
    if (seen.has(id)) continue;
    if (boxIds.length >= BOX_CAPACITY_MAX) {
      capacity = true;
      continue;
    }
    seen.add(id);
    boxIds.push(id);
    boxAdded += 1;
  }
  if (unknown) skipped.push({ kind: "box-unknown" });
  if (capacity) skipped.push({ kind: "box-capacity" });

  const existing = account.teams.map((team) => ({ name: team.name, pokemonIds: [...team.pokemonIds] }));
  const taken = new Set(existing.map((team) => team.name));
  const teamsToCreate: { name: string; pokemonIds: number[] }[] = [];
  for (const team of guest.teams) {
    const name = validateTeamName(team.name);
    const ids = validatePokemonIds(team.pokemonIds, isKnown);
    if (!name.ok || !ids.ok) {
      skipped.push({ kind: "team-invalid" });
      continue;
    }
    if (alreadyImported([...existing, ...teamsToCreate], name.name, ids.ids)) continue;
    if (existing.length + teamsToCreate.length >= TEAM_CAPACITY) {
      skipped.push({ kind: "team-capacity" });
      continue;
    }
    let nextName = name.name;
    if (taken.has(nextName)) {
      const suffixed = suffixedName(nextName, taken);
      if (!suffixed) {
        skipped.push({ kind: "team-name" });
        continue;
      }
      nextName = suffixed;
    }
    taken.add(nextName);
    teamsToCreate.push({ name: nextName, pokemonIds: ids.ids });
  }

  const trainerApplied = account.trainer === null && guest.trainer !== null && isTrainer(guest.trainer);
  return {
    trainer: trainerApplied ? guest.trainer : account.trainer,
    trainerApplied,
    boxIds,
    boxAdded,
    teamsToCreate,
    skipped,
  };
}

function joinAnd(parts: string[]): string {
  if (parts.length <= 1) return parts[0] ?? "";
  return `${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}`;
}

export function guestImportNotice(result: MergeResult): string | null {
  const entered: string[] = [];
  if (result.boxAdded > 0) {
    entered.push(`${result.boxAdded} Pokémon na box`);
  }
  if (result.teamsToCreate.length === 1) entered.push("1 time");
  if (result.teamsToCreate.length > 1) entered.push(`${result.teamsToCreate.length} times`);
  if (result.trainerApplied) entered.push("o treinador");

  const kinds = new Set(result.skipped.map((skip) => skip.kind));
  const left: string[] = [];
  if (kinds.has("box-unknown")) left.push("Pokémon inválido");
  if (kinds.has("box-capacity")) left.push("box cheia");
  if (kinds.has("team-invalid")) left.push("time inválido");
  if (kinds.has("team-name")) left.push("nome sem sufixo");
  if (kinds.has("team-capacity")) left.push("limite de 12 times");

  const sentences: string[] = [];
  if (entered.length > 0) sentences.push(`Entrou na sua conta: ${joinAnd(entered)}.`);
  if (left.length > 0) sentences.push(`Ficaram de fora: ${joinAnd(left)}.`);
  return sentences.length > 0 ? sentences.join(" ") : null;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/features/guest/merge.test.ts`

Expected: PASS, 7 testes.

- [ ] **Step 5: Commit**

```bash
git add src/features/guest/merge.ts src/features/guest/merge.test.ts
git commit -m "$(cat <<'EOF'
feat: juntar dados do convidado com a conta

EOF
)"
```

---

### Task 2: Estado local

**Files:**
- Create: `src/features/guest/state.ts`
- Test: `src/features/guest/state.test.ts`

**Interfaces:**
- Consumes: `toggleBoxId` e `BOX_CAPACITY_MAX` de `src/features/box/validate.ts`. `validateTeamName`, `validatePokemonIds`, `validateTeamCapacity` de `src/features/teams/validate.ts`. `SavedTeam` e `TeamErrorMessage` de `src/features/teams/types.ts`.
- Produces: `GUEST_STORAGE_KEY`, `GUEST_CHANGE_EVENT`, `GuestState`, `emptyGuestState`, `parseGuestRaw`, `readGuestState`, `writeGuestState`, `clearGuestState`, `toGuestImport`, `toggleGuestBox`, `createGuestTeam`, `updateGuestTeam`, `renameGuestTeam`, `deleteGuestTeam`.

`GuestState` é `{ trainer: string | null; boxIds: number[]; teams: SavedTeam[] }`. O `id` do time nasce no navegador e não vai para `toGuestImport`.

- [ ] **Step 1: Write the failing test**

Criar `src/features/guest/state.test.ts`:

```ts
import assert from "node:assert/strict";
import test from "node:test";
import {
  clearGuestState,
  createGuestTeam,
  emptyGuestState,
  parseGuestRaw,
  readGuestState,
  toggleGuestBox,
  writeGuestState,
} from "./state.ts";

const isKnown = (id: number) => id === 25 || id === 1;

test("json ilegível é corrompido e objeto vazio é convidado", () => {
  assert.equal(parseGuestRaw(null).status, "absent");
  assert.equal(parseGuestRaw("{").status, "corrupt");
  assert.deepEqual(parseGuestRaw(JSON.stringify(emptyGuestState())), {
    status: "ok",
    state: emptyGuestState(),
  });
});

test("falha ao gravar devolve o aviso e não troca o valor anterior", () => {
  const storage = {
    value: "{\"trainer\":null,\"boxIds\":[],\"teams\":[]}",
    setItem() {
      throw new Error("quota");
    },
    getItem() {
      return this.value;
    },
    removeItem() {
      this.value = null;
    },
  };
  const result = writeGuestState(emptyGuestState(), storage);
  assert.deepEqual(result, { ok: false, error: "Não foi possível guardar neste aparelho." });
  assert.equal(storage.value, "{\"trainer\":null,\"boxIds\":[],\"teams\":[]}");
});

test("liga um Pokémon na box e recusa id desconhecido", () => {
  const added = toggleGuestBox(emptyGuestState(), 25, isKnown);
  assert.equal(added.ok, true);
  if (added.ok) assert.deepEqual(added.state.boxIds, [25]);
  const rejected = toggleGuestBox(emptyGuestState(), 99, isKnown);
  assert.deepEqual(rejected, { ok: false, error: "Pokémon inválido." });
});

test("criar time respeita nome repetido e o limite de 12", () => {
  const first = createGuestTeam(emptyGuestState(), { name: "Azul", pokemonIds: [25] }, isKnown, "2026-11-30T00:00:00.000Z", "t1");
  assert.equal(first.ok, true);
  if (!first.ok) return;
  const duplicate = createGuestTeam(first.state, { name: "Azul", pokemonIds: [1] }, isKnown, "2026-11-30T00:00:00.000Z", "t2");
  assert.deepEqual(duplicate, { ok: false, error: "Já existe um time com esse nome." });
  let state = emptyGuestState();
  for (let index = 0; index < 12; index += 1) {
    const created = createGuestTeam(state, { name: `Time ${index}`, pokemonIds: [25] }, isKnown, "2026-11-30T00:00:00.000Z", `id-${index}`);
    assert.equal(created.ok, true);
    if (created.ok) state = created.state;
  }
  const overflow = createGuestTeam(state, { name: "Extra", pokemonIds: [1] }, isKnown, "2026-11-30T00:00:00.000Z", "extra");
  assert.deepEqual(overflow, { ok: false, error: "Limite de 12 times." });
});

test("leitura de json ilegível apaga a chave", () => {
  const storage = {
    value: "{" as string | null,
    setItem(_key: string, value: string) {
      this.value = value;
    },
    getItem() {
      return this.value;
    },
    removeItem() {
      this.value = null;
    },
  };
  assert.equal(readGuestState(storage), null);
  assert.equal(storage.value, null);
});

test("clearGuestState apaga a chave", () => {
  const storage = {
    value: "{\"trainer\":null,\"boxIds\":[],\"teams\":[]}" as string | null,
    setItem(_key: string, value: string) {
      this.value = value;
    },
    getItem() {
      return this.value;
    },
    removeItem() {
      this.value = null;
    },
  };
  clearGuestState(storage);
  assert.equal(storage.value, null);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/features/guest/state.test.ts`

Expected: FAIL porque `./state.ts` não existe.

- [ ] **Step 3: Write minimal implementation**

Criar `src/features/guest/state.ts`.

```ts
import { toggleBoxId } from "@/features/box/validate";
import type { GuestImport } from "@/features/guest/merge";
import type { SavedTeam, TeamErrorMessage } from "@/features/teams/types";
import { validatePokemonIds, validateTeamCapacity, validateTeamName } from "@/features/teams/validate";

export const GUEST_STORAGE_KEY = "pokesad-guest";
export const GUEST_CHANGE_EVENT = "pokesad-guest-change";

export type GuestState = {
  trainer: string | null;
  boxIds: number[];
  teams: SavedTeam[];
};

type GuestStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function emptyGuestState(): GuestState {
  return { trainer: null, boxIds: [], teams: [] };
}

function isGuestState(value: unknown): value is GuestState {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  if (record.trainer !== null && typeof record.trainer !== "string") return false;
  if (!Array.isArray(record.boxIds) || record.boxIds.some((id) => !Number.isInteger(id))) return false;
  if (!Array.isArray(record.teams)) return false;
  return record.teams.every((team) => {
    if (typeof team !== "object" || team === null) return false;
    const row = team as Record<string, unknown>;
    return typeof row.id === "string"
      && typeof row.name === "string"
      && typeof row.updatedAt === "string"
      && Array.isArray(row.pokemonIds)
      && row.pokemonIds.every((id) => Number.isInteger(id));
  });
}

export function parseGuestRaw(raw: string | null):
  | { status: "absent" }
  | { status: "corrupt" }
  | { status: "ok"; state: GuestState } {
  if (raw === null) return { status: "absent" };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isGuestState(parsed)) return { status: "corrupt" };
    return { status: "ok", state: parsed };
  } catch {
    return { status: "corrupt" };
  }
}

function notifyGuestChange(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(GUEST_CHANGE_EVENT));
}

export function readGuestState(storage: GuestStorage = localStorage): GuestState | null {
  const parsed = parseGuestRaw(storage.getItem(GUEST_STORAGE_KEY));
  if (parsed.status === "corrupt") {
    storage.removeItem(GUEST_STORAGE_KEY);
    notifyGuestChange();
    return null;
  }
  return parsed.status === "ok" ? parsed.state : null;
}

export function writeGuestState(
  state: GuestState,
  storage: GuestStorage = localStorage,
): { ok: true } | { ok: false; error: "Não foi possível guardar neste aparelho." } {
  try {
    storage.setItem(GUEST_STORAGE_KEY, JSON.stringify(state));
  } catch {
    return { ok: false, error: "Não foi possível guardar neste aparelho." };
  }
  notifyGuestChange();
  return { ok: true };
}

export function clearGuestState(storage: GuestStorage = localStorage): void {
  storage.removeItem(GUEST_STORAGE_KEY);
  notifyGuestChange();
}

export function toGuestImport(state: GuestState): GuestImport {
  return {
    trainer: state.trainer,
    boxIds: state.boxIds,
    teams: state.teams.map((team) => ({ name: team.name, pokemonIds: team.pokemonIds })),
  };
}

export function toggleGuestBox(
  state: GuestState,
  id: number,
  isKnown: (pokemonId: number) => boolean,
): { ok: true; state: GuestState } | { ok: false; error: "Pokémon inválido." | "Capacidade máxima da box atingida." } {
  if (!Number.isInteger(id) || !isKnown(id)) return { ok: false, error: "Pokémon inválido." };
  const toggled = toggleBoxId(state.boxIds, id);
  if (!toggled.ok) return toggled;
  return { ok: true, state: { ...state, boxIds: toggled.ids } };
}

function nameTaken(teams: readonly SavedTeam[], name: string, ignoreId?: string): boolean {
  return teams.some((team) => team.name === name && team.id !== ignoreId);
}

export function createGuestTeam(
  state: GuestState,
  input: { name: string; pokemonIds: number[] },
  isKnown: (id: number) => boolean,
  updatedAt: string,
  id: string,
): { ok: true; state: GuestState; team: SavedTeam } | { ok: false; error: TeamErrorMessage } {
  const name = validateTeamName(input.name);
  if (!name.ok) return name;
  const ids = validatePokemonIds(input.pokemonIds, isKnown);
  if (!ids.ok) return ids;
  const capacity = validateTeamCapacity(state.teams.length);
  if (!capacity.ok) return capacity;
  if (nameTaken(state.teams, name.name)) return { ok: false, error: "Já existe um time com esse nome." };
  const team: SavedTeam = { id, name: name.name, pokemonIds: ids.ids, updatedAt };
  return { ok: true, state: { ...state, teams: [team, ...state.teams] }, team };
}

export function updateGuestTeam(
  state: GuestState,
  id: string,
  pokemonIds: number[],
  isKnown: (pokemonId: number) => boolean,
  updatedAt: string,
): { ok: true; state: GuestState; team: SavedTeam } | { ok: false; error: TeamErrorMessage } {
  const ids = validatePokemonIds(pokemonIds, isKnown);
  if (!ids.ok) return ids;
  const current = state.teams.find((team) => team.id === id);
  if (!current) return { ok: false, error: "Time não encontrado." };
  const team: SavedTeam = { ...current, pokemonIds: ids.ids, updatedAt };
  return {
    ok: true,
    team,
    state: { ...state, teams: state.teams.map((item) => (item.id === id ? team : item)) },
  };
}

export function renameGuestTeam(
  state: GuestState,
  id: string,
  rawName: string,
  updatedAt: string,
): { ok: true; state: GuestState; team: SavedTeam } | { ok: false; error: TeamErrorMessage } {
  const name = validateTeamName(rawName);
  if (!name.ok) return name;
  if (!state.teams.some((team) => team.id === id)) return { ok: false, error: "Time não encontrado." };
  if (nameTaken(state.teams, name.name, id)) return { ok: false, error: "Já existe um time com esse nome." };
  const team = state.teams.find((item) => item.id === id);
  if (!team) return { ok: false, error: "Time não encontrado." };
  const next: SavedTeam = { ...team, name: name.name, updatedAt };
  return {
    ok: true,
    team: next,
    state: { ...state, teams: state.teams.map((item) => (item.id === id ? next : item)) },
  };
}

export function deleteGuestTeam(
  state: GuestState,
  id: string,
): { ok: true; state: GuestState } | { ok: false; error: TeamErrorMessage } {
  if (!state.teams.some((team) => team.id === id)) return { ok: false, error: "Time não encontrado." };
  return { ok: true, state: { ...state, teams: state.teams.filter((team) => team.id !== id) } };
}
```

Em `src/features/teams/types.ts`, acrescentar `"Não foi possível guardar neste aparelho."` à união `TeamErrorMessage`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/features/guest/state.test.ts`

Expected: PASS, 6 testes.

- [ ] **Step 5: Commit**

```bash
git add src/features/guest/state.ts src/features/guest/state.test.ts src/features/teams/types.ts
git commit -m "$(cat <<'EOF'
feat: guardar o convidado neste navegador

EOF
)"
```

---

### Task 3: Fonte de times do convidado

**Files:**
- Create: `src/features/teams/library-source.ts`
- Create: `src/features/guest/source.ts`
- Modify: `src/features/teams/use-team-library.ts`

**Interfaces:**
- Consumes: `createGuestTeam`, `updateGuestTeam`, `renameGuestTeam`, `deleteGuestTeam`, `readGuestState`, `writeGuestState` de `src/features/guest/state.ts`. `getPokemonById` de `src/features/pokemon/pool.ts`.
- Produces: `TeamLibrarySource`. `useTeamLibrary` ganha `source?: TeamLibrarySource`. Sem `source`, as chamadas continuam `listTeams`, `createTeam`, `updateTeam`, `renameTeam` e `deleteTeam`.

- [ ] **Step 1: Write the failing test**

Acrescentar em `src/features/guest/state.test.ts` um teste que cria pela fonte. A fonte é fina; o teste fica no estado, usando as funções que a fonte vai chamar. Este passo cria o arquivo da fonte e um teste de ponta a ponta da memória:

Criar `src/features/guest/source.test.ts`:

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { guestTeamSource } from "./source.ts";

test("a fonte local lista o time que acabou de criar", async () => {
  const memory = {
    value: null as string | null,
    getItem() {
      return this.value;
    },
    setItem(_key: string, value: string) {
      this.value = value;
    },
    removeItem() {
      this.value = null;
    },
  };
  memory.setItem("pokesad-guest", JSON.stringify({ trainer: null, boxIds: [], teams: [] }));
  const source = guestTeamSource(memory);
  const created = await source.create({ name: "Azul", pokemonIds: [25] });
  assert.equal(created.ok, true);
  const listed = await source.list();
  assert.equal(listed.ok, true);
  if (listed.ok && created.ok) assert.equal(listed.teams[0]?.name, created.team.name);
});
```

`guestTeamSource` ainda não existe. O teste de Pokémon 25 depende de `getPokemonById(25)` existir no pool. Pikachu é o id 25.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/features/guest/source.test.ts`

Expected: FAIL porque `./source.ts` não existe.

- [ ] **Step 3: Write minimal implementation**

Criar `src/features/teams/library-source.ts`:

```ts
import type { SavedTeam, TeamErrorMessage } from "@/features/teams/types";

export type TeamLibrarySource = {
  list: () => Promise<{ ok: true; teams: SavedTeam[] } | { ok: false; error: TeamErrorMessage }>;
  create: (input: { name: string; pokemonIds: number[] }) => Promise<
    { ok: true; team: SavedTeam } | { ok: false; error: TeamErrorMessage }
  >;
  update: (id: string, pokemonIds: number[]) => Promise<
    { ok: true; team: SavedTeam } | { ok: false; error: TeamErrorMessage }
  >;
  rename: (id: string, name: string) => Promise<
    { ok: true; team: SavedTeam } | { ok: false; error: TeamErrorMessage }
  >;
  delete: (id: string) => Promise<{ ok: true } | { ok: false; error: TeamErrorMessage }>;
};
```

Criar `src/features/guest/source.ts`:

```ts
import { getPokemonById } from "@/features/pokemon/pool";
import type { TeamLibrarySource } from "@/features/teams/library-source";
import {
  createGuestTeam,
  deleteGuestTeam,
  readGuestState,
  renameGuestTeam,
  updateGuestTeam,
  writeGuestState,
  type GuestState,
} from "@/features/guest/state";

type GuestStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const isKnown = (id: number) => getPokemonById(id) !== undefined;
const storageError = { ok: false as const, error: "Não foi possível guardar neste aparelho." as const };

function persist(state: GuestState, storage: GuestStorage) {
  return writeGuestState(state, storage);
}

export function guestTeamSource(storage: GuestStorage = localStorage): TeamLibrarySource {
  return {
    async list() {
      const state = readGuestState(storage);
      if (!state) return { ok: false, error: "Não autenticado." };
      return { ok: true, teams: state.teams };
    },
    async create(input) {
      const state = readGuestState(storage);
      if (!state) return { ok: false, error: "Não autenticado." };
      const created = createGuestTeam(state, input, isKnown, new Date().toISOString(), crypto.randomUUID());
      if (!created.ok) return created;
      if (!persist(created.state, storage).ok) return storageError;
      return { ok: true, team: created.team };
    },
    async update(id, pokemonIds) {
      const state = readGuestState(storage);
      if (!state) return { ok: false, error: "Não autenticado." };
      const updated = updateGuestTeam(state, id, pokemonIds, isKnown, new Date().toISOString());
      if (!updated.ok) return updated;
      if (!persist(updated.state, storage).ok) return storageError;
      return { ok: true, team: updated.team };
    },
    async rename(id, name) {
      const state = readGuestState(storage);
      if (!state) return { ok: false, error: "Não autenticado." };
      const renamed = renameGuestTeam(state, id, name, new Date().toISOString());
      if (!renamed.ok) return renamed;
      if (!persist(renamed.state, storage).ok) return storageError;
      return { ok: true, team: renamed.team };
    },
    async delete(id) {
      const state = readGuestState(storage);
      if (!state) return { ok: false, error: "Não autenticado." };
      const deleted = deleteGuestTeam(state, id);
      if (!deleted.ok) return deleted;
      if (!persist(deleted.state, storage).ok) return storageError;
      return { ok: true };
    },
  };
}
```

Em `use-team-library.ts`, importar `TeamLibrarySource`. Acrescentar `source?: TeamLibrarySource` em `UseTeamLibraryOptions`. No corpo, `const library = source ?? { list: listTeams, create: createTeam, update: updateTeam, rename: renameTeam, delete: deleteTeam }`. Trocar as cinco chamadas:

- `listTeams()` por `library.list()`
- `updateTeam(openTeam.id, allyIds)` por `library.update(openTeam.id, allyIds)`
- `createTeam(...)` por `library.create(...)` nos dois pontos
- `renameTeam(...)` por `library.rename(...)` nos dois pontos
- `deleteTeam(id)` por `library.delete(id)`

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/features/guest/source.test.ts src/features/guest/state.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/teams/library-source.ts src/features/guest/source.ts src/features/guest/source.test.ts src/features/teams/use-team-library.ts
git commit -m "$(cat <<'EOF'
feat: ler times do convidado no lugar da conta

EOF
)"
```

---

### Task 4: Importar para a conta

**Files:**
- Create: `src/actions/guest/import.ts`

**Interfaces:**
- Consumes: `mergeGuestIntoAccount`, `guestImportNotice`, `GuestImport` de `src/features/guest/merge.ts`. `requireUserId` de `src/actions/team/session.ts`. `getPokemonById`. `isTrainerId`.
- Produces:

```ts
export async function importGuest(input: GuestImport): Promise<
  { ok: true; notice: string | null } | { ok: false; error: "Não autenticado." | "Não foi possível guardar na conta." }
>;
```

A junção roda dentro da transação, depois de `SELECT ... FOR UPDATE` na linha `user`. Duas abas não criam o mesmo time: a segunda lê os times que a primeira já gravou.

- [ ] **Step 1: Write the action**

Não há teste de banco neste repositório para actions. A junção já está coberta na Task 1. A action só aplica o resultado.

```ts
"use server";

import { requireUserId } from "@/actions/team/session";
import { guestImportNotice, mergeGuestIntoAccount, type GuestImport } from "@/features/guest/merge";
import { getPokemonById } from "@/features/pokemon/pool";
import { isTrainerId } from "@/features/trainers/trainers";
import { prisma } from "@/lib/prisma";

export async function importGuest(input: GuestImport): Promise<
  { ok: true; notice: string | null } | { ok: false; error: "Não autenticado." | "Não foi possível guardar na conta." }
> {
  const session = await requireUserId();
  if (!session.ok) return session;

  try {
    const outcome = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${session.userId} FOR UPDATE`;
      const account = await tx.user.findUnique({
        where: { id: session.userId },
        select: {
          trainer: true,
          boxIds: true,
          teams: { select: { name: true, pokemonIds: true } },
        },
      });
      if (!account) return { missing: true as const };
      const merged = mergeGuestIntoAccount(
        { trainer: account.trainer, boxIds: account.boxIds, teams: account.teams },
        input,
        (id) => getPokemonById(id) !== undefined,
        isTrainerId,
      );
      await tx.user.update({
        where: { id: session.userId },
        data: { trainer: merged.trainer, boxIds: merged.boxIds },
      });
      if (merged.teamsToCreate.length > 0) {
        await tx.team.createMany({
          data: merged.teamsToCreate.map((team) => ({
            userId: session.userId,
            name: team.name,
            pokemonIds: team.pokemonIds,
          })),
        });
      }
      return { missing: false as const, notice: guestImportNotice(merged) };
    });
    if (outcome.missing) return { ok: false, error: "Não autenticado." };
    return { ok: true, notice: outcome.notice };
  } catch {
    return { ok: false, error: "Não foi possível guardar na conta." };
  }
}
```

- [ ] **Step 2: Typecheck the action**

Run: `npm run typecheck`

Expected: nenhum erro em `src/actions/guest/import.ts`.

- [ ] **Step 3: Commit**

```bash
git add src/actions/guest/import.ts
git commit -m "$(cat <<'EOF'
feat: importar o convidado para a conta

EOF
)"
```

---

### Task 5: Entrar, guardar e sair

**Files:**
- Modify: `src/components/trainer-picker.tsx`
- Modify: `src/components/pokesad-app.tsx`
- Modify: `src/components/team-builder-arena.tsx`
- Modify: `src/components/mobile/mobile-pokesad-app.tsx`

**Interfaces:**
- Consumes: `emptyGuestState`, `readGuestState`, `writeGuestState`, `clearGuestState`, `toGuestImport`, `toggleGuestBox`, `GUEST_CHANGE_EVENT` de `src/features/guest/state.ts`. `guestTeamSource` de `src/features/guest/source.ts`. `importGuest`. `isTrainerId`. `getPokemonById`.
- Produces: com `pokesad-guest`, o app passa da tela de login. `displayName` é `session.user.name` ou `"Convidado"`.

- [ ] **Step 1: Treinador injetável**

Em `TrainerPickerProps`, acrescentar:

```ts
choose?: (id: string) => Promise<ChooseTrainerResult>;
```

Em `confirmSelection`, trocar `chooseTrainer(selectedTrainer.id)` por `(choose ?? chooseTrainer)(selectedTrainer.id)`.

- [ ] **Step 2: Hidratar o convidado em `PokeSadApp`**

Estado:

```ts
const [guest, setGuest] = useState<GuestState | null>(null);
const [guestReady, setGuestReady] = useState(false);
const importedFor = useRef<string | null>(null);
```

Efeito de leitura, uma vez:

```ts
useEffect(() => {
  setGuest(readGuestState());
  setGuestReady(true);
  function sync() {
    setGuest(readGuestState());
  }
  window.addEventListener(GUEST_CHANGE_EVENT, sync);
  return () => window.removeEventListener(GUEST_CHANGE_EVENT, sync);
}, []);
```

O skeleton atual em `isPending` também aparece quando `!guestReady`.

Enquanto `session` existe, `importGuest(toGuestImport(stored))` roda uma vez por `session.user.id` se `readGuestState()` não for null. Em ok: `clearGuestState()`, `setGuest(null)`, `toast.success(notice)` só quando `notice` não é null, `void refetch()`. Em erro: `importedFor.current = null` e `toast.error("Não foi possível guardar na conta. Os dados continuam neste navegador.")`.

`const displayName = session?.user.name ?? "Convidado"`. Substituir os quatro `session.user.name` por `displayName`. O ramo `activeStep === "battle"` passa a exigir `session`. Sem sessão, o convidado cai na arena. O painel da batalha entra na Task 7. Até lá, a aba de batalha do celular ainda abre o lobby.

- [ ] **Step 3: Portões de tela**

Trocar `if (!session)` pelo login apenas quando `!session && !guest`. No cartão, abaixo de `<GoogleSignIn />`, um `Button` `v3Tone="blue"` `size="lg"` `className="w-full py-3.5"` com o texto `ENTRAR COMO CONVIDADO`. O clique grava `emptyGuestState()`. Se `writeGuestState` falhar, `toast.error` com a mensagem devolvida e o guest não entra. Se gravar, `setGuest(emptyGuestState())`.

Substituir o parágrafo do cartão por:

```tsx
<p className="v3-caption max-w-sm text-v3-ink-2">
  O Google guarda seus times e sua box na conta. Como convidado, isso fica só neste navegador.
</p>
```

`const trainerId = session?.user.trainer ?? guest?.trainer ?? undefined`. O portão `if (!trainer)` continua. No `TrainerPicker` desse portão e do modal, passar `choose` só quando `!session && guest`:

```ts
async function chooseGuestTrainer(id: string): Promise<ChooseTrainerResult> {
  if (!guest) return { ok: false, error: "Não autenticado." };
  if (!isTrainerId(id)) return { ok: false, error: "Treinador inválido." };
  const next = { ...guest, trainer: id };
  const wrote = writeGuestState(next);
  if (!wrote.ok) return wrote;
  setGuest(next);
  return { ok: true, trainer: id };
}
```

- [ ] **Step 4: Box e sair**

O efeito que chama `getBox()` continua só com `session?.user`. No convidado, `setBoxIds(guest.boxIds)` quando `guest` muda.

`toggleOwned`: se `guest` e não há `session`, chamar `toggleGuestBox(guest, id, (pokemonId) => getPokemonById(pokemonId) !== undefined)`. Em ok, `writeGuestState` e `setGuest` com o estado novo. Em falha de gravação, toast e não mudar `guest`. Em erro de validação, toast. Com sessão, o caminho atual permanece.

`signOut` passado nos quatro `onSignOut`: se há `session`, `void authClient.signOut()`. Senão, `clearGuestState()` e `setGuest(null)`.

Passar `teamSource={guest && !session ? guestTeamSource() : undefined}` para `TeamBuilderArena` e `MobilePokeSadApp`.

- [ ] **Step 5: Ligar a fonte na arena e no mobile**

`TeamBuilderArenaProps` e `MobilePokeSadAppProps` ganham `teamSource?: TeamLibrarySource`. Os dois `useTeamLibrary({ ... })` recebem `source: teamSource`.

- [ ] **Step 6: Verificar no navegador o caminho sem Google**

Com `npm run dev`: entrar como convidado, escolher um treinador, colocar Pikachu na box, recarregar e ver o mesmo treinador e o mesmo Pikachu. Sair e ver a tela de login, sem `pokesad-guest` no `localStorage`.

- [ ] **Step 7: Commit**

```bash
git add src/components/trainer-picker.tsx src/components/pokesad-app.tsx src/components/team-builder-arena.tsx src/components/mobile/mobile-pokesad-app.tsx
git commit -m "$(cat <<'EOF'
feat: entrar no app como convidado

EOF
)"
```

---

### Task 6: Google a partir do convidado

**Files:**
- Modify: `src/components/google-sign-in.tsx`
- Modify: `src/components/retro-bgm-player.tsx`
- Modify: `src/components/mobile/mobile-settings-screen.tsx`
- Modify: `src/components/mobile/mobile-pokesad-app.tsx`
- Modify: `src/components/pokesad-app.tsx`

**Interfaces:**
- Consumes: `readGuestState`, `clearGuestState`, `GUEST_CHANGE_EVENT`. `authClient.signIn.social` com `callbackURL` igual ao de `GoogleSignIn`.
- Produces: `startGoogleSignIn(): Promise<string | null>`. `null` significa que o redirect começou. String é o erro já usado: `"Não foi possível entrar com o Google."`.

- [ ] **Step 1: Extrair o clique do Google**

Em `google-sign-in.tsx`, exportar:

```ts
export async function startGoogleSignIn(): Promise<string | null> {
  const result = await authClient.signIn.social({
    provider: "google",
    callbackURL: `${window.location.pathname}${window.location.search}`,
  });
  return result.error ? "Não foi possível entrar com o Google." : null;
}
```

`GoogleSignIn` passa a chamar essa função.

- [ ] **Step 2: Menu de áudio**

`RetroBgmPlayer` escuta `GUEST_CHANGE_EVENT` e guarda `guestOn = readGuestState() !== null`.

O bloco que hoje exige `session` passa a aparecer quando `session || guestOn`. Com `session`, o botão continua `authClient.signOut()`. Sem `session` e com `guestOn`, acima de `ENCERRAR SESSÃO` entra um botão `ENTRAR COM GOOGLE` com as classes do botão `VER TUTORIAL`. O clique chama `startGoogleSignIn` e, se voltar string, não há toast nesse componente: o `GoogleSignIn` da tela de login já mostra erro. Aqui, gravar a string num `useState` `role="alert"` abaixo do botão.

`ENCERRAR SESSÃO` do convidado chama `clearGuestState()`. O `PokeSadApp` já escuta o evento e volta ao login.

- [ ] **Step 3: Ajustes no celular**

`MobileSettingsScreen` ganha `showGoogleSignIn?: boolean`. Quando verdadeiro, um `Button` `v3Tone="gold"` `size="lg"` `className="w-full"` com `ENTRAR COM GOOGLE` fica acima de `ENCERRAR SESSÃO` e chama `startGoogleSignIn`. Erro em `role="alert"`.

`MobilePokeSadApp` repassa `showGoogleSignIn`. `PokeSadApp` manda `true` só quando há `guest` e não há `session`.

- [ ] **Step 4: Commit**

```bash
git add src/components/google-sign-in.tsx src/components/retro-bgm-player.tsx src/components/mobile/mobile-settings-screen.tsx src/components/mobile/mobile-pokesad-app.tsx src/components/pokesad-app.tsx
git commit -m "$(cat <<'EOF'
feat: oferecer o Google dentro do modo convidado

EOF
)"
```

---

### Task 7: Batalha e RN18

**Files:**
- Create: `src/components/guest-battle-gate.tsx`
- Modify: `src/components/pokesad-app.tsx`
- Modify: `src/components/mobile/mobile-pokesad-app.tsx`
- Modify: `AGENTS.md`

**Interfaces:**
- Consumes: `GoogleSignIn`.
- Produces: com convidado, o passo batalha e a aba batalha renderizam o painel. Com sessão, o lobby atual permanece.

- [ ] **Step 1: Painel**

Criar `src/components/guest-battle-gate.tsx`:

```tsx
"use client";

import { GoogleSignIn } from "@/components/google-sign-in";
import { Button } from "@/components/ui/8bit/button";
import { V3Panel } from "@/components/ui/8bit/v3-panel";

export function GuestBattleGate({ onBack }: { onBack: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 p-4">
      <V3Panel tone="cream" className="flex flex-col items-center gap-4 p-6 text-center">
        <p className="v3-font-pixel text-[0.875rem] font-bold uppercase text-v3-ink">
          A batalha online pede uma conta Google.
        </p>
        <GoogleSignIn />
        <Button type="button" v3Tone="blue" size="lg" className="w-full" onClick={onBack}>
          VOLTAR À ARENA
        </Button>
      </V3Panel>
    </div>
  );
}
```

- [ ] **Step 2: Não abrir o lobby**

Em `pokesad-app.tsx`, no ramo `activeStep === "battle"`, se não há `session`, renderizar `GuestBattleGate` com `onBack={() => handleStepChange("arena")}` no lugar de `BattleLobby` e de `MobilePokeSadApp` na variante de batalha. O restante da página de batalha com sessão fica como está.

Em `mobile-pokesad-app.tsx`, `currentTab === "battle"` sem sessão não existe dentro do componente. Receber `guestMode?: boolean`. Quando `guestMode && currentTab === "battle" && !activeMatchId`, renderizar `GuestBattleGate` com `onBack={() => setCurrentTab("team")}` no lugar de `BattleLobby`. `PokeSadApp` passa `guestMode={!session}`.

- [ ] **Step 3: RN18**

Em `AGENTS.md`, logo depois do parágrafo da RN17, acrescentar:

```markdown
- **RN18** Sem sessão Google, **Entrar como convidado** grava `localStorage` `pokesad-guest` e libera treinador, arena, ranking, box e times salvos neste navegador. O objeto guarda `trainer`, `boxIds` e times com `id` local, nome e ids. Box e times obedecem aos limites já existentes: 300 na box, 12 times, nome único de 1 a 24 caracteres, 1 a 6 Pokémon sem repetir. O time da arena continua em memória. **Sair** apaga a chave e volta ao login. A batalha online exige sessão e, no convidado, não abre o lobby. Com sessão Google e a chave ainda presente, o cliente envia o objeto uma vez. A box da conta permanece e recebe os ids locais novos até 300. Os times da conta permanecem. Time local com o mesmo nome e o mesmo elenco, ou já gravado como `Nome (n)`, não é criado de novo. Nome ocupado por outro elenco vira `Nome (2)` se couber em 24 caracteres. O treinador da conta permanece se já existir. A chave some só depois da resposta ok. Tema, jornada, filtros e o time solto na arena não entram nessa junção.
```

- [ ] **Step 4: Verificar no navegador**

Desktop e largura de celular: como convidado, abrir a batalha e ver o painel com o botão do Google, sem lobby. Voltar à arena. No menu de áudio, ver `ENTRAR COM GOOGLE` acima de `ENCERRAR SESSÃO`. No celular, o mesmo par na tela de ajustes. Conferir o botão creme e o botão azul nos temas claro e escuro.

- [ ] **Step 5: Commit**

```bash
git add src/components/guest-battle-gate.tsx src/components/pokesad-app.tsx src/components/mobile/mobile-pokesad-app.tsx AGENTS.md
git commit -m "$(cat <<'EOF'
feat: pedir conta Google na batalha do convidado

EOF
)"
```

Run: `npm test`

Expected: PASS, incluindo `merge.test.ts`, `state.test.ts` e `source.test.ts`.
